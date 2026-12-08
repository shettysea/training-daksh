"use strict";
/* App shell: router, landing, join, participant view, trainer setup and console. */

const App = {
  root: null,
  route() {
    const m = (location.hash || "#/").slice(2).split("/");
    const a = m[0] || "", b = (m[1] || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    Host.stop(); Part.stop(); Host.onChange = null; Part.onState = null; document.body.classList.remove("proj");
    this.root.replaceChildren();
    if (a === "j" && b) return this.join(b);
    if (a === "p" && b) return this.participant(b);
    if (a === "host" && b) return this.console(b);
    if (a === "host") return this.setup();
    return this.landing();
  },
  go(hash) { if (location.hash === hash) this.route(); else location.hash = hash; },
  header(sub) { return h("header", { class: "top" }, h("b", { class: "brand" }, window.DL_CONFIG.BRAND), h("span", { class: "prog" }, sub || window.DL_CONFIG.PROGRAM)); },

  landing() {
    const code = h("input", { type: "text", placeholder: "Session code", maxlength: "8", autocapitalize: "characters", autocomplete: "off", "aria-label": "Session code" });
    const saved = store.get("room", "");
    if (saved) code.value = saved;
    const go = () => { const c = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c) this.go("#/j/" + c); };
    code.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    this.root.append(this.header(), h("main", { class: "landing" },
      h("h1", {}, window.DL_CONFIG.PROGRAM), h("p", { class: "lead" }, "Join the live session from your phone or laptop."),
      h("div", { class: "joinrow" }, code, h("button", { class: "btn primary", type: "button", onclick: go }, "Join")),
      h("p", { class: "muted" }, Backend.mode === "local" || !window.DL_CONFIG.SUPABASE_URL ? "Rehearsal mode: data stays in this browser only." : ""),
      h("p", {}, h("a", { href: "#/host" }, "Trainer sign in"))));
  },

  join(room) {
    Part.load(room);
    if (Part.pid && Part.name) return this.go("#/p/" + room);
    const name = h("input", { type: "text", placeholder: "Your name", maxlength: "40", autocomplete: "name", "aria-label": "Your name" });
    const msg = h("p", { class: "msg", role: "alert" }); const btn = h("button", { class: "btn primary", type: "button" }, "Enter session");
    const run = async () => {
      const n = name.value.trim(); if (!n) { msg.textContent = "Please type your name."; return; }
      btn.disabled = true; msg.textContent = "Joining...";
      try { await Part.join(room, n); this.go("#/p/" + room); } catch (e) { msg.textContent = e.message; btn.disabled = false; }
    };
    btn.onclick = run; name.addEventListener("keydown", (e) => { if (e.key === "Enter") run(); });
    this.root.append(this.header("Session " + room), h("main", { class: "landing" }, h("h1", {}, "Join session " + room), h("p", { class: "lead" }, "Use your real name so the trainer can credit your points. Do not enter student or personal data in any answer."), h("div", { class: "joinrow" }, name, btn), msg));
    name.focus();
  },

  participant(room) {
    Part.load(room);
    if (!Part.pid || !Part.name) return this.go("#/j/" + room);
    let tab = "live"; let lastKey = "";
    const banner = h("div", { class: "banner", role: "status", hidden: "" }, "Reconnecting...");
    const body = h("main", { class: "pbody" });
    const tabs = h("nav", { class: "ptabs", role: "tablist" }, [["live", "Live"], ["lib", "Library"], ["me", "Me"]].map(([k, l]) => h("button", { type: "button", role: "tab", "data-t": k, class: k === "live" ? "on" : "", onclick: () => { tab = k; lastKey = ""; paint(true); } }, l)));
    const pts = h("span", { class: "pts" });
    this.root.append(h("header", { class: "top" }, h("b", { class: "brand" }, window.DL_CONFIG.BRAND), pts, h("span", { class: "who" }, Part.name)), banner, body, tabs);
    const keep = () => { const m = {}; $$("[data-keep]", body).forEach((el) => { m[el.getAttribute("data-keep")] = el.value; }); return m; };
    const restore = (m) => { $$("[data-keep]", body).forEach((el) => { const v = m[el.getAttribute("data-keep")]; if (v !== undefined && el.value !== v) el.value = v; }); };
    const ctxFor = (s) => {
      const st = Part.state || {}; const snap = st.snap && st.snap.s === s.id ? st.snap.d : null;
      return {
        mode: "part", state: st, d: snap, open: !!st.open, reveal: !!st.reveal, step: st.step || 0, room, pid: Part.pid,
        send: (k, v) => Part.send(s.id, k, v), mine: (k) => Part.mine(s.id, k), mineAll: () => Part.answers[s.id] || {},
        rerender: () => paint(true), voted: (k) => { const v = Part.mine(s.id, "v~" + k.split("~")[1] + "~" + Part.pid); return !!(v && v.up); },
        onVote: async (k, up) => { await Part.send(s.id, "v~" + k.split("~")[1] + "~" + Part.pid, { up: up ? 1 : 0 }); paint(true); }
      };
    };
    const paint = (force) => {
      const st = Part.state; pts.textContent = Part.points() + " pts";
      $$("button[data-t]", tabs).forEach((b) => b.classList.toggle("on", b.getAttribute("data-t") === tab));
      if (tab === "lib") { if (!force && body.dataset.tab === "lib") return; body.dataset.tab = "lib"; body.replaceChildren(Library.view()); return; }
      if (tab === "me") { body.dataset.tab = "me"; body.replaceChildren(this.me(room)); return; }
      body.dataset.tab = "live";
      if (!st) { body.replaceChildren(h("p", { class: "muted pad" }, "Connecting to the session...")); return; }
      const s = SLIDE_BY_ID[st.slide]; if (!s) { body.replaceChildren(h("p", { class: "muted pad" }, "Waiting for the trainer to begin.")); return; }
      const key = JSON.stringify([st.slide, st.step, st.open, st.reveal, st.timerEnd, st.snap && st.snap.s, st.snap && JSON.stringify(st.snap.d).length, Object.keys(Part.answers[s.id] || {}).length]);
      if (!force && key === lastKey) return; lastKey = key;
      const m = keep(); body.replaceChildren(renderSlide(s, ctxFor(s))); restore(m);
    };
    Part.onState = (kind) => {
      if (kind === "offline") { if (Date.now() - Part.lastOk > 8000) banner.hidden = false; return; }
      banner.hidden = true; if (kind === "state") { if (tab !== "live") lastKey = ""; paint(false); }
    };
    paint(true); Part.start();
  },

  me(room) {
    const rows = [];
    Object.entries(Part.answers).forEach(([sid, a]) => {
      const s = SLIDE_BY_ID[sid]; if (!s) return;
      Object.entries(a).forEach(([k, v]) => { if (k.startsWith("v~") || !v) return; const t = v.t != null ? v.t : v.w ? v.w.join(", ") : v.x != null ? v.x : v.c != null ? (s.options ? [].concat(v.c).map((i) => s.options[i]).join(", ") : v.c) : ""; if (t !== "") rows.push([s.title, String(t)]); });
    });
    const dl = () => downloadText("my-session-notes.txt", window.DL_CONFIG.PROGRAM + "\nSession " + room + "\n\n" + rows.map((r) => r[0] + "\n" + r[1] + "\n").join("\n") + "\n--- Cheat sheet ---\n" + CHEAT.map((r) => r[0] + ": " + r[1]).join("\n"));
    return h("div", { class: "me" }, h("h3", {}, Part.name), h("p", { class: "kpi" }, Part.points() + " points"),
      h("p", { class: "muted" }, rows.length + " of your answers are saved on this device."),
      h("div", { class: "rowbtn" }, h("button", { class: "btn primary", type: "button", onclick: dl }, "Download my notes")),
      h("p", { class: "muted" }, "Not you? ", h("a", { href: "#", onclick: (e) => { e.preventDefault(); store.del("P:" + room); this.go("#/j/" + room); } }, "Change name")));
  },

  setup() {
    const saved = store.get("host", null);
    const code = h("input", { type: "text", value: saved ? saved.room : roomCode(), maxlength: "8", "aria-label": "Session code" });
    const pin = h("input", { type: "password", placeholder: "Trainer PIN (4 to 12 characters)", value: saved ? saved.pin : "", autocomplete: "off", "aria-label": "Trainer PIN" });
    const msg = h("p", { class: "msg", role: "alert" });
    const go = async () => {
      const c = code.value.toUpperCase().replace(/[^A-Z0-9]/g, ""), p = pin.value;
      if (c.length < 4 || p.length < 4) { msg.textContent = "Code needs 4 or more letters or digits, and the PIN 4 or more characters."; return; }
      msg.textContent = "Starting..."; try { await Host.begin(c, p); this.go("#/host/" + c); } catch (e) { msg.textContent = e.message; }
    };
    const fresh = h("button", { class: "btn", type: "button", onclick: () => { code.value = roomCode(); } }, "New code");
    this.root.append(this.header("Trainer"), h("main", { class: "landing" }, h("h1", {}, "Trainer console"),
      h("p", { class: "lead" }, saved ? "Resume your session or start a new one." : "Pick a session code and a PIN. Keep the PIN private; it controls the session."),
      h("div", { class: "joinrow" }, code, fresh), h("div", { class: "joinrow" }, pin, h("button", { class: "btn primary", type: "button", onclick: go }, saved ? "Resume or start" : "Start session")), msg,
      h("p", { class: "muted" }, Backend === LocalBackend || !window.DL_CONFIG.SUPABASE_URL ? "Rehearsal mode: Supabase is not configured, so only tabs of this browser can join." : "Connected to Supabase."),
      h("p", {}, h("a", { href: "#/" }, "Back"))));
  },

  async console(room) {
    const hs = store.get("host", null);
    if (!hs || hs.room !== room) return this.go("#/host");
    if (Host.room !== room) { try { await Host.begin(hs.room, hs.pin); } catch (e) { return this.go("#/host"); } }
    Host.resume();
    const outline = h("aside", { class: "outline" }); const stage = h("main", { class: "stage" }); const ctl = h("div", { class: "ctl" });
    const status = h("span", { class: "hstat" }); const notes = h("details", { class: "notes" });
    this.root.append(h("div", { class: "console" }, h("header", { class: "top" }, h("b", { class: "brand" }, window.DL_CONFIG.BRAND), h("span", { class: "prog" }, "Session " + room), status), h("div", { class: "cbody" }, outline, h("div", { class: "cmain" }, stage, notes, ctl))));
    let lastSlide = null, lastSig = "";
    const ctxFor = (s) => {
      const st = Host.state; const needD = INPUT_TYPES.has(s.type) || s.type === "board";
      return { mode: "host", state: st, d: needD ? Host.summary(s) : null, open: !!st.open, reveal: !!st.reveal, step: st.step || 0, room, onHide: (sid, k) => Host.hide(sid, k), onSpot: showSpot };
    };
    const drawOutline = () => {
      outline.replaceChildren(...BLOCKS.map((b) => h("details", { open: b.id === SLIDE_BY_ID[Host.state.slide].block ? "" : null }, h("summary", {}, b.title, h("small", {}, " " + b.dur + " min")),
        h("ul", {}, b.slides.map((s) => h("li", { class: s.id === Host.state.slide ? "on" : "" }, h("button", { type: "button", onclick: () => Host.goto(SLIDES.indexOf(s)) }, s.title)))))));
    };
    const btn = (label, fn, cls) => h("button", { class: "btn sm " + (cls || ""), type: "button", onclick: fn }, label);
    const drawCtl = () => {
      const s = Host.slide(), st = Host.state, inp = INPUT_TYPES.has(s.type);
      const min = Math.round((Date.now() - (this.t0 || (this.t0 = Date.now()))) / 60000);
      ctl.replaceChildren(...[btn("← Back", () => Host.prev()), btn("Next →", () => Host.next(), "primary"),
        inp ? btn(st.open ? "Close input (O)" : "Open input (O)", () => Host.toggleOpen()) : null, inp ? btn(st.reveal ? "Hide results (R)" : "Reveal to all (R)", () => Host.reveal()) : null,
        h("span", { class: "tg" }, "Timer ", [1, 3, 5, 10].map((m) => btn(m + "m", () => Host.timerStart(m * 60))), btn("Stop", () => Host.timerStop())),
        btn("Export CSV", () => downloadText("responses-" + room + ".csv", Host.csv(), "text/csv")), btn("Projector (P)", () => document.body.classList.toggle("proj")),
        btn("End and delete data", async () => { if (confirm("Delete this session and all responses? This cannot be undone.")) { await Backend.close(room, Host.pin); store.set("host", null); Host.stop(); this.go("#/host"); } }, "danger"),
        h("span", { class: "pace" }, "Slide " + (Host.index() + 1) + " of " + SLIDES.length + ". Agenda: minute " + (s.pStart || 0) + " of 360. Running: " + min + " min.")].filter(Boolean));
      status.textContent = Host.participants() + " joined · " + (Host.ok ? "connected" : "connection problem");
      status.className = "hstat " + (Host.ok ? "ok" : "bad");
    };
    const paint = (changed) => {
      const s = Host.slide(); const st = Host.state;
      const sig = JSON.stringify([st.slide, st.step, st.open, st.reveal, st.timerEnd, Host.lastId, Host.names.size, Host.ok]);
      if (sig !== lastSig) { lastSig = sig; stage.replaceChildren(renderSlide(s, ctxFor(s))); drawCtl(); }
      if (s.id !== lastSlide) { lastSlide = s.id; drawOutline(); notes.replaceChildren(h("summary", {}, "Presenter notes"), h("p", {}, s.notes || "No notes for this slide.")); }
    };
    Host.onChange = paint; paint(true);
    this.keys = (e) => {
      if (!document.body.contains(stage)) { document.removeEventListener("keydown", this.keys); return; }
      if (/INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ""))) return;
      if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); Host.next(); }
      else if (e.key === "ArrowLeft") Host.prev();
      else if (e.key === "r" || e.key === "R") Host.reveal();
      else if (e.key === "o" || e.key === "O") Host.toggleOpen();
      else if (e.key === "p" || e.key === "P") document.body.classList.toggle("proj");
      else if (e.key === "Escape") document.body.classList.remove("proj");
    };
    document.addEventListener("keydown", this.keys);
  },

  init() {
    this.root = document.getElementById("app");
    window.addEventListener("hashchange", () => { clearInterval(this.tick); this.route(); });
    this.route();
  }
};
if (typeof $$ === "undefined") window.$$ = (sel, el) => [...(el || document).querySelectorAll(sel)];
window.openLibrary = () => { App.go("#/p/" + store.get("room", "")); };
document.addEventListener("DOMContentLoaded", () => App.init());
