const B = "http://localhost:3100";
const C = { cookie: "dryrun_user=e2e_" + Date.now() };
const j = (r: Response) => r.json();
const post = (p: string, b: unknown) => fetch(B + p, { method: "POST", headers: { ...C, "content-type": "application/json" }, body: JSON.stringify(b) }).then(j);
// open every lesson section and step every example
for (const s of ["objectives", "concept", "visual", "worked-examples", "language-differences", "traps", "complexity", "cheat-sheet", "check"]) await post("/api/lesson-progress", { nodeId: "ds.stack.basics", sectionId: s });
for (const e of ["we1", "we2", "we3"]) await post("/api/lesson-progress", { nodeId: "ds.stack.basics", exampleId: e });
const { id } = await post("/api/sessions", { mode: "gauntlet", nodeId: "ds.stack.basics" });
let n = 0, missed = 0, requeued = 0;
const t0 = Date.now();
const times: number[] = [];
for (;;) {
  const ts = Date.now();
  const r = await fetch(`${B}/api/sessions/${id}/next`, { headers: C }).then(j);
  times.push(Date.now() - ts);
  const q = r.question;
  if (!q) { console.log("session ended:", r.session.outcome?.message ?? "(no outcome)"); break; }
  if (q.reason) requeued++;
  // miss the first 3 questions on purpose, then answer correctly
  const wrong = n < 3 ? q.options.find((o: { id: string }) => o.id !== q.correctOption).id : null;
  const res = await post("/api/attempts", { clientId: crypto.randomUUID(), questionId: q.id, chosenOption: wrong ?? q.correctOption, skipped: false, notSure: false, confidence: "sure", timeMs: 5000, mode: "gauntlet", sessionId: id });
  if (wrong) missed++;
  n++;
  if (res.result.changes.length) console.log(`after ${n}:`, JSON.stringify(res.result.changes));
  if (res.result.changes.some((c: { to: string }) => c.to === "complete")) break;
  if (n > 120) break;
}
times.sort((a, b) => a - b);
console.log({ answered: n, missed, requeued, medianNextMs: times[Math.floor(times.length / 2)], p90NextMs: times[Math.floor(times.length * 0.9)], secs: (Date.now() - t0) / 1000 });
