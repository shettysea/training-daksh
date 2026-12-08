"use strict";
/* Teaching labs. Each Widgets.<name>() returns a DOM node that works on its own (trainer screen or participant device).
   tokenizer: the real GPT-4o tokenizer (o200k_base), loaded on demand.
   embed, predict: illustrative teaching models. Their numbers are hand-written for teaching, not taken from a real model. */

const Widgets = {};

/* ---------- tokenizer loader ---------- */
Widgets.loadTokenizer = function () {
  if (window.GPTTok) return Promise.resolve(true);
  if (Widgets._tokP) return Widgets._tokP;
  Widgets._tokP = new Promise((res) => {
    const s = document.createElement("script"); s.src = "js/vendor/tokenizer.js";
    s.onload = () => res(!!window.GPTTok); s.onerror = () => { Widgets._tokP = null; res(false); };
    document.head.append(s);
  });
  return Widgets._tokP;
};
function tokenChunks(text) {
  const ids = window.GPTTok.encode(text); const out = []; let i = 0;
  while (i < ids.length) {
    let j = i, str = window.GPTTok.decode([ids[j]]);
    while (str.includes("�") && j + 1 < ids.length && j - i < 3) { j++; str = window.GPTTok.decode(ids.slice(i, j + 1)); }
    out.push({ s: str, ids: ids.slice(i, j + 1) }); i = j + 1;
  }
  return out;
}

Widgets.tokenizer = function (opts) {
  opts = opts || {};
  const PRESETS = [
    ["strawberry", "strawberry"],
    ["English", "The student submitted the assignment."],
    ["Marathi", "विद्यार्थ्याने असाइनमेंट सबमिट केले"],
    ["Hindi", "छात्र ने असाइनमेंट जमा कर दिया"],
    ["Numbers", "1234567 + 8910 = ?"],
    ["Wordy", "Hello ChatGPT, I hope you are doing well today. Could you please kindly help me create some questions on thermodynamics, if that is not too much trouble?"],
    ["Trimmed", "Create 10 thermodynamics questions for second-year engineering students. Present as a table."],
    ["Code", "def avg(xs): return sum(xs) / len(xs)"]
  ];
  const ta = h("textarea", { rows: "3", "aria-label": "Text to tokenise", spellcheck: "false" }); ta.value = opts.text || PRESETS[1][1];
  const stats = h("div", { class: "tstats" });
  const view = h("div", { class: "tokview", "aria-live": "polite" });
  const idsCb = h("input", { type: "checkbox", id: "tokids" });
  const note = h("p", { class: "labnote" }, "Uses the GPT-4o tokenizer (o200k_base). Other models cut text slightly differently, but the idea is the same.");
  const status = h("p", { class: "labnote" }, "Loading the tokenizer (about 1 MB, once)...");
  const render = () => {
    const text = ta.value;
    if (!window.GPTTok) { stats.replaceChildren(); view.textContent = text ? "Tokenizer not loaded. Check the internet connection." : ""; return; }
    const ch = text ? tokenChunks(text) : []; const n = ch.reduce((a, c) => a + c.ids.length, 0); const words = (text.trim().match(/\S+/g) || []).length;
    stats.replaceChildren(
      h("div", { class: "tstat" }, h("b", {}, String(n)), h("span", {}, "tokens")),
      h("div", { class: "tstat" }, h("b", {}, String(text.length)), h("span", {}, "characters")),
      h("div", { class: "tstat" }, h("b", {}, String(words)), h("span", {}, "words")),
      h("div", { class: "tstat" }, h("b", {}, n ? (text.length / n).toFixed(1) : "0"), h("span", {}, "chars per token")));
    view.replaceChildren(...ch.map((c, i) => h("span", { class: "tk c" + (i % 6), title: c.ids.join(", ") }, c.s.replace(/ /g, "·").replace(/\n/g, "↵"), idsCb.checked ? h("sup", {}, c.ids.join(",")) : null)));
    if (opts.onChange) opts.onChange(n);
  };
  ta.addEventListener("input", render); idsCb.addEventListener("change", render);
  const pre = h("div", { class: "presets" }, ...PRESETS.map(([l, t]) => h("button", { class: "btn sm", type: "button", onclick: () => { ta.value = t; render(); } }, l)));
  const root = h("div", { class: "lab tokenizer" }, pre, ta, stats, view,
    h("label", { class: "chk" }, idsCb, " Show token numbers"), note, status);
  Widgets.loadTokenizer().then((ok) => { status.hidden = true; if (!ok) { status.hidden = false; status.textContent = "Could not load the tokenizer. Check the connection and reload."; } render(); });
  render();
  return root;
};

