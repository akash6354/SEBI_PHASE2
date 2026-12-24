/**
 * Trace questions on C++ static locals: f() and g() each have their own static counter (initialised once) and an
 * ordinary local reset on every call; they are called in an interleaved order and their return values printed.
 * Wrong options are executed mutations: the static re-initialised on every call, the ordinary local keeping its
 * value, and one counter shared by both functions.
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { seq: string[]; fs: number; gs: number };

function program(_lang: string, p: P, mut: string | null): string {
  const sharedDecl = mut === "shared" ? "int shared = 0;" : "";
  const fn = (name: string, start: number) => {
    const cnt = mut === "shared" ? "shared" : "count";
    const decl = mut === "shared" ? [] : [mut === "reset" ? `    int count = ${start};` : `    static int count = ${start};`];
    const local = mut === "persists" ? `    static int calls = 0;` : `    int calls = 0;`;
    return [`int ${name}() {`, ...decl, local, `    ${cnt} += ${name === "f" ? 1 : 10};`, "    calls++;", `    return ${cnt} * 100 + calls;`, "}"].join("\n");
  };
  const extra = [sharedDecl, fn("f", p.fs), fn("g", p.gs)].filter(Boolean).join("\n");
  return cppProg([
    "std::string out;",
    ...p.seq.map((s) => `out += std::to_string(${s}()) + " ";`),
    "std::cout << out << std::endl;",
  ], extra, "#include <iostream>\n#include <string>");
}

export const template = programTemplate<P>({
  id: "tpl-two-statics",
  nodeIds: ["lang.scope.static-locals"],
  type: "trace",
  subconcepts: ["static-local-persistence", "static-init-once"],
  languages: ["cpp"],
  salt: 2633,
  build(r, difficulty) {
    const len = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const seq = Array.from({ length: len }, () => r.pick(["f", "g"]));
    if (seq.filter((s) => s === "f").length < 2 || !seq.includes("g")) return null;
    return { seq, fs: r.int(0, 5), gs: r.int(0, 5) * 10 };
  },
  program,
  stem: (p) => `int f() { static int count = ${p.fs}; int calls = 0; count += 1; calls++; return count * 100 + calls; } and g() is the same with its own static count = ${p.gs} and count += 10. The program calls ${p.seq.map((s) => s + "()").join(", ")} and prints the results. What is printed?`,
  watchedVars: ["count", "calls"],
  lineTags: [["static int count", "static-init-once"], ["count +=", "static-local-persistence"]],
  mutations: () => [
    { mut: "reset", tag: "static-local-reset", whyWrong: "This output restarts count on every call. A static local is initialised once, the first time control reaches it, and keeps its value afterwards." },
    { mut: "persists", tag: "auto-local-persists", whyWrong: "This output lets calls keep counting across calls. An ordinary local is created fresh (0) on every call." },
    { mut: "shared", tag: "static-shared-across-functions", whyWrong: "This output gives f and g one shared counter. Each function's static count is a separate variable." },
  ],
  explain: (_p, answer) => `Each function has its own static count that persists between calls, while calls is a new local each time (always 1 after calls++). Output: ${answer}`,
});
