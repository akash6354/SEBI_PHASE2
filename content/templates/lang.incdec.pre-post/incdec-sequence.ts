/**
 * Output questions on pre/post increment and decrement in C, C++ and Java. Each statement modifies i at most
 * once and reads it only in that sub-expression, so every program is well defined (no unsequenced
 * modification). Some instances end with while (i++ < L) n++; whose final i is one past the failing test.
 * Wrong options are executed mutations: post forms read as pre, pre forms read as post, all swapped,
 * side effect dropped, loop counter assumed to stop exactly at the bound.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Form = "post++" | "pre++" | "post--" | "pre--";
type St = { v: string; form: Form; op: "" | "+" | "*"; k: number };
type Mut = null | "postAsPre" | "preAsPost" | "swapAll" | "noEffect" | "loopStop";

function expr(f: Form, mut: Mut): string {
  const isPost = f.startsWith("post");
  const inc = f.endsWith("++");
  let post = isPost;
  if (mut === "swapAll" || (mut === "postAsPre" && isPost) || (mut === "preAsPost" && !isPost)) post = !post;
  if (mut === "noEffect" && isPost) return "i";
  const o = inc ? "++" : "--";
  return post ? `i${o}` : `${o}i`;
}

function program(lang: Lang, start: number, sts: St[], loopL: number | null, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const vars = sts.map((s) => s.v);
  const lines = [`int i = ${start}, k = ${sts[0].k}, n = 0;`, `int ${vars.map((v) => `${v} = 0`).join(", ")};`];
  for (const s of sts) lines.push(`${s.v} = ${expr(s.form, mut)}${s.op ? ` ${s.op} k` : ""};`);
  if (loopL !== null) lines.push(mut === "loopStop" ? `while (i < ${loopL}) { i++; n++; }` : `while (i++ < ${loopL}) n++;`);
  const outVars = ["i", ...vars, ...(loopL !== null ? ["n"] : [])];
  if (lang === "c") lines.push(`printf("${outVars.map(() => "%d").join(" ")}\\n", ${outVars.join(", ")});`);
  else if (lang === "cpp") lines.push(`std::cout << ${outVars.join(' << " " << ')} << std::endl;`);
  else lines.push(`System.out.println(${outVars.join(' + " " + ')});`);
  if (lang !== "java") lines.push(loopL === null ? "(void)n; (void)k;" : "(void)k;");
  const body = lines.map((s) => ind + s).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

const LANGS: Lang[] = ["c", "cpp", "java"];

export const template: Template = {
  id: "tpl-incdec-sequence",
  version: "1",
  nodeIds: ["lang.incdec.pre-post"],
  type: "output",
  subconcepts: ["pre-increment-value", "post-increment-value", "incdec-in-expression"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 2468);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const count = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const forms: Form[] = difficulty === "easy" ? ["post++", "pre++"] : ["post++", "pre++", "post--", "pre--"];
    const sts: St[] = [];
    const k = r.int(2, 4);
    for (let t = 0; t < count; t++) {
      const op = difficulty === "easy" ? "" : (["", "+", "*"] as const)[r.int(0, 2)];
      sts.push({ v: ["a", "b", "c", "d"][t], form: forms[r.int(0, forms.length - 1)], op, k });
    }
    if (!sts.some((s) => s.form.startsWith("post")) || !sts.some((s) => s.form.startsWith("pre"))) return null;
    const start = r.int(1, 9);
    const loopL = difficulty === "hard" || difficulty === "exam_plus" ? start + r.int(2, 5) : null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, start, sts, loopL, null);
      lineTags[l] = tagLines(code[l]!, [["i++", "post-increment-value"], ["i--", "post-increment-value"], ["++i", "pre-increment-value"], ["--i", "pre-increment-value"], [" k;", "incdec-in-expression"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, start, sts, loopL, mm)]));
    return {
      params: { start, sts, loopL },
      stem: `i starts at ${start}, k = ${k}. Each statement uses i once with a pre- or post- increment/decrement${loopL !== null ? `, then while (i++ < ${loopL}) n++; runs` : ""}. What is printed?`,
      difficulty,
      watchedVars: ["i", ...sts.map((s) => s.v)],
      code,
      lineTags,
      mutations: [
        { tag: "pre-vs-post-increment", whyWrong: "This output uses the NEW value for i++ / i--. A postfix expression yields the old value; i changes afterwards.", code: mut("postAsPre") },
        { tag: "pre-vs-post-increment", whyWrong: "This output uses the OLD value for ++i / --i. A prefix expression changes i first and yields the new value.", code: mut("preAsPost") },
        { tag: "pre-vs-post-increment", whyWrong: "This output swaps prefix and postfix throughout.", code: mut("swapAll") },
        { tag: "incdec-side-effect-lost", whyWrong: "This output treats i++ / i-- inside an assignment as not changing i. The variable is still incremented/decremented; only the expression's value is the old one.", code: mut("noEffect") },
        { tag: "loop-final-value", whyWrong: "This output stops i exactly at the bound. In while (i++ < L) the test increments i even when it fails, so i ends one past the value that failed the test.", code: mut("loopStop") },
      ],
      explain: (answer) => "Postfix (i++, i--) yields the old value and then changes i; prefix (++i, --i) changes i and yields the new value. In while (i++ < L), i is incremented by every test, including the failing one. Output: " + answer,
    };
  },
};
