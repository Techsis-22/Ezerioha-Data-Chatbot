// Finds the best prepared answer for a question. No AI service, no internet, nothing stored.
(function (root) {
  const STOP = new Set("a an the is are was were be been am do does did has have had can could will would shall should may i you he she they we it its his her their your my me us of to in on at for with from by as and or if this that these those there here please tell show give want know about any some s t m re ve ll explain define meaning mean means just really so much very also get got let what which who how before when where why whats".split(" "));
  // different words, same meaning
  const SAME = {
    software: "tool", programs: "tool", technologies: "tool", stack: "tool", chatbot: "bot", robot: "bot", human: "real", chatgpt: "ai", gpt: "ai",
    accurate: "check", verify: "check", trust: "check", checked: "check", figures: "number", stored: "store", save: "store", saved: "store", recorded: "store", privacy: "private",
    analysis: "analyst", analytics: "analyst", analysts: "analyst", topics: "project", interesting: "surprise", surprising: "surprise", built: "made", created: "made",
  };
  const FACETS = {
    tools: /\b(tools?|software|technolog\w*|tech|built with|made with|stack|methods?|technical)\b/,
    advice: /\b(recommend(ed|ations?)?|advice|advise|suggest(ed)?|should (they|we|the \w+) do|next steps?|actions?)\b/,
    data: /\b(data ?sets?|sources?|data come|data from|limits?|limitations?|real data|size of the data|is the data|caveats?|which data|what data)\b/,
    found: /\b(findings?|found|find|results?|insights?|discover\w*|learn|conclusions?|outcomes?|impact|numbers)\b/,
  };
  const plain = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]s\b/g, "").replace(/['’]/g, "").replace(/power ?bi|powerbi/g, "powerbi").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  const stem = (w) => { if (SAME[w]) return SAME[w]; const r = w.length > 5 ? w.replace(/(ations?|ings?|ed|es|s|ly)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w; return SAME[r] || r; };

  function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let two = [], one = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const now = [i];
      for (let j = 1; j <= b.length; j++) {
        now[j] = Math.min(one[j] + 1, now[j - 1] + 1, one[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], two[j - 2] + 1);
      }
      two = one; one = now;
    }
    return one[b.length];
  }

  function makeBrain(K) {
    const byId = Object.fromEntries([...K.projects, ...K.answers].map((x) => [x.id, x]));
    const raw = new Set(Object.keys(SAME));
    const seen = {};
    const lines = [];
    for (const a of K.answers) for (const q of a.ask) {
      plain(q).split(" ").forEach((w) => raw.add(w));
      const t = new Set(plain(q).split(" ").filter((w) => w && !STOP.has(w)).map(stem));
      lines.push({ id: a.id, plain: plain(q), t });
      t.forEach((w) => (seen[w] = seen[w] || new Set()).add(a.id));
    }
    for (const p of K.projects) p.words.concat(p.name).forEach((w) => plain(w).split(" ").forEach((x) => raw.add(x)));
    "tools dataset source findings recommendations limits link results project projects".split(" ").forEach((w) => raw.add(w));
    // Everyday words that must never be "corrected" into something else.
    "recommend recommends recommended verified verify figures best think thing things world while great right other after every again still never maybe house place money today night water music movie movies price story point first third games times should could would really little number numbers bitcoin friend friends favourite favorite".split(" ").forEach((w) => raw.add(w));
    const vocab = [...raw].filter((w) => w.length > 3);
    const weight = (w) => (seen[w] ? Math.log(1 + K.answers.length / seen[w].size) : Math.log(1 + K.answers.length));

    const keys = K.answers.filter((a) => a.key).map((a) => [a.id, new RegExp("\\b(" + a.key + ")\\b")]);
    const fix = (w) => {
      if (w.length < 5 || raw.has(w) || STOP.has(w) || raw.has(w.replace(/s$/, ""))) return w;
      const max = w.length > 7 ? 2 : 1;
      let best = w, d = max + 1;
      for (const v of vocab) if (v[0] === w[0] || w.length > 5) { const n = editDistance(w, v, max); if (n < d) { d = n; best = v; } }
      return best;
    };

    const findProject = (q) => {
      let hit = null, size = 0;
      for (const p of K.projects) for (const w of [p.name, ...p.words]) {
        const k = plain(w);
        const n = k.length + (plain(p.name) === k ? 20 : 0);
        if (n > size && new RegExp("\\b" + k + "s?\\b").test(q)) { hit = p; size = n; }
      }
      return hit;
    };
    const findFacet = (q) => Object.keys(FACETS).find((f) => FACETS[f].test(q)) || null;

    function score(q) {
      const t = new Set(q.split(" ").filter((w) => w && !STOP.has(w)).map(stem));
      let top = { id: null, score: 0 }, total = 0;
      t.forEach((w) => (total += weight(w) ** 2));
      for (const l of lines) {
        if (l.plain === q) return { id: l.id, score: 1 };
        let both = 0, own = 0;
        l.t.forEach((w) => { own += weight(w) ** 2; if (t.has(w)) both += weight(w) ** 2; });
        const s = own && total ? both / Math.sqrt(own * total) : 0;
        if (s > top.score) top = { id: l.id, score: s };
      }
      // Clear words such as "salary" or "resume" point straight to one answer.
      let key = null, size = 0;
      for (const [id, re] of keys) { const m = q.match(re); if (m && m[0].length > size) { key = id; size = m[0].length; } }
      if (key && top.score < 0.75) return { id: key, score: 0.75 };
      // A question with unknown words that never mentions data or projects is probably about something else.
      const strange = [...t].some((w) => !seen[w]), aboutUs = /\b(projects?|data|you|chatbot)\b/.test(q);
      if (!key && strange && !aboutUs) top.score *= 0.6;
      return top;
    }

    // Returns { kind, id, facet } so it is easy to test.
    function understand(text, lastProject) {
      const q = plain(text).split(" ").map(fix).join(" ");
      if (!q) return { kind: "none" };
      const project = findProject(q), facet = findFacet(q), top = score(q);
      const tool = [["Power BI", /\bpowerbi\b/], ["SQL", /\bsql\b/], ["Excel", /\bexcel\b/], ["Python", /\bpython\b/]].find((x) => x[1].test(q));
      if (tool && !project && /\b(projects?|examples?|samples?|dashboards?|portfolio)\b/.test(q)) return { kind: "list", id: tool[0] };
      if (project && !(top.score > 0.8)) return { kind: "project", id: project.id, facet };
      if (tool && top.score <= 0.8) return { kind: "answer", id: tool[0].toLowerCase().replace(" ", "") };
      const short = q.split(" ").length <= 9;
      const pointsBack = /\b(it|that|this|more|they|there)\b|^(and|what about)\b/.test(q);
      if (lastProject && short && !project) {
        if (facet && (pointsBack || top.score < 0.72)) return { kind: "project", id: lastProject, facet };
        if (/^(tell me more|more|go on|continue|more details?|explain more|tell me more about (it|that|this)|and)$/.test(q)) return { kind: "project", id: lastProject, facet: "found" };
      }
      if (top.score >= 0.5) return { kind: "answer", id: top.id };
      return { kind: "none", near: top.score >= 0.25 ? top.id : null };
    }

    const bullets = (list) => list.map((x) => "- " + x).join("\n");

    function reply(m) {
      if (m.kind === "answer") { const a = byId[m.id]; return { text: a.say, next: a.next }; }
      if (m.kind === "list") return { text: "Projects that use " + m.id + ":\n" + bullets(K.projects.filter((p) => p.tools.includes(m.id)).map((p) => p.name)), next: K.projects.filter((p) => p.tools.includes(m.id)).slice(0, 3).map((p) => p.id) };
      if (m.kind === "project") {
        const p = byId[m.id], f = m.facet;
        const next = ["found", "advice", "tools", "data"].filter((x) => x !== f && (x !== "advice" || p.advice) && !(x === "found" && !f)).slice(0, 3).map((x) => p.id + ":" + x);
        const head = "**" + p.name + "**\n";
        let body;
        if (f === "tools") body = "Tools: " + p.tools.join(", ") + ". Also: " + p.extra + ".";
        else if (f === "found") body = "Main findings:\n" + bullets(p.found);
        else if (f === "advice") body = p.advice ? "The advice:\n" + bullets(p.advice) : "My notes don't include recommendations for this one. The main findings are:\n" + bullets(p.found);
        else if (f === "data") body = p.data;
        else body = p.about + "\n" + bullets(p.found.slice(0, 2));
        return { text: head + body, next, project: p.id };
      }
      return { text: "I don't have an answer for that, so I won't guess. You can try one of these.", next: [...new Set([m.near, ...K.start].filter(Boolean))].slice(0, 4), miss: true };
    }

    // The words shown on a suggestion button, and what pressing it means.
    const FACET_LABEL = { found: "What did it find?", advice: "What was recommended?", tools: "Which tools were used?", data: "Where is the data from?" };
    function suggestion(key) {
      if (key.startsWith("list:")) return { label: "Show " + key.slice(5) + " projects", means: { kind: "list", id: key.slice(5) } };
      const [id, f] = key.split(":"), x = byId[id];
      if (x.ask) return { label: x.ask[0], means: { kind: "answer", id } };
      return { label: f ? FACET_LABEL[f] : x.name, means: { kind: "project", id, facet: f || null } };
    }
    return { understand, reply, suggestion };
  }
  if (typeof module !== "undefined") module.exports = makeBrain; else root.makeBrain = makeBrain;
})(typeof window !== "undefined" ? window : globalThis);