/* ---------- meaning map ---------- */
const EMBED_WORDS = {
  syllabus: [20, 22], curriculum: [24, 26], exam: [31, 17], test: [27, 14], assessment: [34, 22], viva: [37, 27], lecture: [17, 31], student: [26, 37], teacher: [19, 41], classroom: [13, 36],
  research: [56, 17], journal: [61, 22], citation: [52, 25], hypothesis: [63, 15], dataset: [58, 29], thesis: [49, 13],
  algorithm: [80, 18], model: [76, 25], token: [85, 26], prompt: [72, 20], GPT: [89, 15], database: [78, 33],
  cricket: [15, 70], football: [21, 76], match: [27, 72], umpire: [12, 79], stadium: [24, 83], wicket: [9, 71],
  chai: [47, 72], samosa: [52, 78], biryani: [59, 74], thali: [45, 80], mango: [56, 85],
  train: [80, 58], traffic: [76, 66], monsoon: [87, 70], potholes: [82, 77], BMC: [71, 60],
  stress: [43, 50], anxiety: [38, 55], joy: [53, 45], calm: [56, 54]
};
Widgets.embed = function () {
  const names = Object.keys(EMBED_WORDS); let sel = "syllabus";
  const svgNS = "http://www.w3.org/2000/svg"; const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("viewBox", "0 0 100 100"); svg.setAttribute("class", "embedmap"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Map of words by meaning");
  const side = h("div", { class: "embside" });
  const near = (w) => names.filter((n) => n !== w).map((n) => [n, Math.hypot(EMBED_WORDS[n][0] - EMBED_WORDS[w][0], EMBED_WORDS[n][1] - EMBED_WORDS[w][1])]).sort((a, b) => a[1] - b[1]).slice(0, 5);
  const draw = () => {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    const nb = near(sel).map((x) => x[0]); const [sx, sy] = EMBED_WORDS[sel];
    nb.forEach((n) => { const l = document.createElementNS(svgNS, "line"); l.setAttribute("x1", sx); l.setAttribute("y1", sy); l.setAttribute("x2", EMBED_WORDS[n][0]); l.setAttribute("y2", EMBED_WORDS[n][1]); l.setAttribute("class", "eline"); svg.append(l); });
    names.forEach((n) => {
      const [x, y] = EMBED_WORDS[n]; const g = document.createElementNS(svgNS, "g"); g.setAttribute("class", "eword" + (n === sel ? " sel" : nb.includes(n) ? " nb" : "")); g.setAttribute("tabindex", "0"); g.setAttribute("role", "button");
      const c = document.createElementNS(svgNS, "circle"); c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", n === sel ? 1.6 : 1.1);
      const t = document.createElementNS(svgNS, "text"); t.setAttribute("x", x + 2); t.setAttribute("y", y + 1); t.textContent = n;
      g.append(c, t); g.addEventListener("click", () => { sel = n; draw(); }); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); sel = n; draw(); } });
      svg.append(g);
    });
    side.replaceChildren(h("h4", {}, "Nearest to ", h("b", {}, sel)), h("ol", {}, ...near(sel).map(([n]) => h("li", {}, n))),
      h("p", { class: "labnote" }, "Illustrative 2D picture. Real embeddings have thousands of dimensions, and closeness comes from how words are used in text."));
  };
  draw();
  return h("div", { class: "lab embed" }, svg, side);
};

