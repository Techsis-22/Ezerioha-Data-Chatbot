// Draws the conversation. All text is added as plain text, so nothing typed here can run as code.
(function () {
  const K = window.KNOWLEDGE, brain = window.makeBrain(K);
  const log = document.getElementById("log"), form = document.getElementById("ask"), box = document.getElementById("q");
  let lastProject = null;

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  // Turns **bold** and [links](https://...) from knowledge.js into page elements.
  function inline(parent, text) {
    const parts = /\*\*(.+?)\*\*|\[(.+?)\]\((https:\/\/[^)\s]+)\)/g;
    let at = 0, m;
    while ((m = parts.exec(text))) {
      parent.append(text.slice(at, m.index));
      if (m[1]) parent.append(el("strong", "", m[1]));
      else { const a = el("a", "", m[2]); a.href = m[3]; a.target = "_blank"; a.rel = "noopener"; parent.append(a); }
      at = m.index + m[0].length;
    }
    parent.append(text.slice(at));
  }
  function write(parent, text) {
    let list = null;
    for (const line of text.split("\n")) {
      if (!line) { list = null; continue; }
      if (line.startsWith("- ")) { if (!list) parent.append((list = el("ul"))); const li = el("li"); inline(li, line.slice(2)); list.append(li); }
      else { list = null; const p = el("p"); inline(p, line); parent.append(p); }
    }
  }

  function answer(meaning, said) {
    const old = log.querySelector(".next"); if (old) old.remove();
    let mine = null;
    if (said) { mine = el("div", "msg you", said); log.append(mine); }
    const r = brain.reply(meaning);
    if (r.project) lastProject = r.project; else if (meaning.kind !== "none") lastProject = null;
    show(r.text, r.next);
    if (mine) log.scrollTo({ top: mine.offsetTop - log.offsetTop - 16 });
  }
  function show(text, next) {
    const b = el("div", "msg bot new"); write(b, text); log.append(b);
    const row = el("div", "next"); row.setAttribute("role", "group"); row.setAttribute("aria-label", "Suggested questions");
    next.forEach((n) => {
      const s = brain.suggestion(n), button = el("button", "", s.label); button.type = "button";
      button.addEventListener("click", () => { answer(s.means, s.label); log.focus({ preventScroll: true }); });
      row.append(button);
    });
    log.append(row);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = box.value.trim();
    if (!text) { box.focus(); return; }
    box.value = "";
    answer(brain.understand(text, lastProject), text);
  });

  show("Hello! I'm Ezerioha. Ask me about 18 data projects, or a data word you'd like explained. Short questions work best, or pick one of these.", K.start);
})();
