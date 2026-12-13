/**
 * npm run content:review -- --list [--node ds.stack]      list theory questions awaiting review
 * npm run content:review -- --confirm id1,id2,...          record a reviewed pass for each (D-018)
 *
 * Theory questions are accepted after a careful review of the question, its key and every distractor
 * (solver "claude-review"). Advisory AI passes (content/verification/solver-policy.json) are shown next to
 * each question as a second opinion; they never verify anything on their own.
 */
import { loadAuthoredQuestions } from "@/lib/content/questions";
import { readBlindPasses, writeBlindPasses, readLedger, isVerified } from "@/lib/verify/ledger";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

const { rows } = loadAuthoredQuestions();
const theory = rows.filter((r) => r.input.verify.kind === "theory");
const passes = readBlindPasses();
const ledger = readLedger();
const key = (r: (typeof theory)[number]) => `${r.id}@${r.contentHash}`;

if (args.includes("--list")) {
  const node = opt("node") ?? "";
  const todo = theory.filter((r) => r.nodeIds.some((n) => n.startsWith(node)) && !isVerified(ledger, r.id, r.contentHash));
  for (const r of todo) {
    const adv = (passes[key(r)] ?? []).filter((p) => !p.solver.startsWith("claude-review")).map((p) => `${p.solver.split("/").slice(-2).join("/")}: ${p.chosenText}`);
    console.log(`\n[${r.id}] (${r.difficulty}) ${r.stem}`);
    if (r.code) console.log(r.code);
    const brief = args.includes("--brief");
    r.options.forEach((o, i) => console.log(`  ${o.isCorrect ? "✓" : " "} ${i + 1}. ${o.text}${o.isCorrect || brief ? "" : `   — ${o.whyWrong}`}`));
    if (!brief) console.log(`  explanation: ${r.explanation}`);
    const disagree = adv.filter((a) => !a.endsWith(`: ${r.options.find((o) => o.isCorrect)!.text}`));
    if (disagree.length) console.log(`  ADVISORY DISAGREES: ${disagree.join(" | ")}`);
  }
  console.log(`\n${todo.length} theory question(s) awaiting review.`);
} else if (opt("confirm")) {
  const ids = new Set(opt("confirm")!.split(",").map((s) => s.trim()).filter(Boolean));
  let n = 0;
  for (const r of theory.filter((x) => ids.has(x.id))) {
    const keyText = r.options.find((o) => o.isCorrect)!.text;
    const list = (passes[key(r)] ?? []).filter((p) => !p.solver.startsWith("claude-review"));
    passes[key(r)] = [...list, { solver: "claude-review", chosenText: keyText, at: new Date().toISOString() }];
    n++;
    ids.delete(r.id);
  }
  writeBlindPasses(passes);
  console.log(`Recorded ${n} reviewed pass(es).${ids.size ? ` Unknown ids: ${[...ids].join(", ")}` : ""} Run npm run content:verify next.`);
} else {
  console.log("Use --list [--node prefix] or --confirm id1,id2,...");
}
