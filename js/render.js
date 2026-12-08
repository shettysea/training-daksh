"use strict";
/* Slide renderers. renderSlide(slide, ctx) draws one slide for the trainer stage (ctx.mode "host") or a participant (ctx.mode "part").
   ctx: { mode, state, d (summary data), open, reveal, step, room, send(key, value), mine(key), onHide(slideId, key), onSpot(text, who) } */

function joinUrl(room) { return location.href.split("#")[0] + "#/j/" + room; }
function qrNode(url, cell) {
  try { const q = qrcode(0, "M"); q.addData(url); q.make(); const d = h("div", { class: "qr", role: "img", "aria-label": "QR code to join" }); d.innerHTML = q.createSvgTag(cell || 5, 2, "QR code", "QR code"); return d; }
  catch (e) { return h("div", { class: "qr" }, "QR unavailable"); }
}
function joinBlock(room) {
  return h("div", { class: "joinblock" }, qrNode(joinUrl(room), 6),
    h("div", {}, h("p", { class: "jlabel" }, "Join at"), h("p", { class: "jurl" }, joinUrl(room).replace(/^https?:\/\//, "").replace("#/j/", "  code ")), h("p", { class: "jcode" }, room)));
}

/* ---------- generic result bits ---------- */
function barList(labels, counts, opts) {
  opts = opts || {}; const total = opts.total || counts.reduce((a, b) => a + b, 0) || 1; const max = Math.max(...counts, 1);
  return h("ul", { class: "bars" }, labels.map((l, i) => h("li", { class: (opts.hi === i ? "hi " : "") + (opts.dim && opts.hi != null && opts.hi !== i ? "dim" : "") },
    h("span", { class: "bl" }, l), h("span", { class: "bt" }, h("i", { style: "width:" + (counts[i] / max * 100) + "%" })), h("span", { class: "bn" }, counts[i], h("small", {}, " " + Math.round(counts[i] / total * 100) + "%")))));
}
function wordCloud(words) {
  if (!words || !words.length) return h("p", { class: "muted" }, "Waiting for words...");
  const max = words[0][1];
  return h("div", { class: "cloud" }, words.map(([w, c], i) => h("span", { class: "cw c" + (i % 6), style: "font-size:" + (18 + 46 * (c / max)) + "px" }, w)));
}
function stickies(items, ctx, slide) {
  if (!items || !items.length) return h("p", { class: "muted" }, "Waiting for entries...");
  return h("div", { class: "stickies" }, items.map((it, i) => h("div", { class: "sticky c" + (i % 5), onclick: () => ctx.onSpot && ctx.onSpot(it.t, it.n) },
    h("p", {}, it.t), h("small", {}, it.n), ctx.mode === "host" ? h("button", { class: "x", type: "button", title: "Hide this entry", "aria-label": "Hide this entry", onclick: (e) => { e.stopPropagation(); ctx.onHide(slide.id, it.k); } }, "×") : null)));
}
function rctfChips(sc) { return h("span", { class: "rchips" }, ["R", "C", "T", "F"].map((k) => h("b", { class: sc.parts[k] ? "on" : "" }, k))); }

/* ---------- results (shared by trainer and participants) ---------- */
const Results = {
  poll(s, d) { return h("div", {}, barList(s.options, d.counts, { total: d.n }), h("p", { class: "muted" }, d.n + " responded")); },
  scale(s, d) {
    const N = s.n || 5; const labels = Array.from({ length: N }, (_, i) => String(i + 1));
    const kids = [barList(labels, d.counts, { total: d.n })];
    kids.push(h("p", { class: "big" }, d.avg != null ? "Average " + d.avg.toFixed(1) + " of " + N : "No responses yet"));
    if (s.compare && d.cmpAvg != null && d.avg != null) kids.push(h("p", { class: "muted" }, "At the start it was " + d.cmpAvg.toFixed(1) + ". Change: " + (d.avg - d.cmpAvg >= 0 ? "+" : "") + (d.avg - d.cmpAvg).toFixed(1)));
    return h("div", {}, kids);
  },
  quiz(s, d, ctx) {
    const reveal = ctx.reveal; return h("div", {}, barList(s.options, d.counts, { total: d.n, hi: reveal ? s.correct : null, dim: reveal }),
      h("p", { class: "muted" }, d.n + " answered" + (reveal ? ", " + (d.n ? Math.round(d.ok / d.n * 100) : 0) + "% correct" : "")),
      reveal ? h("div", { class: "why" }, h("b", {}, "Why: "), s.why) : null);
  },
  words(s, d) { return wordCloud(d.words); },
  wall(s, d, ctx) { return stickies(d.items, ctx, s); },
  qa(s, d, ctx) {
    if (!d.items || !d.items.length) return h("p", { class: "muted" }, "No questions yet.");
    return h("ul", { class: "qlist" }, d.items.map((q) => {
      const voted = ctx.mode === "part" && ctx.voted && ctx.voted(q.k);
      return h("li", { onclick: ctx.mode === "host" ? () => ctx.onSpot(q.t, q.n) : null },
        ctx.mode === "part" ? h("button", { class: "vote" + (voted ? " on" : ""), type: "button", "aria-pressed": voted ? "true" : "false", "aria-label": "Upvote", onclick: (e) => { e.stopPropagation(); ctx.onVote(q.k, !voted); } }, "▲ ", q.votes) : h("span", { class: "vcount" }, "▲ " + q.votes),
        h("span", { class: "qt" }, q.t, h("small", {}, " " + q.n)),
        ctx.mode === "host" ? h("button", { class: "x", type: "button", title: "Hide", "aria-label": "Hide", onclick: (e) => { e.stopPropagation(); ctx.onHide(s.id, q.k); } }, "×") : null);
    }));
  },
  prompt(s, d) {
    return h("div", {}, h("p", { class: "big" }, d.avg != null ? "Average RCTF score " + d.avg.toFixed(1) + " of 4" : "No prompts yet"),
      barList(["0 of 4", "1 of 4", "2 of 4", "3 of 4", "4 of 4"], d.dist || [0, 0, 0, 0, 0], { total: d.n }),
      h("div", { class: "samples" }, (d.samples || []).map((x) => h("div", { class: "sample", onclick: () => {} }, h("p", {}, x.t), h("small", {}, x.n + "  RCTF " + x.score + "/4")))));
  },
  estimate(s, d, ctx) {
    if (!d.n) return h("p", { class: "muted" }, "Waiting for estimates...");
    const kids = [h("div", { class: "kpis" }, h("div", {}, h("b", {}, String(Math.round(d.median))), h("span", {}, "median")), h("div", {}, h("b", {}, String(Math.round(d.mean))), h("span", {}, "average")), h("div", {}, h("b", {}, d.min + " to " + d.max), h("span", {}, "range")), h("div", {}, h("b", {}, String(d.n)), h("span", {}, "guesses"))),
      h("div", { class: "hist" }, d.bins.map((c) => h("i", { style: "height:" + (c / Math.max(...d.bins, 1) * 100) + "%" })))];
    if (ctx.reveal && s.answer != null) kids.push(h("p", { class: "big ans" }, "Answer: " + s.answer + " " + (s.unit || "")));
    return h("div", {}, kids);
  },
  tokenlab(s, d) {
    if (!d.n) return h("p", { class: "muted" }, "Waiting for prompts...");
    return h("div", {}, h("p", { class: "muted" }, d.n + " entered, " + d.valid + " kept every requirement. Original prompt: " + countTokens(s.base) + " tokens."),
      h("ol", { class: "lboard" }, (d.best || []).map((x) => h("li", {}, h("span", { class: "ln" }, x.n), h("span", { class: "lp" }, x.tokens + " tokens"), h("em", {}, shortText(x.t, 140))))));
  },
  classify(s, d, ctx) {
    const reveal = ctx.reveal;
    return h("div", { class: "cls" }, s.items.map((it, i) => {
      const row = d.per[i]; const tot = row.reduce((a, b) => a + b, 0) || 1;
      return h("div", { class: "clsrow" }, h("p", {}, it.t), h("div", { class: "split" }, s.labels.map((l, j) => h("span", { class: "seg" + (reveal && it.a === j ? " ok" : ""), style: "flex:" + Math.max(row[j], 0.2) }, l + " " + Math.round(row[j] / tot * 100) + "%"))),
        reveal ? h("small", {}, it.why) : null);
    }));
  },
  board(s, d) {
    const b = d.board || []; if (!b.length) return h("p", { class: "muted" }, "No scores yet.");
    return h("ol", { class: "lboard big" }, b.map((x, i) => h("li", {}, h("span", { class: "rk" }, i + 1), h("span", { class: "ln" }, x.n), h("span", { class: "lp" }, x.pts + " pts"))));
  }
};

/* ---------- participant inputs ---------- */
const Inputs = {};
function sendButton(ctx, label, onclick) { return h("button", { class: "btn primary big", type: "button", onclick }, label || "Send"); }
function statusLine() { return h("p", { class: "sent", "aria-live": "polite" }); }
function say(el, msg, bad) { el.textContent = msg; el.className = "sent" + (bad ? " bad" : ""); }
async function doSend(ctx, el, key, value, okMsg) {
  say(el, "Sending...");
  const r = await ctx.send(key, value);
  if (r.ok) say(el, okMsg || "Sent. You can change it until the trainer closes this.");
  else if (r.error === "closed") say(el, "This question has just been closed.", true);
  else if (r.error === "limit") say(el, "You have reached the limit for this question.", true);
  else say(el, "Could not send. Check your connection and try again.", true);
  return r;
}

Inputs.poll = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid); const multi = !!s.multi; const sel = new Set(prev ? [].concat(prev.c) : []);
  const wrap = h("div", { class: "choices" });
  const draw = () => wrap.replaceChildren(...s.options.map((o, i) => h("button", { class: "choice" + (sel.has(i) ? " on" : ""), type: "button", "aria-pressed": sel.has(i) ? "true" : "false",
    onclick: () => { if (multi) { sel.has(i) ? sel.delete(i) : sel.add(i); } else { sel.clear(); sel.add(i); } draw(); if (!multi) doSend(ctx, st, ctx.pid, { c: i }); } }, o)));
  draw();
  return h("div", {}, wrap, multi ? sendButton(ctx, "Send", () => { if (sel.size) doSend(ctx, st, ctx.pid, { c: [...sel].sort() }); else say(st, "Pick at least one.", true); }) : null, st);
};
Inputs.scale = function (s, ctx) {
  const st = statusLine(); const N = s.n || 5; const prev = ctx.mine(ctx.pid); let cur = prev ? prev.x : null; const wrap = h("div", { class: "scalebtns" });
  const draw = () => wrap.replaceChildren(...Array.from({ length: N }, (_, i) => h("button", { class: "choice sq" + (cur === i + 1 ? " on" : ""), type: "button", onclick: () => { cur = i + 1; draw(); doSend(ctx, st, ctx.pid, { x: cur }); } }, String(i + 1))));
  draw(); return h("div", {}, h("div", { class: "scalelab" }, h("span", {}, s.lo), h("span", {}, s.hi)), wrap, st);
};
Inputs.quiz = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid); let cur = prev ? prev.c : null; const wrap = h("div", { class: "choices" });
  const draw = () => wrap.replaceChildren(...s.options.map((o, i) => {
    const cls = "choice" + (cur === i ? " on" : "") + (ctx.reveal && i === s.correct ? " right" : "") + (ctx.reveal && cur === i && i !== s.correct ? " wrong" : "");
    return h("button", { class: cls, type: "button", disabled: !ctx.open, onclick: () => { cur = i; draw(); doSend(ctx, st, ctx.pid, { c: i }, "Locked in. You can change it until time is up."); } }, o);
  }));
  draw(); return h("div", {}, wrap, st);
};
Inputs.words = function (s, ctx) {
  const st = statusLine(); const max = s.max || 3; const prev = ctx.mine(ctx.pid); const ins = [];
  for (let i = 0; i < max; i++) { const e = h("input", { type: "text", maxlength: "30", "data-keep": s.id + "w" + i, placeholder: max > 1 ? "Word " + (i + 1) : "Your word", "aria-label": "Word " + (i + 1) }); if (prev && prev.w && prev.w[i]) e.value = prev.w[i]; ins.push(e); }
  return h("div", {}, h("div", { class: "winputs" }, ins), sendButton(ctx, "Send", () => { const w = ins.map((e) => e.value.trim()).filter(Boolean); if (w.length) doSend(ctx, st, ctx.pid, { w }); else say(st, "Type at least one word.", true); }), st);
};
Inputs.wall = function (s, ctx) {
  const st = statusLine(); const max = s.max || 1; const mine = Object.entries(ctx.mineAll()).filter(([k]) => k.startsWith("w~"));
  const ta = h("textarea", { rows: "3", maxlength: "280", "data-keep": s.id + "t", placeholder: "Type here", "aria-label": "Your entry" });
  const left = max - mine.length; const list = h("ul", { class: "myents" }, mine.map(([k, v]) => h("li", {}, v.t)));
  const btn = sendButton(ctx, "Post", async () => {
    const t = ta.value.trim(); if (!t) { say(st, "Type something first.", true); return; }
    const r = await doSend(ctx, st, "w~" + uid(8), { t }, "Posted."); if (r.ok) { ta.value = ""; ctx.rerender(); }
  });
  return left > 0 ? h("div", {}, ta, h("p", { class: "muted" }, left + " of " + max + " left"), btn, st, list) : h("div", {}, h("p", { class: "sent" }, "You have posted all " + max + ". Watch the screen."), list);
};
Inputs.qa = function (s, ctx) {
  const st = statusLine(); const ta = h("textarea", { rows: "2", maxlength: "280", "data-keep": s.id + "q", placeholder: "Type your question", "aria-label": "Your question" });
  const btn = sendButton(ctx, "Ask", async () => { const t = ta.value.trim(); if (!t) { say(st, "Type a question first.", true); return; } const r = await doSend(ctx, st, "q~" + uid(8), { t }, "Question sent."); if (r.ok) ta.value = ""; });
  return h("div", {}, ta, btn, st);
};
Inputs.prompt = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid);
  const ta = h("textarea", { rows: "6", maxlength: "1500", "data-keep": s.id + "p", placeholder: "Type your prompt exactly as you would send it to the AI", "aria-label": "Your prompt" }); if (prev) ta.value = prev.t;
  const chk = h("div", { class: "rctfbox" });
  const upd = () => { const c = rctfCheck(ta.value); chk.replaceChildren(h("p", { class: "muted" }, "Live check (rough): "), h("div", { class: "rctfrow" }, [["R", "Role"], ["C", "Context"], ["T", "Task"], ["F", "Format"]].map(([k, l]) => h("span", { class: "rpill" + (c.parts[k] ? " on" : "") }, (c.parts[k] ? "✓ " : "") + l)))); return c; };
  ta.addEventListener("input", upd); upd();
  return h("div", {}, ta, chk, sendButton(ctx, "Send", () => { const t = ta.value.trim(); if (t.length < 5) { say(st, "Type your prompt first.", true); return; } const c = rctfCheck(t); doSend(ctx, st, ctx.pid, { t, score: c.score }, "Sent. Your RCTF score: " + c.score + " of 4."); }), st);
};
Inputs.estimate = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid); const inp = h("input", { type: "number", inputmode: "numeric", min: "0", "data-keep": s.id + "n", placeholder: "Your estimate", "aria-label": "Your estimate" }); if (prev) inp.value = prev.x;
  return h("div", {}, inp, sendButton(ctx, "Send", () => { const x = parseFloat(inp.value); if (isNaN(x)) { say(st, "Type a number.", true); return; } doSend(ctx, st, ctx.pid, { x }); }), st);
};
Inputs.tokenlab = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid); const ta = h("textarea", { rows: "5", maxlength: "800", "data-keep": s.id + "t", "aria-label": "Your shortened prompt" }); ta.value = prev ? prev.t : s.base;
  const info = h("div", { class: "tokinfo" });
  const upd = () => { const t = ta.value; const n = window.GPTTok ? countTokens(t) : null; const must = (s.must || []).map((g, i) => ({ l: (s.mustLabels || [])[i] || g[0], ok: g.some((w) => t.toLowerCase().includes(w.toLowerCase())) }));
    info.replaceChildren(h("p", { class: "big" }, (n == null ? "~" + countTokens(t) : n) + " tokens", h("small", {}, "  (original " + countTokens(s.base) + ")")), h("div", { class: "rctfrow" }, must.map((m) => h("span", { class: "rpill" + (m.ok ? " on" : "") }, (m.ok ? "✓ " : "") + m.l)))); };
  ta.addEventListener("input", upd); upd(); Widgets.loadTokenizer().then(upd);
  return h("div", {}, ta, info, sendButton(ctx, "Submit my prompt", () => { const t = ta.value.trim(); if (!t) return; doSend(ctx, st, ctx.pid, { t, n: countTokens(t), ok: tokenlabValid(s, t) }, tokenlabValid(s, t) ? "Sent. It keeps every requirement." : "Sent, but it is missing a requirement. Fix it and send again."); }), st);
};
Inputs.classify = function (s, ctx) {
  const st = statusLine(); const prev = ctx.mine(ctx.pid); const a = prev && prev.a ? prev.a.slice() : s.items.map(() => null); const wrap = h("div", { class: "cls" });
  const draw = () => wrap.replaceChildren(...s.items.map((it, i) => h("div", { class: "clsrow" }, h("p", {}, it.t), h("div", { class: "lbtns" }, s.labels.map((l, j) => {
    const cls = "choice sm" + (a[i] === j ? " on" : "") + (ctx.reveal && it.a === j ? " right" : "") + (ctx.reveal && a[i] === j && it.a !== j ? " wrong" : "");
    return h("button", { class: cls, type: "button", disabled: !ctx.open, onclick: () => { a[i] = j; draw(); } }, l);
  })), ctx.reveal ? h("small", {}, it.why) : null)));
  draw(); return h("div", {}, wrap, ctx.open ? sendButton(ctx, "Submit", () => { if (a.some((x) => x == null)) { say(st, "Answer every line first.", true); return; } doSend(ctx, st, ctx.pid, { a }, "Submitted."); }) : null, st);
};

