/**
 * Trace questions on postfix evaluation: what does the operand stack hold just after token k?
 * Answer = output of an instrumented copy of the shown program; wrong options = instrumented mutants.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "swap" | "peek" | "fifo";
type Tree = { op: string; l: Tree; r: Tree } | { v: number };

function build(r: ReturnType<typeof prng>, n: number, ops: string[]): Tree {
  if (n === 1) return { v: r.int(1, 9) };
  const k = r.int(1, n - 1);
  return { op: r.pick(ops), l: build(r, k, ops), r: build(r, n - k, ops) };
}
const postfix = (t: Tree): string[] => ("v" in t ? [String(t.v)] : [...postfix(t.l), ...postfix(t.r), t.op]);

function stacks(tokens: string[]): number[][] {
  const st: number[] = [];
  const out: number[][] = [];
  for (const t of tokens) {
    if (/^\d$/.test(t)) st.push(Number(t));
    else { const b = st.pop()!, a = st.pop()!; st.push(t === "+" ? a + b : t === "-" ? a - b : a * b); }
    out.push([...st]);
  }
  return out;
}

function program(lang: Lang, expr: string, mut: Mut, traceAt?: number): string {
  const T = traceAt !== undefined;
  if (lang === "python") {
    const pops = mut === "swap" ? ["        a = st.pop()", "        b = st.pop()"]
      : mut === "peek" ? ["        b = st.pop()", "        a = st[-1]"]
      : mut === "fifo" ? ["        b = st.pop(0)", "        a = st.pop(0)"]
      : ["        b = st.pop()", "        a = st.pop()"];
    return [
      "def evaluate(expr):",
      "    st = []",
      `    for ${T ? "i, tok in enumerate(expr.split())" : "tok in expr.split()"}:`,
      "        if tok.isdigit():",
      "            st.append(int(tok))",
      "        else:",
      ...pops.map((x) => "    " + x),
      "            st.append(a + b if tok == '+' else a - b if tok == '-' else a * b)",
      ...(T ? [`        if i == ${traceAt}:`, "            print(*st)", "            return None"] : []),
      "    return st.pop()",
      "",
      T ? `evaluate("${expr}")` : `print(evaluate("${expr}"))`,
    ].join("\n");
  }
  if (lang === "c") {
    const pops = mut === "swap" ? ["int a = pop();", "int b = pop();"]
      : mut === "peek" ? ["int b = pop();", "int a = st[top];"]
      : ["int b = pop();", "int a = pop();"];
    return [
      "#include <stdio.h>",
      `int st[32], top = -1${mut === "fifo" ? ", bot = 0" : ""};`,
      "void push(int x) { st[++top] = x; }",
      `int pop(void) { ${mut === "fifo" ? "return st[bot++];" : "return st[top--];"} }`,
      "int main(void) {",
      `    const char *e = "${expr}";`,
      ...(T ? ["    int k = 0;"] : []),
      "    for (int i = 0; e[i] != '\\0'; i++) {",
      "        char ch = e[i];",
      "        if (ch == ' ') continue;",
      `        if (ch >= '0' && ch <= '9') push(ch - '0');`,
      "        else {",
      ...pops.map((x) => "            " + x),
      "            push(ch == '+' ? a + b : ch == '-' ? a - b : a * b);",
      "        }",
      ...(T ? [`        if (k++ == ${traceAt}) {`, `            for (int j = ${mut === "fifo" ? "bot" : "0"}; j <= top; j++) printf(j > ${mut === "fifo" ? "bot" : "0"} ? " %d" : "%d", st[j]);`, "            printf(\"\\n\");", "            return 0;", "        }"] : []),
      "    }",
      "    printf(\"%d\\n\", pop());",
      "    return 0;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    const F = mut === "fifo";
    const popsCpp = mut === "swap" ? ["int a = pop();", "int b = pop();"]
      : mut === "peek" ? ["int b = pop();", "int a = st.back();"]
      : ["int b = pop();", "int a = pop();"];
    return [
      "#include <iostream>",
      "#include <string>",
      "#include <vector>",
      "std::vector<int> st;",
      ...(F ? ["size_t bot = 0;", "int pop() { return st[bot++]; }"] : ["int pop() {", "    int v = st.back();", "    st.pop_back();", "    return v;", "}"]),
      "int main() {",
      `    std::string e = "${expr}";`,
      ...(T ? ["    int k = 0;"] : []),
      "    for (char ch : e) {",
      "        if (ch == ' ') continue;",
      "        if (ch >= '0' && ch <= '9') st.push_back(ch - '0');",
      "        else {",
      ...popsCpp.map((x) => "            " + x),
      "            st.push_back(ch == '+' ? a + b : ch == '-' ? a - b : a * b);",
      "        }",
      ...(T ? [`        if (k++ == ${traceAt}) {`, `            for (size_t j = ${F ? "bot" : "0"}; j < st.size(); j++) std::cout << (j > ${F ? "bot" : "0"} ? " " : "") << st[j];`, "            std::cout << std::endl;", "            return 0;", "        }"] : []),
      "    }",
      "    std::cout << pop() << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const pops = mut === "swap" ? ["int a = st.pop();", "int b = st.pop();"]
    : mut === "peek" ? ["int b = st.pop();", "int a = st.peek();"]
    : mut === "fifo" ? ["int b = st.pollLast();", "int a = st.pollLast();"]
    : ["int b = st.pop();", "int a = st.pop();"];
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static Integer evaluate(String expr) {",
    "        ArrayDeque<Integer> st = new ArrayDeque<>();",
    ...(T ? ["        int k = 0;"] : []),
    "        for (String tok : expr.split(\" \")) {",
    "            char ch = tok.charAt(0);",
    "            if (Character.isDigit(ch)) st.push(ch - '0');",
    "            else {",
    ...pops.map((x) => "                " + x),
    "                st.push(ch == '+' ? a + b : ch == '-' ? a - b : a * b);",
    "            }",
    ...(T ? [`            if (k++ == ${traceAt}) {`, "                StringBuilder s = new StringBuilder();", "                for (int x : st) s.insert(0, s.length() > 0 ? x + \" \" : String.valueOf(x));", "                System.out.println(s);", "                return null;", "            }"] : []),
    "        }",
    "        return st.pop();",
    "    }",
    "    public static void main(String[] args) {",
    T ? `        evaluate("${expr}");` : `        System.out.println(evaluate("${expr}"));`,
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  swap: ["postfix-operand-order", "This treats the first value popped as the LEFT operand. It is the RIGHT operand (pushed last), so every - is computed backwards."],
  peek: ["stack-pop-is-peek", "This leaves the left operand on the stack (peek instead of pop), so stale values pile up under each result."],
  fifo: ["stack-fifo-confusion", "This takes operands from the bottom of the stack. Operators always use the two most recent values, on top."],
};

export const template: Template = {
  id: "tpl-stk-postfix-trace",
  version: "1",
  nodeIds: ["ds.stack.evaluation"],
  type: "trace",
  subconcepts: ["postfix-eval-algorithm", "operand-order-pop"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 31337);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: r.int(6, 7) }[difficulty];
    const tokens = postfix(build(r, n, ["+", "-", "*", "-"]));
    if (!tokens.includes("-")) return null;
    const after = stacks(tokens);
    // A point just after an operator, with at least two values on the stack (one for easy).
    const cands = tokens.map((t, i) => i).filter((i) => !/^\d$/.test(tokens[i]) && i < tokens.length - 1 && after[i].length >= (difficulty === "easy" ? 1 : 2));
    if (!cands.length || after.some((s) => s.some((v) => Math.abs(v) > 10000))) return null;
    const k = r.pick(cands);
    const expr = tokens.join(" ");
    const code: Partial<Record<Lang, string>> = {};
    const answerCode: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, expr, null);
      answerCode[l] = program(l, expr, null, k);
      lineTags[l] = tagLines(code[l]!, [["b = ", "operand-order-pop"], ["int b = ", "operand-order-pop"], ["a - b", "operand-order-pop"], ["isdigit", "postfix-eval-algorithm"], ["ch - '0'", "postfix-eval-algorithm"]]);
    }
    return {
      params: { expr, k },
      stem: `Evaluating the postfix expression ${expr}: what does the operand stack hold, bottom → top, just after token ${k + 1} ('${tokens[k]}') has been processed?`,
      difficulty,
      watchedVars: ["st", "a", "b"],
      code,
      answerCode,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, expr, m, k)])) })),
      explain: (answer) => `Digits are pushed; an operator pops b (right), then a (left), and pushes a op b.\n${tokens.slice(0, k + 1).map((t, i) => `${String(i + 1).padStart(2)} ${t} → [${after[i].join(", ")}]`).join("\n")}\nStack after token ${k + 1}: ${answer}`,
    };
  },
};
