"use strict";
/* Engine: helpers, scoring, summaries, and the two controllers.
   Host = the trainer console (publishes the room state, reads every answer).
   Part = a participant (reads the room state, submits answers). Participants never read other people's rows:
   anything they see about the group comes from the snapshot the trainer publishes inside the room state. */

const SLIDES = BLOCKS.flatMap((b) => b.slides);
const SLIDE_BY_ID = Object.fromEntries(SLIDES.map((s) => [s.id, s]));
const INPUT_TYPES = new Set(["poll", "scale", "quiz", "words", "wall", "qa", "prompt", "estimate", "tokenlab", "classify"]);

function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === false || v == null) continue;
    if (k === "class") e.className = v;
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else e.setAttribute(k, v);
  }
  kids.flat(Infinity).forEach((c) => { if (c == null || c === false) return; e.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return e;
}
const $ = (s, r) => (r || document).querySelector(s);
const uid = (n) => Array.from({ length: n || 6 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
const roomCode = () => Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
const fmtTime = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const shortText = (t, n) => { t = String(t || ""); return t.length > n ? t.slice(0, n - 1) + "…" : t; };
async function copyText(t) { try { await navigator.clipboard.writeText(t); return true; } catch (e) { return false; } }
function downloadText(name, text, type) {
  const b = new Blob([text], { type: type || "text/plain" }); const a = h("a", { href: URL.createObjectURL(b), download: name });
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}

const store = (function () {
  const mem = {};
  return {
    get(k, d) { try { const v = localStorage.getItem("dl_" + k); if (v != null) return JSON.parse(v); } catch (e) { /* fall through */ } return k in mem ? mem[k] : d; },
    set(k, v) { mem[k] = v; try { localStorage.setItem("dl_" + k, JSON.stringify(v)); } catch (e) { /* memory only */ } },
    del(k) { delete mem[k]; try { localStorage.removeItem("dl_" + k); } catch (e) { /* ignore */ } }
  };
})();

const Clock = { off: 0, sync(serverNow) { if (serverNow) this.off = serverNow - Date.now(); }, now() { return Date.now() + this.off; } };

/* ---------- prompt checker (rough on purpose) ---------- */
function rctfCheck(text) {
  const t = String(text || "");
  const R = /\b(you are an?|you're an?|act as|acting as|your role|pretend (to be|you)|imagine you are|as an? (experienced|expert|senior|professional)?\s?(teacher|professor|examiner|tutor|assistant|reviewer|editor|coach))\b/i.test(t);
  const C = t.length > 60 && /\b(i teach|my students|students are|the students|syllabus|first-year|second-year|third-year|final-year|semester|unit \d|unit:|here is|below|pasted|context|background|course|college|programme|class of|degree|aimed at|audience)\b/i.test(t);
  const T = /\b(create|write|draft|generate|make|prepare|design|list|summari[sz]e|explain|plan|give me|produce|build|compare|rewrite|suggest|prepare|develop|outline)\b/i.test(t);
  const F = /\b(table|bullet|bulleted|numbered|under \d+|within \d+|\d+ words|\d+ points|\d+ lines|format|steps|headings?|columns?|paragraphs?|one page|checklist|json|rubric|sections?)\b/i.test(t);
  const parts = { R, C, T, F };
  return { score: [R, C, T, F].filter(Boolean).length, parts, missing: Object.keys(parts).filter((k) => !parts[k]) };
}

/* ---------- rows ---------- */
function liveRows(map, slideId) {
  const out = [];
  map.forEach((r) => { if (r.s === slideId && !(r.v && r.v._del)) out.push(r); });
  return out.sort((a, b) => a.id - b.id);
}
function onePerPid(rows) { const m = new Map(); rows.forEach((r) => { if (!r.k.includes("~")) m.set(r.p, r); }); return [...m.values()]; }

/* ---------- scoring ---------- */
function classifyCorrect(slide, v) { return (slide.items || []).reduce((a, it, i) => a + (v && v.a && v.a[i] === it.a ? 1 : 0), 0); }
function pointsFor(slide, v) {
  if (!v) return 0;
  if (slide.type === "quiz") return v.c === slide.correct ? 100 : 0;
  if (slide.type === "classify") return classifyCorrect(slide, v) * 20;
  return 0;
}
function tokenlabValid(slide, text) {
  const t = String(text || "").toLowerCase();
  return (slide.must || []).every((g) => g.some((w) => t.includes(w.toLowerCase())));
}
function countTokens(text) {
  try { if (window.GPTTok) return window.GPTTok.encode(String(text || "")).length; } catch (e) { /* fall back */ }
  return Math.max(1, Math.round(String(text || "").trim().split(/\s+/).filter(Boolean).length * 1.35));
}
function buildBoard(map, names) {
  const pts = new Map();
  const add = (p, n) => pts.set(p, (pts.get(p) || 0) + n);
  SLIDES.forEach((s) => {
    if (s.type === "quiz" || s.type === "classify") onePerPid(liveRows(map, s.id)).forEach((r) => add(r.p, pointsFor(s, r.v)));
    if (s.type === "tokenlab") {
      const ok = onePerPid(liveRows(map, s.id)).filter((r) => r.v && r.v.ok).sort((a, b) => a.v.n - b.v.n || a.id - b.id);
      ok.slice(0, 3).forEach((r, i) => add(r.p, [50, 30, 10][i]));
    }
  });
  return [...pts.entries()].map(([p, n]) => ({ p, n: names.get(p) || "Guest", pts: n })).sort((a, b) => b.pts - a.pts).slice(0, 15);
}

/* ---------- summaries (what the trainer sees; a trimmed copy is published for participants) ---------- */
function median(a) { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; }
function summarise(slide, map, names) {
  const rows = liveRows(map, slide.id);
  const mine = onePerPid(rows);
  const t = slide.type;
  if (t === "poll") {
    const counts = slide.options.map(() => 0);
    mine.forEach((r) => { const c = r.v && r.v.c; (Array.isArray(c) ? c : [c]).forEach((i) => { if (counts[i] != null) counts[i]++; }); });
    return { n: mine.length, counts };
  }
  if (t === "scale") {
    const N = slide.n || 5; const counts = Array(N).fill(0); let sum = 0;
    mine.forEach((r) => { const x = r.v && r.v.x; if (x >= 1 && x <= N) { counts[x - 1]++; sum += x; } });
    const out = { n: mine.length, counts, avg: mine.length ? sum / mine.length : null };
    if (slide.compare) { const o = onePerPid(liveRows(map, slide.compare)); const xs = o.map((r) => r.v && r.v.x).filter(Boolean); out.cmpAvg = xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null; out.cmpN = xs.length; }
    return out;
  }
  if (t === "quiz") {
    const counts = slide.options.map(() => 0); let ok = 0;
    mine.forEach((r) => { const c = r.v && r.v.c; if (counts[c] != null) counts[c]++; if (c === slide.correct) ok++; });
    return { n: mine.length, counts, ok };
  }
  if (t === "words") {
    const f = new Map();
    mine.forEach((r) => (r.v && r.v.w || []).forEach((w) => { const k = String(w).trim().toLowerCase().slice(0, 30); if (k) f.set(k, (f.get(k) || 0) + 1); }));
    return { n: mine.length, words: [...f.entries()].sort((a, b) => b[1] - a[1]).slice(0, 40) };
  }
  if (t === "wall") {
    const items = rows.filter((r) => r.v && r.v.t).sort((a, b) => b.id - a.id);
    return { n: new Set(items.map((r) => r.p)).size, total: items.length, items: items.slice(0, 80).map((r) => ({ k: r.k, t: r.v.t, n: r.n || "Guest", id: r.id })) };
  }
  if (t === "qa") {
    const votes = new Map(); const latest = new Map();
    rows.forEach((r) => { if (r.k.startsWith("v~")) latest.set(r.k, r); });
    latest.forEach((r) => { if (r.v && r.v.up === 1) { const qk = r.k.split("~")[1]; votes.set(qk, (votes.get(qk) || 0) + 1); } });
    const qs = rows.filter((r) => r.k.startsWith("q~") && r.v && r.v.t).map((r) => ({ k: r.k, t: r.v.t, n: r.n || "Guest", votes: votes.get(r.k.split("~")[1]) || 0, id: r.id }));
    qs.sort((a, b) => b.votes - a.votes || a.id - b.id);
    return { n: new Set(qs.map((q) => q.n)).size, total: qs.length, items: qs.slice(0, 30) };
  }
  if (t === "prompt") {
    const dist = [0, 0, 0, 0, 0]; let sum = 0; const samples = [];
    mine.forEach((r) => { const sc = r.v && r.v.score; if (sc >= 0) { dist[sc]++; sum += sc; samples.push({ n: r.n || "Guest", t: r.v.t, score: sc, id: r.id }); } });
    samples.sort((a, b) => b.score - a.score || b.id - a.id);
    return { n: mine.length, dist, avg: mine.length ? sum / mine.length : null, samples: samples.slice(0, 12) };
  }
  if (t === "estimate") {
    const xs = mine.map((r) => r.v && r.v.x).filter((x) => typeof x === "number");
    const out = { n: xs.length, median: median(xs), mean: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null, min: xs.length ? Math.min(...xs) : null, max: xs.length ? Math.max(...xs) : null };
    const lo = out.min, hi = out.max; const bins = Array(8).fill(0);
    if (xs.length) xs.forEach((x) => { const i = hi === lo ? 0 : Math.min(7, Math.floor((x - lo) / (hi - lo) * 8)); bins[i]++; });
    out.bins = bins; return out;
  }
  if (t === "tokenlab") {
    const all = mine.filter((r) => r.v && r.v.t).map((r) => ({ n: r.n || "Guest", t: r.v.t, tokens: r.v.n, ok: !!r.v.ok, id: r.id }));
    const good = all.filter((x) => x.ok).sort((a, b) => a.tokens - b.tokens || a.id - b.id);
    return { n: all.length, valid: good.length, best: good.slice(0, 8), avgAll: all.length ? all.reduce((a, b) => a + b.tokens, 0) / all.length : null };
  }
  if (t === "classify") {
    const per = slide.items.map(() => slide.labels.map(() => 0)); let sum = 0;
    mine.forEach((r) => { slide.items.forEach((it, i) => { const c = r.v && r.v.a && r.v.a[i]; if (per[i][c] != null) per[i][c]++; }); sum += classifyCorrect(slide, r.v); });
    return { n: mine.length, per, avgCorrect: mine.length ? sum / mine.length : null };
  }
  if (t === "board") return { board: buildBoard(map, names) };
  return {};
}

/* ---------- Host (trainer) ---------- */
const Host = {
  room: null, pin: null, state: { slide: SLIDES[0].id, step: 0, open: false, reveal: false, timerEnd: null, snap: null },
  rows: new Map(), lastId: 0, names: new Map(), timer: null, onChange: null, ok: true, snapAt: 0, snapSig: "", sentSig: "",
  async begin(room, pin) {
    const r = await Backend.create(room, pin);
    if (r.error) throw new Error(r.error === "bad_pin" ? "That code exists with a different PIN." : r.error === "locked" ? "Too many wrong PINs. Wait a minute and try again." : r.error === "network" ? "Cannot reach the server. Check the internet and the Supabase settings." : "Could not start: " + (r.detail || r.error));
    this.room = room; this.pin = pin; Clock.sync(r.now);
    const st = await Backend.getState(room, -1);
    if (st.state && st.state.slide && SLIDE_BY_ID[st.state.slide]) this.state = Object.assign({ step: 0, open: false, reveal: false, timerEnd: null, snap: null }, st.state);
    else await this.push();
    this.rows = new Map(); this.lastId = 0; this.names = new Map();
    this.listener = Backend.listen(room, () => { /* participants do not nudge the trainer */ });
    await this.pollRows();
    this.stop(true);
    this.timer = setInterval(() => this.tick(), 2000);
    store.set("host", { room, pin });
  },
  resume() { if (!this.listener) this.listener = Backend.listen(this.room, () => {}); if (!this.timer) this.timer = setInterval(() => this.tick(), 2000); },
  stop(keep) { if (this.timer) { clearInterval(this.timer); this.timer = null; } if (!keep && this.listener) { this.listener.stop(); this.listener = null; } },
  async pollRows() {
    let more = true, changed = false;
    while (more) {
      const r = await Backend.rows(this.room, this.pin, this.lastId);
      if (r.error) { this.ok = false; return changed; }
      this.ok = true; Clock.sync(r.now);
      r.rows.forEach((x) => { this.rows.set(x.s + "|" + x.k, x); if (x.id > this.lastId) this.lastId = x.id; if (x.s === "_join") this.names.set(x.p, x.n || "Guest"); changed = true; });
      more = r.rows.length >= 1000;
    }
    return changed;
  },
  async tick() {
    const changed = await this.pollRows();
    this.autoSnap(changed);
    if (this.onChange) this.onChange(changed);
  },
  participants() { return this.names.size; },
  slide() { return SLIDE_BY_ID[this.state.slide]; },
  summary(slide) { return summarise(slide || this.slide(), this.rows, this.names); },
  async push() {
    const r = await Backend.setState(this.room, this.pin, this.state);
    if (r && r.ok) { this.ok = true; Backend.nudge(this.room, { rev: r.rev }); } else this.ok = false;
    return r;
  },
  async set(patch) { this.state = Object.assign({}, this.state, patch); const r = await this.push(); if (this.onChange) this.onChange(false); return r; },
  async goto(i) {
    i = Math.max(0, Math.min(SLIDES.length - 1, i)); const s = SLIDES[i];
    this.snapSig = "";
    return this.set({ slide: s.id, step: 0, open: INPUT_TYPES.has(s.type), reveal: false, timerEnd: null, snap: null });
  },
  index() { return SLIDES.findIndex((s) => s.id === this.state.slide); },
  next() {
    const s = this.slide();
    if (s.type === "teach" && s.steps && this.state.step < s.steps) return this.set({ step: this.state.step + 1 });
    return this.goto(this.index() + 1);
  },
  prev() {
    const s = this.slide();
    if (s.type === "teach" && s.steps && this.state.step > 0) return this.set({ step: this.state.step - 1 });
    return this.goto(this.index() - 1);
  },
  toggleOpen() { return this.set({ open: !this.state.open }); },
  reveal() { const s = this.slide(); return this.set({ reveal: !this.state.reveal, open: this.state.reveal ? this.state.open : false, snap: { s: s.id, d: this.trimmed(s) } }); },
  timerStart(sec) { return this.set({ timerEnd: Clock.now() + sec * 1000 }); },
  timerStop() { return this.set({ timerEnd: null }); },
  /* participants get a trimmed summary: no free text beyond what is needed, and a cap on list length */
  trimmed(s) {
    const d = this.summary(s);
    if (d.items) d.items = d.items.slice(0, s.type === "qa" ? 25 : 40).map((x) => Object.assign({}, x, { t: shortText(x.t, 220) }));
    if (d.samples) d.samples = d.samples.slice(0, 5).map((x) => Object.assign({}, x, { t: shortText(x.t, 300) }));
    if (d.best) d.best = d.best.slice(0, 5).map((x) => Object.assign({}, x, { t: shortText(x.t, 300) }));
    return d;
  },
  /* the question list on a Q&A slide is published automatically so participants can upvote */
  autoSnap(changed) {
    const s = this.slide(); if (!s || s.type !== "qa" || !this.state.open) return;
    const now = Date.now(); if (now - this.snapAt < 5000) return;
    const d = this.trimmed(s); const sig = JSON.stringify(d.items.map((x) => [x.k, x.votes]));
    if (sig === this.snapSig && !changed) return;
    this.snapSig = sig; this.snapAt = now; this.state = Object.assign({}, this.state, { snap: { s: s.id, d } }); this.push();
  },
  async hide(slideId, key) { await Backend.del(this.room, this.pin, slideId, key); await this.pollRows(); if (this.onChange) this.onChange(true); },
  csv() {
    const q = (x) => '"' + String(x == null ? "" : x).replace(/"/g, '""') + '"';
    const lines = [["slide", "type", "participant", "answer", "extra"].map(q).join(",")];
    SLIDES.forEach((s) => {
      liveRows(this.rows, s.id).forEach((r) => {
        if (s.id === "_join") return; const v = r.v || {}; let ans = "", extra = "";
        if (s.type === "poll") ans = [].concat(v.c).map((i) => s.options[i]).join("; ");
        else if (s.type === "quiz") { ans = s.options[v.c]; extra = v.c === s.correct ? "correct" : "wrong"; }
        else if (s.type === "scale") ans = v.x;
        else if (s.type === "words") ans = (v.w || []).join("; ");
        else if (s.type === "classify") { ans = (v.a || []).map((c, i) => s.labels[c]).join("; "); extra = classifyCorrect(s, v) + "/" + s.items.length; }
        else if (s.type === "estimate") ans = v.x;
        else if (s.type === "tokenlab") { ans = v.t; extra = v.n + " tokens" + (v.ok ? ", valid" : ", missing requirement"); }
        else if (s.type === "prompt") { ans = v.t; extra = "RCTF " + v.score + "/4"; }
        else ans = v.t != null ? v.t : v.up != null ? "vote " + v.up : "";
        lines.push([s.id, s.type, r.n || "Guest", ans, extra].map(q).join(","));
      });
    });
    return lines.join("\n");
  }
};

/* ---------- Participant ---------- */
const Part = {
  room: null, pid: null, name: "", state: null, rev: -1, answers: {}, listener: null, timer: null, onState: null, online: true, lastOk: 0,
  load(room) { const o = store.get("P:" + room, null); this.room = room; this.pid = o ? o.pid : null; this.name = o ? o.name : ""; this.answers = store.get("A:" + room, {}); },
  async join(room, name) {
    this.room = room; this.pid = this.pid || uid(10); this.name = name;
    const chk = await Backend.getState(room, -1);
    if (chk.error === "no_room") throw new Error("Session not found. Check the code with your trainer.");
    if (chk.error) throw new Error("Cannot reach the server. Check your internet and try again.");
    store.set("P:" + room, { pid: this.pid, name }); store.set("room", room);
    await this.rawSend("_join", this.pid, { join: 1 });
  },
  async rawSend(s, k, v) {
    let r = { error: "network" };
    for (let i = 0; i < 4; i++) {
      r = await Backend.submit(this.room, { s, k, p: this.pid, n: this.name, v });
      if (r.ok || r.error === "closed" || r.error === "limit" || r.error === "bad_input" || r.error === "no_room") break;
      await new Promise((res) => setTimeout(res, 400 * (i + 1) + Math.random() * 300));
    }
    return r;
  },
  async send(slideId, key, value) {
    const r = await this.rawSend(slideId, key, value);
    if (r.ok) { (this.answers[slideId] = this.answers[slideId] || {})[key] = value; store.set("A:" + this.room, this.answers); }
    return r;
  },
  mine(slideId, key) { const a = this.answers[slideId]; return a ? a[key == null ? this.pid : key] : undefined; },
  async fetch() {
    const r = await Backend.getState(this.room, this.rev);
    if (r.error) { this.online = false; if (this.onState) this.onState("offline"); return; }
    this.online = true; this.lastOk = Date.now(); Clock.sync(r.now);
    if (r.same) { if (this.onState) this.onState("same"); return; }
    this.rev = r.rev; this.state = r.state || {}; if (this.onState) this.onState("state");
  },
  start() {
    this.stop();
    this.listener = Backend.listen(this.room, () => setTimeout(() => this.fetch(), Math.random() * 1200));
    const loop = async () => {
      await this.fetch();
      const live = this.listener && this.listener.connected();
      this.timer = setTimeout(loop, live ? 12000 + Math.random() * 3000 : 3000 + Math.random() * 1500);
    };
    loop();
  },
  stop() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } if (this.listener) { this.listener.stop(); this.listener = null; } },
  points() { let p = 0; Object.entries(this.answers).forEach(([sid, a]) => { const s = SLIDE_BY_ID[sid]; if (s && a && a[this.pid]) p += pointsFor(s, a[this.pid]); }); return p; }
};
