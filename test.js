// Run with: node test.js
const K = require("./knowledge.js"), brain = require("./brain.js")(K);
// Questions written in different words from the ones in knowledge.js. "x" means it should say it has no answer.
const first = {"dashboard": ["whats a dashboard exactly"],
  "powerbi": ["tell me about power bi"],
  "sql": ["what does sql mean", "why do people use sql"],
  "dax": ["what does dax do"],
  "join": ["how do joins work"],
  "pivot": ["whats a pivot table for"],
  "cleaning": ["why clean data"],
  "kpi": ["meaning of kpi"],
  "margin": ["how do you work out margin"],
  "abtest": ["whats an a/b test", "what does a control group do"],
  "correlation": ["is correlation the same as causation"],
  "average": ["when should i use the median"],
  "ml": ["what does machine learning mean"],
  "analyst": ["what do data analysts do all day"],
  "learn": ["i want to learn data analysis"],
  "warehouse": ["what is a star schema"],
  "python": ["why use python"],
  "excel": ["is excel still useful"],
  "projects": ["how many projects are there", "what can i ask you"],
  "surprise": ["what surprised you most", "tell me an interesting fact"],
  "check": ["are the numbers accurate"],
  "bot": ["are you human", "whats your name"],
  "privacy": ["do you save what i type"],
  "maker": ["did ai build these projects", "who created you", "who is your owner", "give me the phone number", "can i see the cv", "whats the email address of the analyst", "who made these projects"],
  "audit": ["the report with the wrong profit"],
  "netflix": ["the netflix one"],
  "fraud:found": ["what did the fraud project find"],
  "marketing:advice": ["what was recommended in the email campaign"],
  "hr:tools": ["what tools were used for the HR project"],
  "forecast": ["bakery forcasting"],
  "supply": ["suply chain project"],
  "covid:data": ["where did the covid data come from"],
  "c360:advice": ["what should the bank do"],
  "list:SQL": ["show me sql projects"],
  "list:Excel": ["any excel examples"],
  "ai": ["the responsible ai dashboard"],
  "x": ["was ai used on these projects", "what is the weather today", "write me a poem", "who is the president of nigeria", "how do i cook jollof rice", "what is 5 times 7", "tell me a joke", "how much is bitcoin", "what time is it", "who won the world cup", "is the earth flat", "where do you live"]};
const key = (m) => (m.kind === "none" ? "x" : m.kind === "list" ? "list:" + m.id : m.kind === "project" && m.facet ? m.id + ":" + m.facet : m.id);
function run(name, set) {
  let ok = 0, all = 0;
  for (const want in set) for (const q of set[want]) { all++; const got = key(brain.understand(q, null)); if (got === want) ok++; else console.log("  missed:", q, "| wanted", want, "| got", got); }
  console.log(name + ": " + ok + " of " + all); return all - ok;
}
let bad = run("Questions in new words", first);
try { bad += run("Fresh set (31 of 41 when first seen)", require("./test-final.json")); } catch (e) { if (e.code !== "MODULE_NOT_FOUND") throw e; }
// Every button leads somewhere, every answer has text, and follow-up questions keep the project.
const keys = new Set(K.start); let replies = 0;
for (const x of [...K.answers.map((a) => ({ kind: "answer", id: a.id })), ...K.projects.flatMap((p) => [null, "found", "advice", "tools", "data"].map((facet) => ({ kind: "project", id: p.id, facet }))), { kind: "none" }]) {
  const r = brain.reply(x); replies++; if (!r.text || !r.next.length || /undefined|null|\u2014/.test(r.text)) { bad++; console.log("  bad reply", x); } r.next.forEach((n) => keys.add(n));
}
for (const n of keys) { const s = brain.suggestion(n); if (!s.label || !brain.reply(s.means).text) { bad++; console.log("  bad button", n); } }
for (const [q, last, want] of [["what tools did it use", "fraud", "fraud:tools"], ["tell me more", "hr", "hr:found"], ["where is the data from", "ipl", "ipl:data"], ["and the results?", "supply", "supply:found"], ["what is a dashboard?", "hr", "dashboard"], ["who made you?", "hr", "maker"]])
  { const got = key(brain.understand(q, last)); if (got !== want) { bad++; console.log("  follow-up:", q, "| wanted", want, "| got", got); } }
for (const a of K.answers) for (const q of a.ask) { const m = brain.understand(q, null); if (m.id !== a.id) { bad++; console.log("  own question:", q, "| wanted", a.id, "| got", key(m)); } }
console.log(replies + " replies and " + keys.size + " buttons checked"); console.log(bad ? bad + " PROBLEMS" : "ALL PASS"); process.exitCode = bad ? 1 : 0;
