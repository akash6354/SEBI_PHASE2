import { describe, expect, it } from "vitest";
import { verifyQuestion, lineDiff, type Runner } from "@/lib/verify/verify-question";
import { expandQuestion } from "@/lib/content/questions";
import { QuestionInput } from "@/lib/content/schemas";
import type { RunResult } from "@/lib/runner/piston";

const ok = (stdout: string, extra: Partial<RunResult> = {}): RunResult => ({ outcome: "ok", stdout, stderr: "", compileOutput: "", exitCode: 0, signal: null, warnings: [], wallMs: 1, ...extra });

/** Fake runner: looks up the program text in a table. */
function fake(table: Record<string, RunResult | RunResult[]>): Runner {
  const calls = new Map<string, number>();
  return async (req) => {
    const r = table[req.code];
    if (!r) throw new Error(`unexpected program: ${req.code}`);
    if (Array.isArray(r)) {
      const n = calls.get(req.code) ?? 0;
      calls.set(req.code, n + 1);
      return r[Math.min(n, r.length - 1)];
    }
    return r;
  };
}

function row(input: unknown, lang: string | null = "python") {
  const q = QuestionInput.parse(input);
  return expandQuestion(q, "ds.stack.basics", "test.json").find((r) => r.language === lang)!;
}

const outputQ = (correct: string, wrong = ["3 2 1", "1 3 2", "2 1"]) => ({
  id: "stk-test-1",
  subconcepts: ["stack-lifo"],
  type: "output",
  difficulty: "easy",
  stem: "What does this print?",
  variants: { python: { code: "PROGRAM", lineTags: { "1": "stack-lifo" } } },
  options: [
    { text: correct, correct: true },
    ...wrong.map((w) => ({ text: w, misconception: "stack-fifo-confusion", whyWrong: "because" })),
  ],
  explanation: "The stack pops in reverse order.",
  verify: { kind: "output" },
});

