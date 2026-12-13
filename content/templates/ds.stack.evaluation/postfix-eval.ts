/**
 * Postfix evaluation with an operand stack, on random single-digit expressions.
 * Division is each language's integer division (C/C++/Java truncate toward zero, Python // floors);
 * the answer is whatever the program prints in that language.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Tree = { op: string; l: Tree; r: Tree } | { v: number };
type Mut = null | "swap" | "peek" | "fifo" | "ascii" | "truediv";

function build(r: ReturnType<typeof prng>, n: number, ops: string[]): Tree {
  if (n === 1) return { v: r.int(1, 9) };
  const k = r.int(1, n - 1);
  return { op: r.pick(ops), l: build(r, k, ops), r: build(r, n - k, ops) };
}
const postfix = (t: Tree): string[] => ("v" in t ? [String(t.v)] : [...postfix(t.l), ...postfix(t.r), t.op]);

function divide(a: number, b: number, lang: Lang): number {
  return lang === "python" ? Math.floor(a / b) : Math.trunc(a / b);
}

/** TS mirror of the correct program, for the explanation table and to reject division by zero. */
function simulate(tokens: string[], lang: Lang): { rows: string[]; value: number } | null {
  const st: number[] = [];
  const rows: string[] = [];
  for (const tok of tokens) {
    if (/^\d$/.test(tok)) { st.push(Number(tok)); rows.push(`${tok.padEnd(3)}| push ${tok.padEnd(18)}| [${st.join(", ")}]`); continue; }
    const b = st.pop()!, a = st.pop()!;
    if (tok === "/" && b === 0) return null;
    const v = tok === "+" ? a + b : tok === "-" ? a - b : tok === "*" ? a * b : divide(a, b, lang);
    st.push(v);
    rows.push(`${tok.padEnd(3)}| pop ${b}, pop ${a}: ${a} ${tok === "/" && lang === "python" ? "//" : tok} ${b} = ${v}`.padEnd(29) + `| [${st.join(", ")}]`);
  }
  return { rows, value: st[0] };
}

function makeExpr(seed: number): { tokens: string[]; difficulty: Difficulty } | null {
  const r = prng(seed);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const spec = {
    easy: { n: [3, 3], ops: ["+", "-", "*"] },
    medium: { n: [4, 4], ops: ["+", "-", "*"] },
    hard: { n: [5, 5], ops: ["+", "-", "*", "/"] },
    exam_plus: { n: [6, 7], ops: ["+", "-", "*", "/", "-"] },
  }[difficulty];
  const tokens = postfix(build(r, r.int(spec.n[0], spec.n[1]), spec.ops));
  if (!tokens.includes("-")) return null; // subtraction exposes operand order
  if ((difficulty === "hard" || difficulty === "exam_plus") && !tokens.includes("/")) return null;
  for (const l of ["c", "python"] as Lang[]) {
    const s = simulate(tokens, l);
    if (!s || Math.abs(s.value) > 100000) return null;
  }
  return { tokens, difficulty };
}

