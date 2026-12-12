import postgres from "postgres";
const sql = postgres("postgres://dryrun:dryrun@localhost:5435/dryrun");
const [u] = await sql`select id, username from users order by id desc limit 1`;
const B = "http://localhost:3100";
const C = { cookie: "dryrun_user=" + u.username };
const j = (r: Response) => r.json();
const post = (p: string, b: unknown) => fetch(B + p, { method: "POST", headers: { ...C, "content-type": "application/json" }, body: JSON.stringify(b) }).then(j);
async function answer(sessionId: string, mode: string, correct: (i: number) => boolean, max = 40) {
  let i = 0; const changes: unknown[] = [];
  for (; i < max; i++) {
    const r = await fetch(`${B}/api/sessions/${sessionId}/next`, { headers: C }).then(j);
    const q = r.question; if (!q) return { i, changes, outcome: r.session.outcome };
    const pick = correct(i) ? q.correctOption : q.options.find((o: { id: string }) => o.id !== q.correctOption).id;
    const res = await post("/api/attempts", { clientId: crypto.randomUUID(), questionId: q.id, chosenOption: pick, skipped: false, notSure: false, confidence: null, timeMs: 3000, mode, sessionId });
    changes.push(...res.result.changes);
    if (res.session?.finished) return { i: i + 1, changes, outcome: res.session.outcome };
  }
  return { i, changes };
}
// 1) strict weak mode: one wrong answer on a complete topic → weak
await sql`update users set settings = settings || '{"strictWeakMode": true}'::jsonb where id = ${u.id}`;
const g = await post("/api/sessions", { mode: "custom", filters: { nodeIds: ["ds.stack.basics"] }, target: 1 });
const r1 = await answer(g.id, "custom", () => false, 1);
console.log("strict wrong answer →", JSON.stringify(r1.changes));
const [p1] = await sql`select state, weak_reasons, weak_focus from topic_progress where user_id=${u.id} and node_id='ds.stack.basics'`;
console.log("progress:", p1.state, JSON.stringify(p1.weak_reasons), JSON.stringify(p1.weak_focus));
await sql`update users set settings = settings - 'strictWeakMode' where id = ${u.id}`;
// 2) mini-gauntlet: 13/15 correct → complete again
const m = await post("/api/sessions", { mode: "mini_gauntlet", nodeId: "ds.stack.basics" });
const r2 = await answer(m.id, "mini_gauntlet", (i) => i !== 2 && i !== 7);
console.log("mini-gauntlet:", r2.i, "answers →", JSON.stringify(r2.outcome?.message), JSON.stringify(r2.changes));
const [p2] = await sql`select state, due_at from topic_progress where user_id=${u.id} and node_id='ds.stack.basics'`;
console.log("after mini-gauntlet:", p2.state, "review due", p2.due_at);
// 3) failed spaced review → weak again
await sql`update topic_progress set due_at = now() - interval '1 hour' where user_id=${u.id} and node_id='ds.stack.basics'`;
const rv = await post("/api/sessions", { mode: "review", nodeId: "ds.stack.basics" });
const r3 = await answer(rv.id, "review", (i) => i % 2 === 0);
console.log("review:", r3.i, "answers →", JSON.stringify(r3.outcome?.message));
const [p3] = await sql`select state, weak_reasons from topic_progress where user_id=${u.id} and node_id='ds.stack.basics'`;
console.log("after failed review:", p3.state, JSON.stringify(p3.weak_reasons));
const sus = await sql`select node_id from topic_progress where user_id=${u.id} and suspect`;
console.log("suspect prerequisites:", sus.map((s) => s.node_id));
await sql.end();
