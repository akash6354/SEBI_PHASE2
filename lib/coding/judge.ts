/** Judge for coding mode: runs a submission on tests in Piston (SPEC §8.7). */
import { normalizeOutput, run, type Lang } from "@/lib/runner/piston";

export type Verdict = "Accepted" | "Wrong Answer" | "Time Limit Exceeded" | "Runtime Error" | "Compile Error" | "Judge Error";
export type JudgeResult = {
  verdict: Verdict;
  passed: number;
  total: number;
  failedTest?: number; // 1-based
  detail?: string;
  sample?: { input: string; expected: string; got: string }; // only for sample tests
  maxMs: number;
};

export async function judge(params: { lang: Lang; code: string; tests: { input: string; output: string }[]; timeLimitMs: number; memoryLimitMb: number; revealInputs?: boolean }): Promise<JudgeResult> {
  const { lang, code, tests } = params;
  let passed = 0, maxMs = 0;
  for (const [i, t] of tests.entries()) {
    // Java start-up is slow in Piston, so its wall limit gets a fixed allowance on top.
    const r = await run({ lang, code, stdin: t.input, strict: false, runTimeoutMs: params.timeLimitMs + (lang === "java" ? 2500 : 0), memoryLimitBytes: params.memoryLimitMb * 1024 * 1024 });
    maxMs = Math.max(maxMs, r.wallMs);
    const fail = (verdict: Verdict, detail?: string): JudgeResult => ({
      verdict, passed, total: tests.length, failedTest: i + 1, detail, maxMs,
      ...(params.revealInputs ? { sample: { input: t.input, expected: t.output, got: normalizeOutput(r.stdout) } } : {}),
    });
    if (r.outcome === "internal_error") return fail("Judge Error", r.stderr.slice(0, 300));
    if (r.outcome === "compile_error") return { verdict: "Compile Error", passed: 0, total: tests.length, detail: (r.compileOutput || r.stderr).slice(0, 2000), maxMs };
    if (r.outcome === "infinite_loop") return fail("Time Limit Exceeded");
    if (r.outcome !== "ok") return fail("Runtime Error", r.stderr.slice(0, 1000));
    if (normalizeOutput(r.stdout) !== normalizeOutput(t.output)) return fail("Wrong Answer");
    passed++;
  }
  return { verdict: "Accepted", passed, total: tests.length, maxMs };
}
