/**
 * Verification pipeline for one question row (SPEC §9.3). The correct answer of a code question is
 * never trusted: it must be reproduced by execution. Theory questions need two agreeing blind passes.
 */
import { normalizeOutput, type Lang, type Outcome, type RunRequest, type RunResult } from "@/lib/runner/piston";
import type { QuestionRow } from "@/lib/content/questions";
import { expectedFor } from "@/lib/content/schemas";

export type Runner = (req: RunRequest) => Promise<RunResult>;

export type BlindPass = { solver: string; chosenText: string; at: string };
export type VerifyResult = { ok: boolean; log: string[]; outputs?: Record<string, string> };

const RUNS = 3;
const BLANK_DISPLAY = "________";

/** Runs the same program RUNS times; rejects nondeterminism, sanitizer reports and unexpected warnings. */
async function runChecked(
  runner: Runner,
  lang: Lang,
  code: string,
  log: string[],
  opts: { allowWarnings?: string[]; expectOutcome?: Outcome | "any"; label?: string; runTimeoutMs?: number } = {},
): Promise<RunResult | null> {
  const label = opts.label ?? lang;
  const results: RunResult[] = [];
  for (let i = 0; i < RUNS; i++) {
    const r = await runner({ lang, code, strict: true, runTimeoutMs: opts.runTimeoutMs ?? 3000 });
    if (r.outcome === "internal_error") { log.push(`${label}: runner error: ${r.stderr.slice(0, 200)}`); return null; }
    results.push(r);
  }
  const first = results[0];
  const sig = (r: RunResult) => `${r.outcome}\u0000${normalizeOutput(r.stdout)}`;
  if (results.some((r) => sig(r) !== sig(first))) {
    const outcomes = results.map((r) => r.outcome);
    log.push(outcomes.includes("infinite_loop") && outcomes.includes("ok")
      ? `${label}: REJECT flaky: some runs timed out (${outcomes.join(", ")}); re-run when the runner is less loaded`
      : `${label}: REJECT nondeterministic output across ${RUNS} runs`);
    return null;
  }
  if (first.outcome === "sanitizer") {
    log.push(`${label}: REJECT undefined behaviour / memory error reported by sanitizer: ${first.stderr.split("\n").find((l) => /runtime error|Sanitizer/.test(l))?.slice(0, 200)}`);
    return null;
  }
  const allowed = opts.allowWarnings ?? [];
  const badWarnings = first.warnings.filter((w) => !allowed.some((a) => w.includes(`[${a}]`)));
  if ((lang === "c" || lang === "cpp") && badWarnings.length && first.outcome !== "compile_error") {
    log.push(`${label}: REJECT compiler warnings (possible UB / unspecified behaviour): ${badWarnings.map((w) => w.replace(/^.*warning: /, "")).join(" | ").slice(0, 300)}`);
    return null;
  }
  if (opts.expectOutcome && opts.expectOutcome !== "any" && first.outcome !== opts.expectOutcome) {
    log.push(`${label}: expected outcome ${opts.expectOutcome}, got ${first.outcome}${first.outcome === "compile_error" ? `: ${first.compileOutput.slice(0, 200)}` : first.stderr ? `: ${first.stderr.slice(0, 200)}` : ""}`);
    return null;
  }
  return first;
}

function correctOf(row: QuestionRow) {
  return row.options.find((o) => o.isCorrect)!;
}

/** Python reports syntax errors at run time; treat them as compile errors for classification. */
function classify(lang: Lang, r: RunResult): Outcome {
  if (lang === "python" && r.outcome === "runtime_error" && /SyntaxError|IndentationError/.test(r.stderr)) return "compile_error";
  return r.outcome;
}

