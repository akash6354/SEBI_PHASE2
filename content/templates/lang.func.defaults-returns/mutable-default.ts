/**
 * Output questions on Python's mutable default argument: def add(x, acc=[]) appends to ONE list created when
 * the function is defined, shared by every call that omits acc; a call that passes its own list uses that list
 * instead. The returned lists are the same objects, so results printed later show all appends made so far.
 * Wrong options are executed mutations: a fresh default per call (the acc=None idiom), the explicit [] call
 * treated as using the default, each returned list treated as a snapshot.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "fresh" | "explicitShares" | "snapshot";

function program(xs: number[], explicitAt: number, mut: Mut): string {
  const fn = mut === "fresh"
    ? ["def add(x, acc=None):", "    if acc is None:", "        acc = []", "    acc.append(x)", "    return acc"]
    : ["def add(x, acc=[]):", "    acc.append(x)", "    return acc"];
  const calls = xs.map((x, i) => {
    const call = i === explicitAt && mut !== "explicitShares" ? `add(${x}, [])` : `add(${x})`;
    return `r${i} = ${call}${mut === "snapshot" ? "[:]" : ""}`;
  });
  return [...fn, ...calls, `print(${xs.map((_, i) => `r${i}`).join(", ")})`].join("\n");
}

export const template: Template = {
  id: "tpl-mutable-default",
  version: "1",
  nodeIds: ["lang.func.defaults-returns"],
  type: "output",
  subconcepts: ["python-mutable-default"],
  languages: ["python"] as Lang[],
  seeds: 60,
  generate(seed) {
    const r = prng(seed + 2121);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const k = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const xs = r.shuffle(Array.from({ length: 9 }, (_, i) => i + 1)).slice(0, k);
    const explicitAt = r.int(1, k - 2);
    const code = { python: program(xs, explicitAt, null) };
    const mut = (mm: Mut) => ({ python: program(xs, explicitAt, mm) });
    return {
      params: { xs, explicitAt },
      stem: `def add(x, acc=[]): appends x to acc and returns it. The calls are ${xs.map((x, i) => (i === explicitAt ? `add(${x}, [])` : `add(${x})`)).join(", ")}, saved as r0, r1, …; then all results are printed. What is printed?`,
      difficulty,
      watchedVars: ["acc"],
      code,
      lineTags: { python: tagLines(code.python, [["acc=[]", "python-mutable-default"]]) },
      mutations: [
        { tag: "mutable-default-fresh", whyWrong: "This output gives every call a new empty list. The default [] is created once, when def runs, and every call that omits acc appends to that same list.", code: mut("fresh") },
        { tag: "default-arg-skipped", whyWrong: "This output lets the call that passes [] use the shared default. An explicit argument replaces the default for that call.", code: mut("explicitShares") },
        { tag: "returned-list-snapshot", whyWrong: "This output shows each result as it was when returned. The calls return the same list object, so every r that refers to it shows all later appends too.", code: mut("snapshot") },
      ],
      explain: (answer) => "The default list is created once and shared by every call that omits acc; r variables from those calls all refer to it. The call with its own [] gets a separate list. Output: " + answer,
    };
  },
};