/* ---------- prediction lab ---------- */
const PREDICT = [
  { id: "student", base: "The student submitted the", ctx: [
    { label: "No context", pre: "", w: { assignment: 2.3, form: 1.7, report: 1.6, paper: 1.4, application: 1.3, answer: 1.0 } },
    { label: "In a thermodynamics viva", pre: "In a thermodynamics viva, ", w: { answer: 2.6, derivation: 1.7, solution: 1.6, "lab report": 1.0, presentation: 0.9, form: -0.5 } },
    { label: "At the hostel office", pre: "At the hostel office, ", w: { form: 2.5, application: 2.1, "fee receipt": 1.5, request: 1.3, leave: 1.1, assignment: -0.5 } }
  ] },
  { id: "subject", base: "My favourite subject is", ctx: [
    { label: "No context", pre: "", w: { mathematics: 1.9, English: 1.8, science: 1.7, history: 1.5, physics: 1.4, art: 1.0 } },
    { label: "I am an electrical engineer", pre: "I am an electrical engineer. ", w: { "power systems": 2.4, "control systems": 1.9, circuits: 1.8, machines: 1.5, electronics: 1.4, history: -0.5 } },
    { label: "I teach commerce", pre: "I teach commerce. ", w: { accounting: 2.4, economics: 2.0, taxation: 1.6, "business law": 1.4, marketing: 1.3, physics: -0.5 } }
  ] },
  { id: "current", base: "The current", ctx: [
    { label: "Electrical engineering class", pre: "Electrical engineering class: ", w: { flows: 2.4, through: 1.9, is: 1.6, in: 1.2, drawn: 0.9, rating: 0.7 } },
    { label: "Ocean geography class", pre: "Ocean geography class: ", w: { flows: 1.9, carries: 1.7, moves: 1.4, pushes: 1.1, warms: 0.9, is: 1.0 } },
    { label: "Economics class", pre: "Economics class: ", w: { account: 2.6, rate: 1.7, affairs: 1.4, price: 1.1, ratio: 1.0, situation: 0.9 } }
  ] }
];
function softmax(w, T) {
  const ks = Object.keys(w); const m = Math.max(...ks.map((k) => w[k])); const e = ks.map((k) => Math.exp((w[k] - m) / T)); const s = e.reduce((a, b) => a + b, 0);
  return ks.map((k, i) => [k, e[i] / s]).sort((a, b) => b[1] - a[1]);
}
Widgets.predict = function () {
  let si = 0, ci = 0, T = 1.0; const tally = {}; let built = [];
  const sceneBar = h("div", { class: "presets" }), ctxBar = h("div", { class: "presets" });
  const sentence = h("p", { class: "psentence" }), bars = h("div", { class: "pbars" }), tallyBox = h("div", { class: "ptally" });
  const tv = h("b", {}, "1.0"); const sl = h("input", { type: "range", min: "0.2", max: "2", step: "0.1", value: "1", "aria-label": "Temperature" });
  const dist = () => softmax(PREDICT[si].ctx[ci].w, T);
  const pick = () => { const d = dist(); let r = Math.random(), acc = 0; for (const [k, p] of d) { acc += p; if (r <= acc) return k; } return d[0][0]; };
  const draw = () => {
    const sc = PREDICT[si], cx = sc.ctx[ci];
    sceneBar.replaceChildren(...PREDICT.map((s, i) => h("button", { class: "btn sm" + (i === si ? " on" : ""), type: "button", onclick: () => { si = i; ci = 0; built = []; resetTally(); draw(); } }, s.base)));
    ctxBar.replaceChildren(...sc.ctx.map((c, i) => h("button", { class: "btn sm" + (i === ci ? " on" : ""), type: "button", onclick: () => { ci = i; built = []; resetTally(); draw(); } }, c.label)));
    sentence.replaceChildren(h("span", { class: "dim" }, cx.pre), sc.base + " ", h("span", { class: "pnext" }, built.length ? built.join(" ") : "___"));
    const d = dist();
    bars.replaceChildren(...d.map(([k, p]) => h("div", { class: "prow" }, h("span", { class: "pk" }, k), h("span", { class: "pbar" }, h("i", { style: "width:" + (p * 100).toFixed(1) + "%" })), h("span", { class: "pp" }, (p * 100).toFixed(0) + "%"))));
    const keys = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
    tallyBox.replaceChildren(keys.length ? h("p", {}, h("b", {}, "Sampled: "), keys.map((k) => k + " x" + tally[k]).join(",  ")) : h("p", { class: "labnote" }, "Press Sample 10 times: the same input will not always give the same word."));
  };
  const resetTally = () => { Object.keys(tally).forEach((k) => delete tally[k]); };
  sl.addEventListener("input", () => { T = parseFloat(sl.value); tv.textContent = T.toFixed(1); draw(); });
  const once = h("button", { class: "btn primary sm", type: "button", onclick: () => { built = [pick()]; draw(); } }, "Sample once");
  const ten = h("button", { class: "btn sm", type: "button", onclick: () => { resetTally(); for (let i = 0; i < 10; i++) { const k = pick(); tally[k] = (tally[k] || 0) + 1; } draw(); } }, "Sample 10 times");
  draw();
  return h("div", { class: "lab predict" }, h("p", { class: "labrow" }, h("b", {}, "Sentence:")), sceneBar, h("p", { class: "labrow" }, h("b", {}, "Context:")), ctxBar, sentence, bars,
    h("div", { class: "tempbox" }, h("span", {}, "Temperature (how adventurous):  "), tv, sl, h("small", {}, "Low = always the top word. High = more surprises.")), h("div", { class: "presets" }, once, ten), tallyBox,
    h("p", { class: "labnote" }, "Illustrative numbers, written for teaching. A real model scores thousands of tokens, but it behaves this way."));
};

