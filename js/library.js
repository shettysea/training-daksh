"use strict";
/* Library tab for participants: ready prompts, an RCTF builder, checklists, and a cheat sheet. Works offline once loaded. */

const Library = {
  tab: "prompts", q: "", cat: "All",
  view() {
    const root = h("div", { class: "library" });
    const tabs = [["prompts", "Prompts"], ["builder", "RCTF builder"], ["checks", "Checklists"], ["cheat", "Cheat sheet"]];
    const bar = h("div", { class: "subtabs", role: "tablist" }, tabs.map(([k, l]) => h("button", { class: "subtab" + (this.tab === k ? " on" : ""), type: "button", role: "tab", "aria-selected": this.tab === k ? "true" : "false", onclick: () => { this.tab = k; this.redraw(root); } }, l)));
    root.append(bar, h("div", { class: "libbody" }));
    this.fill(root); return root;
  },
  redraw(root) { const nb = this.view(); root.replaceWith(nb); },
  fill(root) {
    const body = $(".libbody", root);
    if (this.tab === "prompts") body.append(this.prompts());
    else if (this.tab === "builder") body.append(this.builder());
    else if (this.tab === "checks") body.append(this.checks());
    else body.append(this.cheat());
  },
  prompts() {
    const wrap = h("div", {}); const cats = ["All", ...new Set(PROMPTS.map((p) => p.cat))];
    const q = h("input", { type: "search", placeholder: "Search prompts", "aria-label": "Search prompts", value: this.q });
    const list = h("div", { class: "plist2" });
    const draw = () => {
      const qq = q.value.toLowerCase(); this.q = q.value;
      list.replaceChildren(...PROMPTS.filter((p) => (this.cat === "All" || p.cat === this.cat) && (!qq || (p.title + " " + p.text).toLowerCase().includes(qq))).map((p) => {
        const note = h("span", { class: "sent" });
        return h("details", { class: "pcard" }, h("summary", {}, h("b", {}, p.title), h("small", {}, "  " + p.cat)),
          h("p", { class: "ptext" }, p.text), h("div", { class: "rowbtn" }, h("button", { class: "btn sm primary", type: "button", onclick: async () => { note.textContent = (await copyText(p.text)) ? "Copied. Fill the [brackets]." : "Select the text and press Ctrl+C"; } }, "Copy"), note));
      }));
      if (!list.children.length) list.append(h("p", { class: "muted" }, "No prompt matches."));
    };
    q.addEventListener("input", draw);
    wrap.append(q, h("div", { class: "chips" }, cats.map((c) => h("button", { class: "chip" + (this.cat === c ? " on" : ""), type: "button", onclick: () => { this.cat = c; this.redraw($(".library")); } }, c))), list); draw(); return wrap;
  },
  builder() {
    const f = { R: "You are an experienced [subject] teacher.", C: "I teach [programme, semester]. Here is the syllabus unit: [paste].", T: "Create [what] for [purpose].", F: "Present as a [table or list], under [number] words." };
    const mk = (k, l, hint) => { const t = h("textarea", { rows: "2", "aria-label": l, "data-keep": "bld" + k }); t.value = store.get("bld" + k, f[k]); t.addEventListener("input", upd); return h("label", { class: "bfield" }, h("span", {}, h("b", {}, k), "  " + l + "  ", h("small", {}, hint)), t); };
    const out = h("div", { class: "bout" }); const chips = h("div", { class: "rctfrow" }); const note = h("span", { class: "sent" });
    const ids = { R: mk("R", "Role", "Who should the AI be?"), C: mk("C", "Context", "Who are you, who is it for, what material?"), T: mk("T", "Task", "What exactly should it produce?"), F: mk("F", "Format", "Table, length, structure") };
    function get() { return ["R", "C", "T", "F"].map((k) => $("textarea", ids[k]).value.trim()).filter(Boolean).join("\n"); }
    function upd() { ["R", "C", "T", "F"].forEach((k) => store.set("bld" + k, $("textarea", ids[k]).value)); const text = get(); const c = rctfCheck(text); out.textContent = text; chips.replaceChildren(...[["R", "Role"], ["C", "Context"], ["T", "Task"], ["F", "Format"]].map(([k, l]) => h("span", { class: "rpill" + (c.parts[k] ? " on" : "") }, (c.parts[k] ? "✓ " : "") + l))); }
    const root = h("div", { class: "builder" }, ids.R, ids.C, ids.T, ids.F, h("p", { class: "muted" }, "Assembled prompt"), out, chips,
      h("div", { class: "rowbtn" }, h("button", { class: "btn primary sm", type: "button", onclick: async () => { note.textContent = (await copyText(get())) ? "Copied" : "Select the text and press Ctrl+C"; } }, "Copy"), note));
    upd(); return root;
  },
  checks() {
    const done = new Set(store.get("verify", []));
    const list = h("ul", { class: "chk" }, VERIFY.map((t, i) => h("li", {}, h("label", {}, h("input", { type: "checkbox", checked: done.has(i) ? "" : null, onchange: (e) => { e.target.checked ? done.add(i) : done.delete(i); store.set("verify", [...done]); } }), " " + t))));
    const tree = h("div", { class: "tree" }); let step = 0; let verdict = null;
    const draw = () => {
      if (verdict) { tree.replaceChildren(h("p", { class: "verdict " + (verdict.ok ? "ok" : "no") }, verdict.msg), h("button", { class: "btn sm", type: "button", onclick: () => { step = 0; verdict = null; draw(); } }, "Start again")); return; }
      if (step >= SAFETY.length) { tree.replaceChildren(h("p", { class: "verdict ok" }, "You can go ahead. Keep to the minimum you need and check the output."), h("button", { class: "btn sm", type: "button", onclick: () => { step = 0; draw(); } }, "Start again")); return; }
      const s = SAFETY[step]; tree.replaceChildren(h("p", { class: "tq" }, (step + 1) + " of " + SAFETY.length + ". " + s.q),
        h("div", { class: "rowbtn" }, h("button", { class: "btn primary sm", type: "button", onclick: () => { if (s.yes) verdict = { ok: false, msg: s.yes }; else step++; draw(); } }, "Yes"), h("button", { class: "btn sm", type: "button", onclick: () => { if (s.no) verdict = { ok: false, msg: s.no }; else step++; draw(); } }, "No")));
    };
    draw();
    return h("div", {}, h("h3", {}, "Verify before you use it"), list, h("h3", {}, "Is it safe to paste?"), tree);
  },
  cheat() {
    return h("div", {}, h("h3", {}, "One-page recap"), h("table", { class: "cmp" }, h("tbody", {}, CHEAT.map((r) => h("tr", {}, h("th", {}, r[0]), h("td", {}, r[1]))))),
      h("h3", {}, "Eight follow-ups"), h("ol", { class: "fol" }, FOLLOWUPS.map((x) => h("li", {}, x))), h("h3", {}, "Subject assistant instructions"), h("p", { class: "ptext" }, ASSISTANT_TEMPLATE),
      h("h3", {}, "Glossary"), h("dl", { class: "gloss" }, GLOSSARY.map(([t, d]) => [h("dt", {}, t), h("dd", {}, d)])));
  }
};