describe("verification pipeline", () => {
  it("accepts a key that matches the executed output", async () => {
    const r = await verifyQuestion(row(outputQ("3 2")), fake({ PROGRAM: ok("3 2\n") }));
    expect(r.ok).toBe(true);
  });

  it("REJECTS a deliberately wrong answer key (M2 acceptance)", async () => {
    const r = await verifyQuestion(row(outputQ("1 2")), fake({ PROGRAM: ok("3 2\n") }));
    expect(r.ok).toBe(false);
    expect(r.log.join("\n")).toMatch(/stored answer "1 2" != actual output "3 2"/);
  });

  it("the schema rejects options that only differ by surrounding whitespace", () => {
    expect(() => row(outputQ("3 2", ["3 2 ", "1", "2"]))).toThrow(/distinct/);
  });

  it("rejects nondeterministic output across 3 runs", async () => {
    const r = await verifyQuestion(row(outputQ("3 2")), fake({ PROGRAM: [ok("3 2"), ok("3 2"), ok("2 3")] }));
    expect(r.ok).toBe(false);
    expect(r.log.join()).toMatch(/nondeterministic/);
  });

  it("rejects C/C++ code with undefined behaviour reported by the sanitizer", async () => {
    const input = { ...outputQ("3"), variants: { c: { code: "UB", lineTags: { "1": "stack-lifo" } } } };
    const r = await verifyQuestion(row(input, "c"), fake({ UB: ok("3", { outcome: "sanitizer", stderr: "main.c:3:5: runtime error: signed integer overflow" }) }));
    expect(r.ok).toBe(false);
    expect(r.log.join()).toMatch(/undefined behaviour/);
  });

  it("rejects C/C++ code with compiler warnings unless allowed", async () => {
    const warn = ok("3", { warnings: ["main.c:4:9: warning: operation on 'i' may be undefined [-Wsequence-point]"] });
    const input = { ...outputQ("3"), variants: { c: { code: "W", lineTags: { "1": "stack-lifo" } } } };
    expect((await verifyQuestion(row(input, "c"), fake({ W: warn }))).ok).toBe(false);
    const allowed = { ...outputQ("3"), variants: { c: { code: "W", lineTags: { "1": "stack-lifo" }, allowWarnings: ["-Wsequence-point"] } } };
    expect((await verifyQuestion(row(allowed, "c"), fake({ W: warn }))).ok).toBe(true);
  });

  it("rejects code without lineTags", async () => {
    const input = { ...outputQ("3 2"), variants: { python: { code: "PROGRAM" } } };
    expect((await verifyQuestion(row(input), fake({ PROGRAM: ok("3 2") }))).ok).toBe(false);
  });

  it("error classification is correct only when execution agrees", async () => {
    const q = {
      id: "err-1", subconcepts: ["stack-underflow-check"], type: "error_class", difficulty: "medium", stem: "What happens?",
      variants: { java: { code: "J", lineTags: { "1": "stack-underflow-check" } } },
      options: [
        { text: "Runtime error", correct: true },
        { text: "Compile error", misconception: "compile-vs-runtime-confusion", whyWrong: "w" },
        { text: "Prints 0", misconception: "stack-underflow-check", whyWrong: "w" },
        { text: "Infinite loop", misconception: "off-by-one-bound", whyWrong: "w" },
      ],
      explanation: "Popping an empty stack throws.",
      verify: { kind: "error_class", outcomes: { "0": "runtime_error", "1": "compile_error", "2": "ok", "3": "infinite_loop" } },
    };
    const rt = { ...ok(""), outcome: "runtime_error" as const, exitCode: 1 };
    expect((await verifyQuestion(row(q, "java"), fake({ J: rt }))).ok).toBe(true);
    expect((await verifyQuestion(row(q, "java"), fake({ J: ok("0") }))).ok).toBe(false);
  });

  it("fill-the-line: only the key option yields the expected output", async () => {
    const q = {
      id: "fill-1", subconcepts: ["stack-push-pop-peek"], type: "fill_line", difficulty: "easy", stem: "Complete the push.",
      variants: { python: { code: "A\n/*__BLANK__*/\nB", lineTags: { "2": "stack-push-pop-peek" } } },
      options: [
        { text: "s.append(x)", correct: true, code: { python: "K" } },
        { text: "s.insert(0, x)", misconception: "stack-fifo-confusion", whyWrong: "w", code: { python: "W1" } },
      ],
      explanation: "append pushes on top.",
      verify: { kind: "fill_line", expectedOutput: "3" },
    };
    const good = fake({ "A\nK\nB": ok("3"), "A\nW1\nB": ok("1") });
    expect((await verifyQuestion(row(q), good)).ok).toBe(true);
    const bad = fake({ "A\nK\nB": ok("3"), "A\nW1\nB": ok("3") });
    expect((await verifyQuestion(row(q), bad)).ok).toBe(false);
  });

  it("fill-the-line inserts option code literally, even when it contains $ patterns (D-036)", async () => {
    const q = {
      id: "fill-2", subconcepts: ["stack-push-pop-peek"], type: "fill_line", difficulty: "easy", stem: "Build the key.",
      variants: { python: { code: "A\n/*__BLANK__*/\nB", lineTags: { "2": "stack-push-pop-peek" } } },
      options: [
        { text: "p + '$' + t", correct: true, code: { python: "p + '$' + t" } },
        { text: 'p + "$$" + t', misconception: "stack-fifo-confusion", whyWrong: "w", code: { python: 'p + "$$" + t' } },
      ],
      explanation: "Separator.",
      verify: { kind: "fill_line", expectedOutput: "3" },
    };
    const runner = fake({ "A\np + '$' + t\nB": ok("3"), 'A\np + "$$" + t\nB': ok("4") });
    expect((await verifyQuestion(row(q), runner)).ok).toBe(true);
  });

  it("bug questions: buggy differs, fix matches, and the fix touches exactly bugLine", async () => {
    const q = {
      id: "bug-1", subconcepts: ["stack-top-index"], type: "bug", difficulty: "medium", stem: "Which line is wrong?",
      variants: { python: { code: "l1\nl2\nl3", lineTags: { "2": "stack-top-index" }, bugLine: 2 } },
      options: [
        { text: "Line 2", correct: true },
        { text: "Line 1", misconception: "stack-top-off-by-one", whyWrong: "w" },
      ],
      explanation: "Line 2 is off by one.",
      verify: { kind: "bug", expectedOutput: "5", fixed: { python: "l1\nL2\nl3" } },
    };
    expect((await verifyQuestion(row(q), fake({ "l1\nl2\nl3": ok("4"), "l1\nL2\nl3": ok("5") }))).ok).toBe(true);
    const wrongLine = { ...q, variants: { python: { ...q.variants.python, bugLine: 3 } } };
    expect((await verifyQuestion(row(wrongLine), fake({ "l1\nl2\nl3": ok("4"), "l1\nL2\nl3": ok("5") }))).ok).toBe(false);
  });

  it("theory questions need two agreeing independent blind passes", async () => {
    const q = {
      id: "th-1", subconcepts: ["stack-lifo"], type: "concept", difficulty: "easy", stem: "A stack is…",
      options: [{ text: "LIFO", correct: true }, { text: "FIFO", misconception: "stack-fifo-confusion", whyWrong: "w" }],
      explanation: "Last in, first out.",
      verify: { kind: "theory" },
    };
    const r0 = row(q, null);
    const noRun: Runner = async () => { throw new Error("no execution for theory"); };
    expect((await verifyQuestion(r0, noRun, { blindPasses: [] })).ok).toBe(false);
    expect((await verifyQuestion(r0, noRun, { blindPasses: [{ solver: "a", chosenText: "LIFO", at: "" }, { solver: "a", chosenText: "LIFO", at: "" }] })).ok).toBe(false);
    expect((await verifyQuestion(r0, noRun, { blindPasses: [{ solver: "a", chosenText: "LIFO", at: "" }, { solver: "b", chosenText: "FIFO", at: "" }] })).ok).toBe(false);
    expect((await verifyQuestion(r0, noRun, { blindPasses: [{ solver: "a", chosenText: "LIFO", at: "" }, { solver: "b", chosenText: "LIFO", at: "" }] })).ok).toBe(true);
  });

  it("lineDiff finds changed lines", () => {
    expect(lineDiff("a\nb\nc", "a\nB\nc")).toEqual([2]);
    expect(lineDiff("a\nb", "a\nb\nc")).toEqual([-1]);
  });
});