function checkOutputAgainstOptions(row: QuestionRow, actual: string, log: string[], label: string): boolean {
  const out = normalizeOutput(actual);
  const correct = correctOf(row);
  if (normalizeOutput(correct.text) !== out) {
    log.push(`${label}: REJECT stored answer ${JSON.stringify(correct.text)} != actual output ${JSON.stringify(out)}`);
    return false;
  }
  const clash = row.options.filter((o) => !o.isCorrect && normalizeOutput(o.text) === out);
  if (clash.length) {
    log.push(`${label}: REJECT a wrong option equals the actual output: ${JSON.stringify(clash[0].text)}`);
    return false;
  }
  log.push(`${label}: output matches the key ${JSON.stringify(out.length > 60 ? out.slice(0, 60) + "…" : out)}`);
  return true;
}

/** True when every non-blank line of `inner` appears in `outer`, in order, ignoring leading/trailing spaces. */
export function containsInOrder(outer: string, inner: string): boolean {
  const o = outer.split("\n").map((l) => l.trim()).filter(Boolean);
  const want = inner.split("\n").map((l) => l.trim()).filter(Boolean);
  let i = 0;
  for (const line of o) if (i < want.length && line === want[i]) i++;
  return i === want.length;
}

export function lineDiff(a: string, b: string): number[] {
  const x = a.replace(/\r\n/g, "\n").split("\n");
  const y = b.replace(/\r\n/g, "\n").split("\n");
  if (x.length !== y.length) return [-1];
  const out: number[] = [];
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) out.push(i + 1);
  return out;
}

