/**
 * npm run content:blind [-- --export file.json | --import file.json --solver name]
 * Theory questions are verified by TWO independent blind passes (SPEC §9.3): each solver sees the question
 * with options in its own order and never sees the key. Passes are stored in
 * content/verification/blind-passes.json; content:verify then accepts a question only if both agree with the key.
 *  - With an AI key (GROQ_API_KEY or ANTHROPIC_API_KEY): two passes per question with different prompts,
 *    option orders and (when available) different model families: AI_MODEL for pass a, AI_MODEL_2 for pass b.
 *  - Without: --export writes an unkeyed solving sheet; --import merges a solver's answers back.
 */
import fs from "node:fs";
import { z } from "zod";
import { loadAuthoredQuestions, seededShuffle } from "@/lib/content/questions";
import { readBlindPasses, writeBlindPasses, readNotAcceptedSolvers } from "@/lib/verify/ledger";
import { aiAvailable, aiJson, AI_MODEL, AI_MODEL_2 } from "@/lib/ai";

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };

const Answer = z.object({ reasoning: z.string(), choice: z.number().int().min(1).max(5) });

const PROMPTS = {
  a: "You are an expert computer science examiner. Solve the multiple-choice question yourself, carefully and independently. Reply with brief reasoning and the number of the single correct option.",
  b: "You are a meticulous reviewer checking a question bank for a programming exam. Work out the answer from first principles before looking at the options, then pick the one option that matches. Reply with brief reasoning and the option number.",
};

async function main() {
  const { rows } = loadAuthoredQuestions();
  const theory = rows.filter((r) => r.input.verify.kind === "theory");
  const passes = readBlindPasses();
  const key = (r: (typeof theory)[number]) => `${r.id}@${r.contentHash}`;
  const need = theory.filter((r) => (passes[key(r)] ?? []).length < 2);

  const exportFile = opt("export");
  if (exportFile) {
    const sheet = need.map((r) => ({ key: key(r), stem: r.stem, code: r.code, options: seededShuffle(r.options.map((o) => o.text), `${r.id}:sheet`) }));
    fs.writeFileSync(exportFile, JSON.stringify(sheet, null, 2));
    console.log(`Wrote ${sheet.length} unkeyed questions to ${exportFile}. Answer each with {"key", "answer": <option text>} and import with --import <file> --solver <name>.`);
    return;
  }
  const importFile = opt("import");
  if (importFile) {
    const solver = opt("solver");
    if (!solver) throw new Error("--solver <name> is required with --import");
    const answers = JSON.parse(fs.readFileSync(importFile, "utf8")) as { key: string; answer: string }[];
    let n = 0;
    for (const a of answers) {
      const list = (passes[a.key] ?? []).filter((p) => p.solver !== solver);
      passes[a.key] = [...list, { solver, chosenText: a.answer, at: new Date().toISOString() }];
      n++;
    }
    writeBlindPasses(passes);
    console.log(`Imported ${n} answers from solver ${solver}. Run npm run content:verify next.`);
    return;
  }

  const weak = readNotAcceptedSolvers();
  if (aiAvailable() && [AI_MODEL, AI_MODEL_2].some((m) => weak.some((w) => m.startsWith(w)))) {
    console.log(`${need.length} theory questions need blind passes. The configured models (${AI_MODEL}, ${AI_MODEL_2}) are not accepted as solvers (content/verification/solver-policy.json, D-018). Use --export <file>, have two strong independent solvers answer it, then --import each with --solver <name>.`);
    return;
  }
  if (!aiAvailable()) {
    console.log(`${need.length} theory questions need blind passes. No API key is set: use --export <file>, have two independent solvers answer it, then --import each.`);
    return;
  }
  let done = 0;
  for (const r of need) {
    const have = passes[key(r)] ?? [];
    for (const [id, system] of Object.entries(PROMPTS)) {
      const model = id === "a" ? AI_MODEL : AI_MODEL_2;
      const solver = `${model}/${id}`;
      if (have.some((p) => p.solver === solver)) continue;
      const opts = seededShuffle(r.options.map((o) => o.text), `${r.id}:${id}`);
      const user = `${r.stem}\n${r.code ? `\n\`\`\`\n${r.code}\n\`\`\`\n` : ""}\nOptions:\n${opts.map((t, i) => `${i + 1}. ${t}`).join("\n")}`;
      const res = await aiJson({ schema: Answer, system, user, effort: "high", model });
      const chosen = opts[res.choice - 1] ?? "";
      have.push({ solver, chosenText: chosen, at: new Date().toISOString() });
    }
    passes[key(r)] = have;
    done++;
    if (done % 10 === 0) writeBlindPasses(passes);
  }
  writeBlindPasses(passes);
  console.log(`Blind passes recorded for ${done} questions. Run npm run content:verify to accept the ones where both passes agree with the key.`);
}
main().catch((e) => { console.error(e); process.exit(1); });
