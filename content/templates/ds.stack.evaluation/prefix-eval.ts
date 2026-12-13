/**
 * Prefix evaluation: scan right to left with an operand stack; the FIRST value popped is the LEFT operand.
 * Division is each language's integer division (C/C++/Java truncate, Python // floors).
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
const prefix = (t: Tree): string[] => ("v" in t ? [String(t.v)] : [t.op, ...prefix(t.l), ...prefix(t.r)]);
const divide = (a: number, b: number, lang: Lang) => (lang === "python" ? Math.floor(a / b) : Math.trunc(a / b));

function simulate(tokens: string[], lang: Lang): { rows: string[]; value: number } | null {
  const st: number[] = [];
  const rows: string[] = [];
  for (const tok of [...tokens].reverse()) {
    if (/^\d$/.test(tok)) { st.push(Number(tok)); rows.push(`${tok.padEnd(3)}| push ${tok.padEnd(22)}| [${st.join(", ")}]`); continue; }
    const a = st.pop()!, b = st.pop()!;
    if (tok === "/" && b === 0) return null;
    const v = tok === "+" ? a + b : tok === "-" ? a - b : tok === "*" ? a * b : divide(a, b, lang);
    st.push(v);
    rows.push(`${tok.padEnd(3)}| pop ${a}, pop ${b}: ${a} ${tok === "/" && lang === "python" ? "//" : tok} ${b} = ${v}`.padEnd(33) + `| [${st.join(", ")}]`);
  }
  return { rows, value: st[0] };
}

function makeExpr(seed: number): { tokens: string[]; difficulty: Difficulty } | null {
  const r = prng(seed + 7919);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const spec = {
    easy: { n: [3, 3], ops: ["+", "-", "*"] },
    medium: { n: [4, 4], ops: ["+", "-", "*"] },
    hard: { n: [5, 5], ops: ["+", "-", "*", "/"] },
    exam_plus: { n: [6, 7], ops: ["+", "-", "*", "/", "-"] },
  }[difficulty];
  const tokens = prefix(build(r, r.int(spec.n[0], spec.n[1]), spec.ops));
  if (!tokens.includes("-")) return null;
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
    const popA = fifo ? "st.pop(0)" : "st.pop()";
    const popB = peek ? "st[-1]" : fifo ? "st.pop(0)" : "st.pop()";
    return [
      "def evaluate_prefix(expr):",
      "    st = []",
      "    for tok in reversed(expr.split()):",
      "        if tok.isdigit():",
      `            st.append(${mut === "ascii" ? "ord(tok)" : "int(tok)"})`,
      "        else:",
      ...(swap ? ["            b = st.pop()", "            a = st.pop()"] : [`            a = ${popA}`, `            b = ${popB}`]),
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
      `print(evaluate_prefix("${expr}"))`,
    ].join("\n");
  }
  if (lang === "c" || lang === "cpp") {
    const c = lang === "c";
    return [
      c ? "#include <stdio.h>\n#include <string.h>" : "#include <iostream>\n#include <cstring>",
      `int st[32], top = -1${fifo ? ", bot = 0" : ""};`,
      "void push(int x) { st[++top] = x; }",
      `int pop(${c ? "void" : ""}) { ${fifo ? "return st[bot++];" : "return st[top--];"} }`,
      `int main(${c ? "void" : ""}) {`,
      `    const char *e = "${expr}";`,
      "    for (int i = (int)strlen(e) - 1; i >= 0; i--) {",
      "        char ch = e[i];",
      "        if (ch == ' ') continue;",
      `        if (ch >= '0' && ch <= '9') { push(${mut === "ascii" ? "ch" : "ch - '0'"}); continue; }`,
      ...(swap ? ["        int b = pop();", "        int a = pop();"] : ["        int a = pop();", `        int b = ${peek ? "st[top]" : "pop()"};`]),
      "        if (ch == '+') push(a + b);",
      "        else if (ch == '-') push(a - b);",
      "        else if (ch == '*') push(a * b);",
      "        else push(a / b);",
      "    }",
      c ? "    printf(\"%d\\n\", pop());" : "    std::cout << pop() << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const popA = fifo ? "st.pollLast()" : "st.pop()";
  const popB = peek ? "st.peek()" : fifo ? "st.pollLast()" : "st.pop()";
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static int evaluatePrefix(String expr) {",
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    "        String[] toks = expr.split(\" \");",
    "        for (int i = toks.length - 1; i >= 0; i--) {",
    "            char ch = toks[i].charAt(0);",
    `            if (Character.isDigit(ch)) { st.push(${mut === "ascii" ? "(int) ch" : "ch - '0'"}); continue; }`,
    ...(swap ? ["            int b = st.pop();", "            int a = st.pop();"] : [`            int a = ${popA};`, `            int b = ${popB};`]),
    "            if (ch == '+') st.push(a + b);",
    "            else if (ch == '-') st.push(a - b);",
    "            else if (ch == '*') st.push(a * b);",
    "            else st.push(a / b);",
    "        }",
    "        return st.pop();",
    "    }",
    "    public static void main(String[] args) {",
    `        System.out.println(evaluatePrefix("${expr}"));`,
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  swap: ["postfix-operand-order", "This uses the postfix rule (first popped = right operand). In prefix the scan runs right to left, so the LEFT operand is pushed last and popped first: - 8 2 is 8 - 2 = 6."],
  peek: ["stack-pop-is-peek", "This reads the second operand without popping it, so a stale value stays on the stack under every result. Both operands must be popped."],
  fifo: ["stack-fifo-confusion", "This takes operands from the bottom of the stack. An operator always applies to the two most recently pushed values, which are on top."],
  ascii: ["char-int-arithmetic", "This pushes the character code of each digit ('5' is 53) instead of its value ch - '0'."],
  truediv: ["int-div-in-expression-eval", "This uses true division (/), which gives a float in Python. Integer evaluation uses //."],
};

export const template: Template = {
  id: "tpl-stk-prefix-eval",
  version: "1",
  nodeIds: ["ds.stack.evaluation"],
  type: "output",
  subconcepts: ["prefix-eval-right-to-left", "operand-order-pop", "eval-int-division"],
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
        ["reversed(", "prefix-eval-right-to-left"],
        ["strlen(e) - 1", "prefix-eval-right-to-left"],
        ["toks.length - 1", "prefix-eval-right-to-left"],
        ["a = ", "operand-order-pop"],
        ["int a = ", "operand-order-pop"],
        ["a // b", "eval-int-division"],
        ["a / b", "eval-int-division"],
      ]);
    }
    return {
      params: { expr },
      stem: `The program evaluates the PREFIX expression ${expr} with an operand stack. What does it print?`,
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
        const table = s && String(s.value) === answer ? `\n\ntoken (right→left) | action | stack (bottom→top)\n${s.rows.join("\n")}` : "";
        const div = g.tokens.includes("/") ? (lang === "python" ? " Python's // rounds down." : " Integer division truncates toward zero.") : "";
        return `Scan from RIGHT to LEFT. A digit is pushed. An operator pops a (the LEFT operand, pushed last) and then b, and pushes a op b.${div} Result: ${answer}.${table}`;
      },
    };
  },
};