export async function verifyQuestion(
  row: QuestionRow,
  runner: Runner,
  opts: { blindPasses?: BlindPass[]; advisory?: BlindPass[] } = {},
): Promise<VerifyResult> {
  const log: string[] = [];
  const q = row.input;
  const lang = row.language;
  const v = lang && q.variants ? q.variants[lang] : undefined;

  // Static checks for every question (SPEC §9.3 "for every question").
  if (!row.explanation.trim()) log.push("REJECT missing explanation");
  for (const o of row.options) if (!o.isCorrect && (!o.whyWrong || !o.misconceptionTag)) log.push(`REJECT option ${JSON.stringify(o.text)} lacks whyWrong/misconception`);
  if (!row.nodeIds.length || !row.subconceptTags.length) log.push("REJECT missing node or subconcept tags");
  if (row.code && lang && Object.keys(row.lineTags).length === 0) log.push("REJECT code without lineTags");
  if (log.length) return { ok: false, log };

  const allowWarnings = v?.allowWarnings ?? [];

  switch (q.verify.kind) {
    case "output": {
      if (!lang || !v) return { ok: false, log: ["REJECT output verification needs code"] };
      const r = await runChecked(runner, lang, v.code, log, { allowWarnings, expectOutcome: "ok" });
      if (!r) return { ok: false, log };
      return { ok: checkOutputAgainstOptions(row, r.stdout, log, lang), log, outputs: { [lang]: normalizeOutput(r.stdout) } };
    }

    case "verify_code": {
      if (!lang || !v?.verifyCode) return { ok: false, log: [`REJECT ${lang}: verify_code needs verifyCode`] };
      // The shown program must itself run cleanly...
      const shown = await runChecked(runner, lang, v.code, log, { allowWarnings, expectOutcome: "ok", label: `${lang} (shown)` });
      if (!shown) return { ok: false, log };
      // ...and the instrumented program prints the traced answer.
      const r = await runChecked(runner, lang, v.verifyCode, log, { allowWarnings, expectOutcome: "ok", label: `${lang} (verify)` });
      if (!r) return { ok: false, log };
      return { ok: checkOutputAgainstOptions(row, r.stdout, log, lang), log };
    }

    case "error_class": {
      if (!lang || !v) return { ok: false, log: ["REJECT error_class needs code"] };
      const correctIdx = q.options.findIndex((o) => o.correct);
      const expected = q.verify.outcomes[String(correctIdx)];
      if (!expected) return { ok: false, log: ["REJECT verify.outcomes lacks the correct option"] };
      const results: RunResult[] = [];
      for (let i = 0; i < RUNS; i++) results.push(await runner({ lang, code: v.code, strict: true, runTimeoutMs: 2000 }));
      if (results.some((r) => r.outcome === "internal_error")) return { ok: false, log: [`${lang}: runner error`] };
      const kinds = results.map((r) => classify(lang, r));
      if (new Set(kinds).size > 1) return { ok: false, log: [`${lang}: REJECT nondeterministic outcome ${kinds.join(",")}`] };
      if (kinds[0] === "sanitizer") return { ok: false, log: [`${lang}: REJECT undefined behaviour reported by sanitizer`] };
      if (kinds[0] !== expected) return { ok: false, log: [`${lang}: REJECT key says ${expected}, execution gives ${kinds[0]}`] };
      if (kinds[0] === "infinite_loop" && !q.tags.includes("about-infinite-loop"))
        return { ok: false, log: [`${lang}: REJECT timeout counts as infinite loop only when the question is about that (tag about-infinite-loop)`] };
      for (const [idx, oc] of Object.entries(q.verify.outcomes))
        if (Number(idx) !== correctIdx && oc === kinds[0]) return { ok: false, log: [`${lang}: REJECT wrong option ${idx} has the same outcome as the actual run`] };
      log.push(`${lang}: execution outcome ${kinds[0]} matches the key`);
      return { ok: true, log };
    }

    case "fill_line": {
      if (!lang || !v) return { ok: false, log: ["REJECT fill_line needs code"] };
      const ph = q.verify.placeholder;
      if (!v.code.includes(ph)) return { ok: false, log: [`${lang}: REJECT code lacks placeholder ${ph}`] };
      const exp = expectedFor(q.verify.expectedOutput, lang);
      if (exp === undefined) return { ok: false, log: [`${lang}: REJECT no expectedOutput for ${lang}`] };
      const expected = normalizeOutput(exp);
      for (const [i, o] of q.options.entries()) {
        const snippet = o.code?.[lang];
        if (snippet === undefined) return { ok: false, log: [`${lang}: REJECT option ${i} has no ${lang} code`] };
        // A function replacement inserts the snippet literally; a string replacement would treat $' $& $$ … in
        // the snippet as substitution patterns (an option such as p + '$' + t was corrupted that way, D-036).
        const program = v.code.replace(ph, () => snippet);
        if (o.correct) {
          const r = await runChecked(runner, lang, program, log, { allowWarnings, expectOutcome: "ok", label: `${lang} option ${i} (key)` });
          if (!r) return { ok: false, log };
          if (normalizeOutput(r.stdout) !== expected) return { ok: false, log: [...log, `${lang}: REJECT key option gives ${JSON.stringify(normalizeOutput(r.stdout))}, expected ${JSON.stringify(expected)}`] };
          log.push(`${lang}: key option produces the expected output`);
        } else {
          const r = await runner({ lang, code: program, strict: true, runTimeoutMs: 2000 });
          if (r.outcome === "internal_error") return { ok: false, log: [...log, `${lang}: runner error`] };
          if (r.outcome === "ok" && normalizeOutput(r.stdout) === expected)
            return { ok: false, log: [...log, `${lang}: REJECT wrong option ${i} ALSO produces the expected output`] };
          log.push(`${lang}: wrong option ${i} fails (${r.outcome === "ok" ? "different output" : r.outcome})`);
        }
      }
      return { ok: true, log };
    }

    case "syntax": {
      if (!lang) return { ok: false, log: ["REJECT syntax needs a language"] };
      for (const [i, o] of q.options.entries()) {
        const program = o.code?.[lang];
        if (!program) return { ok: false, log: [`${lang}: REJECT option ${i} has no ${lang} program`] };
        const r = await runner({ lang, code: program, strict: true, runTimeoutMs: 2000 });
        if (r.outcome === "internal_error") return { ok: false, log: [...log, `${lang}: runner error`] };
        const k = classify(lang, r);
        if (o.correct && k !== "ok") return { ok: false, log: [...log, `${lang}: REJECT key option does not compile/run: ${(r.compileOutput || r.stderr).slice(0, 200)}`] };
        if (o.correct && r.warnings.some((w) => !allowWarnings.some((a) => w.includes(`[${a}]`)))) return { ok: false, log: [...log, `${lang}: REJECT key option has warnings`] };
        if (!o.correct && k !== "compile_error") return { ok: false, log: [...log, `${lang}: REJECT wrong option ${i} does not produce a compile/syntax error (${k})`] };
        log.push(`${lang}: option ${i} ${o.correct ? "compiles and runs" : "fails to compile"} as keyed`);
      }
      return { ok: true, log };
    }

    case "bug": {
      if (!lang || !v) return { ok: false, log: ["REJECT bug needs code"] };
      const fixed = q.verify.fixed[lang];
      if (!fixed) return { ok: false, log: [`${lang}: REJECT no fixed code`] };
      const exp = expectedFor(q.verify.expectedOutput, lang);
      if (exp === undefined) return { ok: false, log: [`${lang}: REJECT no expectedOutput for ${lang}`] };
      const expected = normalizeOutput(exp);
      const buggy = await runner({ lang, code: v.code, strict: true, runTimeoutMs: 2000 });
      if (buggy.outcome === "internal_error") return { ok: false, log: [`${lang}: runner error`] };
      if (buggy.outcome === "sanitizer") return { ok: false, log: [`${lang}: REJECT buggy program has undefined behaviour; pick a bug with defined behaviour`] };
      if (buggy.outcome === "ok" && normalizeOutput(buggy.stdout) === expected) return { ok: false, log: [`${lang}: REJECT the 'buggy' program already prints the expected output`] };
      log.push(`${lang}: buggy program ${buggy.outcome === "ok" ? `prints ${JSON.stringify(normalizeOutput(buggy.stdout))}` : buggy.outcome}`);
      const r = await runChecked(runner, lang, fixed, log, { allowWarnings, expectOutcome: "ok", label: `${lang} (fixed)` });
      if (!r) return { ok: false, log };
      if (normalizeOutput(r.stdout) !== expected) return { ok: false, log: [...log, `${lang}: REJECT fixed program prints ${JSON.stringify(normalizeOutput(r.stdout))}`] };
      if (v.bugLine !== undefined) {
        const d = lineDiff(v.code, fixed);
        if (d.length !== 1 || d[0] !== v.bugLine) return { ok: false, log: [...log, `${lang}: REJECT fix changes lines ${d.join(",")} but bugLine is ${v.bugLine}`] };
      }
      log.push(`${lang}: fixed program prints the expected output`);
      return { ok: true, log };
    }

    case "equivalence": {
      if (!lang || !v) return { ok: false, log: ["REJECT equivalence needs code"] };
      const ref = await runChecked(runner, lang, v.code, log, { allowWarnings, expectOutcome: "ok", label: `${lang} (reference)` });
      if (!ref) return { ok: false, log };
      const refOut = normalizeOutput(ref.stdout);
      for (const [i, o] of q.options.entries()) {
        const program = o.code?.[lang];
        if (!program) return { ok: false, log: [`${lang}: REJECT option ${i} has no ${lang} program`] };
        const r = await runner({ lang, code: program, strict: true, runTimeoutMs: 2000 });
        const same = r.outcome === "ok" && normalizeOutput(r.stdout) === refOut;
        if (o.correct !== same) return { ok: false, log: [...log, `${lang}: REJECT option ${i} ${same ? "is" : "is not"} equivalent but keyed ${o.correct ? "correct" : "wrong"}`] };
      }
      log.push(`${lang}: exactly the keyed snippet is equivalent`);
      return { ok: true, log };
    }

    case "compute": {
      if (!lang || !v?.verifyCode) return { ok: false, log: [`REJECT ${lang}: compute needs verifyCode (the function run on fixed inputs)`] };
      // The shown code is only the function; the harness must contain it verbatim so we test what is shown.
      if (!containsInOrder(v.verifyCode, v.code)) return { ok: false, log: [`${lang}: REJECT the harness does not contain the shown function verbatim`] };
      const actual = await runChecked(runner, lang, v.verifyCode, log, { allowWarnings, expectOutcome: "ok", label: `${lang} (harness)` });
      if (!actual) return { ok: false, log };
      const want = normalizeOutput(actual.stdout);
      for (const [i, o] of q.options.entries()) {
        // A description's reference program may be written once in Python and reused for every variant.
        const refLang: Lang = o.code?.[lang] ? lang : "python";
        const program = o.code?.[refLang];
        if (!program) return { ok: false, log: [...log, `REJECT option ${i} has no reference program`] };
        const r = await runChecked(runner, refLang, program, log, { expectOutcome: "ok", label: `option ${i} reference` });
        if (!r) return { ok: false, log };
        const same = normalizeOutput(r.stdout) === want;
        if (o.correct !== same) return { ok: false, log: [...log, `${lang}: REJECT option ${i} ${same ? "matches" : "does not match"} the function's behaviour but is keyed ${o.correct ? "correct" : "wrong"}`] };
      }
      log.push(`${lang}: only the keyed description matches the function on the test inputs`);
      return { ok: true, log };
    }

    case "reference": {
      // Language-neutral: the reference program decides the key; no AI involved.
      const r = await runChecked(runner, "python", q.verify.code, log, { expectOutcome: "ok", label: "reference" });
      if (!r) return { ok: false, log };
      return { ok: checkOutputAgainstOptions(row, r.stdout, log, "reference"), log };
    }

    case "theory": {
      // D-018: correctness of theory questions is owned by a reviewed pass ("claude-review…"), or by two
      // independent accepted solvers. Advisory solvers (opts.advisory) never verify; a disagreement is reported.
      const passes = opts.blindPasses ?? [];
      const key = normalizeOutput(correctOf(row).text);
      const advisoryNotes = (opts.advisory ?? []).filter((p) => normalizeOutput(p.chosenText) !== key).map((p) => `ADVISORY ${p.solver} chose ${JSON.stringify(p.chosenText)} — re-check`);
      const review = passes.find((p) => p.solver.startsWith("claude-review"));
      if (review) {
        if (normalizeOutput(review.chosenText) !== key) return { ok: false, log: [`REJECT reviewed answer ${JSON.stringify(review.chosenText)} differs from the key`, ...advisoryNotes] };
        return { ok: true, log: [`reviewed (${review.solver})`, ...advisoryNotes] };
      }
      const independent = new Map<string, BlindPass>();
      for (const p of passes) independent.set(p.solver, p);
      if (independent.size < 2) return { ok: false, log: [`REJECT theory question needs a review pass or 2 accepted blind passes (has ${independent.size}); queued for review`, ...advisoryNotes] };
      const agree = [...independent.values()].filter((p) => normalizeOutput(p.chosenText) === key);
      if (agree.length < 2) return { ok: false, log: [`REJECT blind passes disagree with the key: ${[...independent.values()].map((p) => `${p.solver}→${JSON.stringify(p.chosenText)}`).join("; ")}`] };
      return { ok: true, log: [`two blind passes (${[...independent.keys()].join(", ")}) agree with the key`, ...advisoryNotes] };
    }
  }
}

/** How the code is displayed for fill-the-line questions. */
export function displayCode(row: QuestionRow): string | null {
  if (!row.code) return null;
  if (row.input.verify.kind === "fill_line") return row.code.replace(row.input.verify.placeholder, BLANK_DISPLAY);
  return row.code;
}