/* ---------- teach slides ---------- */
function teachBody(s, ctx) {
  const kids = [];
  const lay = s.layout || (s.points ? "list" : "list");
  if (lay === "hero" || lay === "list") {
    if (s.points) kids.push(h("ul", { class: "plist" }, s.points.map((p) => h("li", {}, p))));
  } else if (lay === "compare") {
    const head = s.head || ["Before", "After"];
    kids.push(h("table", { class: "cmp" }, h("thead", {}, h("tr", {}, head.map((x) => h("th", {}, x)))), h("tbody", {}, s.rows.map((r) => h("tr", {}, r.map((c) => h("td", {}, c)))))));
  } else if (lay === "cards") {
    const shown = s.steps ? Math.min(ctx.step || 0, s.cards.length) : s.cards.length; const n = s.cards.length; const cols = s.cols || (n <= 3 ? n : n === 4 ? 4 : n === 5 ? 5 : 3);
    kids.push(h("div", { class: "cards c" + cols }, s.cards.map((c, i) => h("div", { class: "card" + (i < shown ? " in" : " out") }, h("b", { class: "cb" }, c[0]), h("h3", {}, c[1]), c[2] ? h("p", {}, c[2]) : null))));
  } else if (lay === "box") {
    const text = s.text === "ASSISTANT" ? ASSISTANT_TEMPLATE : s.text; const note = h("span", { class: "sent" });
    kids.push(h("div", { class: "boxtext" }, h("p", {}, text)), h("button", { class: "btn sm", type: "button", onclick: async () => { note.textContent = (await copyText(text)) ? "Copied" : "Select the text and press Ctrl+C"; } }, "Copy"), note);
  }
  return kids;
}