function program(lang: Lang, expr: string, mut: Mut): string {
  const swap = mut === "swap", peek = mut === "peek", fifo = mut === "fifo";
  if (lang === "python") {
    const popB = fifo ? "st.pop(0)" : "st.pop()";
    const popA = peek ? "st[-1]" : fifo ? "st.pop(0)" : "st.pop()";
    return [
      "def evaluate(expr):",
      "    st = []",
      "    for tok in expr.split():",
      "        if tok.isdigit():",
      `            st.append(${mut === "ascii" ? "ord(tok)" : "int(tok)"})`,
      "        else:",
      ...(swap ? ["            a = st.pop()", "            b = st.pop()"] : [`            b = ${popB}`, `            a = ${popA}`]),
      "            if tok == '+':",
      "                st.append(a + b)",
      "            elif tok == '-':",
      "                st.append(a - b)",
      "            elif tok == '*':",
      "                st.append(a * b)",
      "            else:",
      `                st.append(a ${mut === "truediv" ? "/" : "//"} b)`,
      "    return st.pop()",
      "",
      `print(evaluate("${expr}"))`,
    ].join("\n");
  }
  if (lang === "c" || lang === "cpp") {
    const c = lang === "c";
    const pop = fifo ? "return st[bot++];" : "return st[top--];";
    const lines = [
      c ? "#include <stdio.h>" : "#include <iostream>",
      `int st[32], top = -1${fifo ? ", bot = 0" : ""};`,
      `void push(int x) { st[++top] = x; }`,
      `int pop(${c ? "void" : ""}) { ${pop} }`,
      `int main(${c ? "void" : ""}) {`,
      `    const char *e = "${expr}";`,
      "    for (int i = 0; e[i] != '\\0'; i++) {",
      "        char ch = e[i];",
      "        if (ch == ' ') continue;",
      `        if (ch >= '0' && ch <= '9') { push(${mut === "ascii" ? "ch" : "ch - '0'"}); continue; }`,
      ...(swap ? ["        int a = pop();", "        int b = pop();"] : ["        int b = pop();", `        int a = ${peek ? "st[top]" : "pop()"};`]),
      "        if (ch == '+') push(a + b);",
      "        else if (ch == '-') push(a - b);",
      "        else if (ch == '*') push(a * b);",
      "        else push(a / b);",
      "    }",
      c ? "    printf(\"%d\\n\", pop());" : "    std::cout << pop() << std::endl;",
      "    return 0;",
      "}",
    ];
    return lines.join("\n");
  }
  const popB = fifo ? "st.pollLast()" : "st.pop()";
  const popA = peek ? "st.peek()" : fifo ? "st.pollLast()" : "st.pop()";
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static int evaluate(String expr) {",
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    "        for (String tok : expr.split(\" \")) {",
    "            char ch = tok.charAt(0);",
    `            if (Character.isDigit(ch)) { st.push(${mut === "ascii" ? "(int) ch" : "ch - '0'"}); continue; }`,
    ...(swap ? ["            int a = st.pop();", "            int b = st.pop();"] : [`            int b = ${popB};`, `            int a = ${popA};`]),
    "            if (ch == '+') st.push(a + b);",
    "            else if (ch == '-') st.push(a - b);",
    "            else if (ch == '*') st.push(a * b);",
    "            else st.push(a / b);",
    "        }",
    "        return st.pop();",
    "    }",
    "    public static void main(String[] args) {",
    `        System.out.println(evaluate("${expr}"));`,
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  swap: ["postfix-operand-order", "This takes the first popped value as the LEFT operand. The first value popped is the RIGHT operand (it was pushed last), so 8 2 - is 8 - 2 = 6, not 2 - 8."],
  peek: ["stack-pop-is-peek", "This reads the left operand without popping it, so it stays on the stack and the result of every operation is pushed on top of a leftover value. Both operands must be popped."],
  fifo: ["stack-fifo-confusion", "This takes operands from the BOTTOM of the stack (the oldest values). An operator always applies to the two most recent values, which are on top."],
  ascii: ["char-int-arithmetic", "This pushes the character code of each digit ('5' is 53) instead of its value. The digit's value is ch - '0'."],
  truediv: ["int-div-in-expression-eval", "This uses true division (/), which gives a float in Python. Postfix evaluation on integers uses integer division (//)."],
};

export const template: Template = {
  id: "tpl-stk-postfix-eval",
  version: "1",
  nodeIds: ["ds.stack.evaluation"],
  type: "output",
  subconcepts: ["postfix-eval-algorithm", "operand-order-pop", "eval-int-division"],
  languages: LANGS,
  seeds: 240,
  generate(seed) {
    const g = makeExpr(seed);
    if (!g) return null;
    const expr = g.tokens.join(" ");
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, expr, null);
      lineTags[l] = tagLines(code[l]!, [
        ["b = ", "operand-order-pop"],
        ["int b = ", "operand-order-pop"],
        ["a - b", "operand-order-pop"],
        ["a // b", "eval-int-division"],
        ["a / b", "eval-int-division"],
        ["isdigit", "postfix-eval-algorithm"],
        ["ch - '0'", "postfix-eval-algorithm"],
      ]);
    }
    return {
      params: { expr },
      stem: `The program evaluates the postfix expression ${expr} with an operand stack. What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "a", "b"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({
        tag: WHY[m][0],
        whyWrong: WHY[m][1],
        code: Object.fromEntries(LANGS.filter((l) => !(m === "truediv" && l !== "python")).map((l) => [l, program(l, expr, m)])),
      })),
      explain: (answer, lang) => {
        const s = simulate(g.tokens, lang);
        const table = s && String(s.value) === answer ? `\n\ntoken | action | stack (bottom→top)\n${s.rows.join("\n")}` : "";
        const div = g.tokens.includes("/") ? (lang === "python" ? " Python's // rounds down (toward minus infinity)." : " Integer division here truncates toward zero.") : "";
        return `Scan left to right. A digit is pushed. An operator pops b (the right operand, pushed last) and then a (the left operand), and pushes a op b.${div} The single value left at the end is the result: ${answer}.${table}`;
      },
    };
  },
};