/* ---------- token cost lab ---------- */
Widgets.cost = function () {
  const F = { p1: 30, cA: 6, pc: 40, rep: 500, p2: 220, cB: 1, pr: 40, inP: 2.5, outP: 10, runs: 100 };
  const inputs = {}; const out = h("div", { class: "costout" });
  const num = (key, label, step) => { const i = h("input", { type: "number", min: "0", step: step || "1", value: String(F[key]), "aria-label": label }); i.addEventListener("input", () => { F[key] = Math.max(0, parseFloat(i.value) || 0); calc(); }); inputs[key] = i; return h("label", { class: "numf" }, h("span", {}, label), i); };
  const run = (first, corr, cp, rep) => {
    let hist = 0, inTot = 0, outTot = 0; const per = [];
    for (let i = 0; i <= corr; i++) { const p = i === 0 ? first : cp; const inp = hist + p; inTot += inp; outTot += rep; hist = inp + rep; per.push(inp); }
    return { inTot, outTot, all: inTot + outTot, turns: corr + 1, per };
  };
  const money = (r) => (r.inTot * F.inP + r.outTot * F.outP) / 1e6;
  const fmt = (n) => Math.round(n).toLocaleString("en-IN");
  function calc() {
    const A = run(F.p1, F.cA, F.pc, F.rep), B = run(F.p2, F.cB, F.pr, F.rep);
    const max = Math.max(A.all, B.all, 1); const save = A.all ? (1 - B.all / A.all) * 100 : 0;
    const bar = (label, r, cls) => h("div", { class: "cbar " + cls }, h("div", { class: "clabel" }, h("b", {}, label), "  " + r.turns + " messages"),
      h("div", { class: "ctrack" }, h("i", { class: "cin", style: "width:" + (r.inTot / max * 100) + "%" }), h("i", { class: "cout", style: "width:" + (r.outTot / max * 100) + "%" })),
      h("div", { class: "cnum" }, fmt(r.all) + " tokens (", fmt(r.inTot) + " in, " + fmt(r.outTot) + " out)"));
    out.replaceChildren(bar("A. Vague start + corrections", A, "a"), bar("B. One clear RCTF prompt", B, "b"),
      h("p", { class: "csave" }, h("b", {}, save.toFixed(0) + "% fewer tokens"), " with B. Per 100 runs at your rates: A ", h("b", {}, (money(A) * F.runs).toFixed(2)), " against B ", h("b", {}, (money(B) * F.runs).toFixed(2)), "."),
      h("p", { class: "labnote" }, "Message-by-message, A processes: " + A.per.map(fmt).join(", ") + " input tokens. History grows every turn because the whole chat is sent again."),
      h("p", { class: "labnote" }, "A teaching model. It assumes the full chat is resent each turn, as chat models do. Real apps may cache or trim history, and the free ChatGPT app counts messages, not tokens. The prices are examples: use your own plan or API rate."));
  }
  const root = h("div", { class: "lab cost" },
    h("div", { class: "costgrid" },
      h("div", { class: "costcol a" }, h("h4", {}, "A. Vague start + corrections"), num("p1", "First prompt (tokens)"), num("cA", "Corrections needed"), num("pc", "Each correction (tokens)")),
      h("div", { class: "costcol b" }, h("h4", {}, "B. One clear RCTF prompt"), num("p2", "RCTF prompt (tokens)"), num("cB", "Refinements needed"), num("pr", "Each refinement (tokens)")),
      h("div", { class: "costcol" }, h("h4", {}, "Both"), num("rep", "Reply length (tokens)"), num("inP", "Price per 1M input tokens", "0.1"), num("outP", "Price per 1M output tokens", "0.1"), num("runs", "Runs per month"))),
    out);
  calc();
  return root;
};