/* ---------- timer ---------- */
function timerNode(ctx) {
  if (!ctx.state.timerEnd) return null; const end = ctx.state.timerEnd; const el = h("div", { class: "timer", "aria-live": "off" });
  const tick = () => { const left = (end - Clock.now()) / 1000; el.textContent = left > 0 ? "⏱ " + fmtTime(left) : "Time is up"; el.classList.toggle("up", left <= 0); if (!el.isConnected && !el._first) { el._first = true; } };
  tick(); el._int = setInterval(() => { if (!el.isConnected) { clearInterval(el._int); return; } tick(); }, 500); return el;
}

/* ---------- main entry ---------- */
function renderSlide(s, ctx) {
  const t = s.type; const blk = BLOCKS.find((b) => b.id === s.block);
  const head = [h("p", { class: "eyebrow" }, blk ? blk.title : ""), h("h2", {}, s.title)];
  if (s.sub) head.push(h("p", { class: "sub" }, s.sub));
  const root = h("section", { class: "slide sl-" + t + (ctx.mode === "host" ? " hostview" : "") }, head);
  const tm = timerNode(ctx); if (tm) root.append(tm);
  if (t === "teach") {
    if (s.join && ctx.mode === "host") root.append(joinBlock(ctx.room));
    root.append(...teachBody(s, ctx));
  } else if (t === "task") {
    root.append(h("ol", { class: "steps" }, s.steps.map((x) => h("li", {}, x))), ctx.mode === "host" ? h("p", { class: "muted" }, "Use the timer buttons to start the clock.") : h("p", { class: "muted" }, "Do this in your own AI tool, then watch the screen."));
  } else if (t === "break") {
    root.append(h("p", { class: "bigtime" }, s.mins + " minutes"));
  } else if (t === "lab") {
    root.append(Widgets[s.widget]());
  } else if (t === "end") {
    const f = (window.DL_CONFIG || {}).FEEDBACK_URL; root.append(h("p", { class: "sub" }, window.DL_CONFIG.TRAINER)); if (f) root.append(h("a", { class: "btn primary big", href: f, target: "_blank", rel: "noopener" }, "Give feedback"));
  } else if (t === "board") {
    root.append(ctx.d ? Results.board(s, ctx.d, ctx) : h("p", { class: "muted" }, "The leaderboard appears when the trainer shows it."));
  } else if (INPUT_TYPES.has(t)) {
    if (s.lead) root.append(h("p", { class: "lead" }, s.lead));
    if (s.seed) root.append(h("p", { class: "seed" }, s.seed));
    if (t === "tokenlab") root.append(h("div", { class: "boxtext" }, h("p", {}, s.base)), h("p", { class: "muted" }, "Keep: " + (s.mustLabels || []).join(", ")));
    if (ctx.mode === "host") {
      root.append(h("p", { class: "livebar" }, ctx.open ? h("span", { class: "dot" }) : null, ctx.open ? "Open: " : "Closed: ", ctx.d && ctx.d.n != null ? ctx.d.n + " responded" : ""));
      if (ctx.d) root.append(Results[t](s, ctx.d, ctx));
    } else {
      if (ctx.reveal && ctx.d) root.append(Results[t](s, ctx.d, ctx));
      if (t === "qa" && !ctx.reveal && ctx.d) root.append(Results.qa(s, ctx.d, ctx));
      if (ctx.open || t === "classify" || t === "quiz") {
        if (!ctx.open) root.append(h("p", { class: "muted" }, "Closed. Watch the screen."));
        if (ctx.open || ctx.mine(ctx.pid) !== undefined) root.append(Inputs[t](s, ctx));
      } else if (!ctx.reveal) root.append(h("p", { class: "muted" }, "Waiting for the trainer to open this."));
    }
  }
  if (t === "quiz" && ctx.mode === "part" && ctx.reveal) { const m = ctx.mine(ctx.pid); root.append(h("p", { class: "verdict " + (m && m.c === s.correct ? "ok" : "no") }, m ? (m.c === s.correct ? "Correct. +100 points" : "Not this time. " + s.why) : "You did not answer this one. " + s.why)); }
  if (t === "classify" && ctx.mode === "part" && ctx.reveal) { const m = ctx.mine(ctx.pid); if (m) root.append(h("p", { class: "verdict ok" }, classifyCorrect(s, m) + " of " + s.items.length + " right. +" + classifyCorrect(s, m) * 20 + " points")); }
  return root;
}

/* ---------- spotlight overlay ---------- */
function showSpot(text, who) {
  const old = $(".spot"); if (old) old.remove();
  const o = h("div", { class: "spot", role: "dialog", "aria-label": "Spotlight", onclick: () => o.remove() }, h("blockquote", {}, text), h("p", {}, who || ""), h("small", {}, "Click or press Esc to close"));
  document.body.append(o);
  const esc = (e) => { if (e.key === "Escape") { o.remove(); document.removeEventListener("keydown", esc); } }; document.addEventListener("keydown", esc);
}

/* ---------- toast ---------- */
function toast(msg) { const t = h("div", { class: "toast", role: "status" }, msg); document.body.append(t); setTimeout(() => t.remove(), 2600); }
