/**
 * Infix → postfix with the operator-stack algorithm, on random expressions with minimal parentheses.
 * The answer is the program's output; wrong options are outputs of programs with one classic mistake each.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Tree = { op: string; l: Tree; r: Tree } | null; // null = operand leaf
export type Mut = null | "noprec" | "strict" | "caretleft" | "fifoend" | "parenout" | "neverpop" | "lowerpop";

export const PREC: Record<string, number> = { "+": 1, "-": 1, "*": 2, "/": 2, "^": 3 };
const rightAssoc = (op: string) => op === "^";

function build(r: ReturnType<typeof prng>, n: number, ops: string[]): Tree {
  if (n === 1) return null;
  const k = r.int(1, n - 1);
  return { op: r.pick(ops), l: build(r, k, ops), r: build(r, n - k, ops) };
}

function render(t: Tree, letters: string[]): string {
  if (t === null) return letters.shift()!;
  const wrap = (child: Tree, side: "l" | "r") => {
    const s = render(child, letters);
    if (child === null) return s;
    const pc = PREC[child.op], pp = PREC[t.op];
    const need = pc < pp || (pc === pp && (side === "r" ? !rightAssoc(t.op) : rightAssoc(t.op)));
    return need ? `(${s})` : s;
  };
  const l = wrap(t.l, "l");
  const r = wrap(t.r, "r");
  return `${l}${t.op}${r}`;
}

export function makeExpr(seed: number): { expr: string; difficulty: Difficulty } | null {
  const r = prng(seed);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const spec = {
    easy: { n: [3, 4], ops: ["+", "-", "*", "/"] },
    medium: { n: [4, 5], ops: ["+", "-", "*", "/"] },
    hard: { n: [5, 6], ops: ["+", "-", "*", "/", "^"] },
    exam_plus: { n: [6, 8], ops: ["+", "-", "*", "/", "^", "^"] },
  }[difficulty];
  const n = r.int(spec.n[0], spec.n[1]);
  const tree = build(r, n, spec.ops);
  const expr = render(tree, "abcdefgh".slice(0, n).split(""));
  if (difficulty !== "easy" && !expr.includes("(")) return null; // medium+ always exercise parentheses
  if ((difficulty === "hard" || difficulty === "exam_plus") && !expr.includes("^")) return null;
  if (difficulty === "exam_plus" && (expr.match(/\(/g) ?? []).length < 2) return null;
  return { expr, difficulty };
}

/** The same algorithm in TypeScript, used only to write a step table for the explanation. */
function simulate(e: string): { steps: string[]; out: string } {
  const out: string[] = [];
  const st: string[] = [];
  const steps: string[] = [];
  for (const c of e) {
    let action: string;
    if (/[a-z]/.test(c)) { out.push(c); action = "operand → output"; }
    else if (c === "(") { st.push(c); action = "push ("; }
    else if (c === ")") {
      const popped: string[] = [];
      while (st[st.length - 1] !== "(") popped.push(st.pop()!);
      st.pop();
      out.push(...popped);
      action = popped.length ? `pop ${popped.join(" ")} until (, discard (` : "discard (";
    } else {
      const popped: string[] = [];
      while (st.length && st[st.length - 1] !== "(" && (PREC[st[st.length - 1]] > PREC[c] || (PREC[st[st.length - 1]] === PREC[c] && c !== "^"))) popped.push(st.pop()!);
      out.push(...popped);
      st.push(c);
      action = popped.length ? `pop ${popped.join(" ")}, push ${c}` : `push ${c}`;
    }
    steps.push(`${c.padEnd(3)}| ${action.padEnd(28)}| ${st.join("").padEnd(8)}| ${out.join("")}`);
  }
  if (st.length) { const rest = [...st].reverse(); out.push(...rest); steps.push(`end| pop ${rest.join(" ").padEnd(24)}|         | ${out.join("")}`); }
  return { steps, out: out.join("") };
}

function popsExpr(lang: Lang, mut: Mut): string {
  const p = (x: string) => (lang === "python" ? `PREC[${x}]` : `prec(${x})`);
  const or = lang === "python" ? "or" : "||";
  const and = lang === "python" ? "and" : "&&";
  const ne = lang === "python" ? "c != '^'" : "c != '^'";
  switch (mut) {
    case "strict": return `${p("top")} > ${p("c")}`;
    case "caretleft": return `${p("top")} >= ${p("c")}`;
    case "noprec": return `${p("top")} > 0 ${and} ${p("c")} > 0`;
    case "neverpop": return `${p("top")} < 0 ${and} ${p("c")} < 0`;
    case "lowerpop": return `${p("top")} < ${p("c")} ${or} (${p("top")} == ${p("c")} ${and} ${ne})`;
    default: return `${p("top")} > ${p("c")} ${or} (${p("top")} == ${p("c")} ${and} ${ne})`;
  }
}

/** traceAt: stop right after the character at this 0-based index and print the operator stack, bottom → top. */
export function program(lang: Lang, expr: string, mut: Mut, traceAt?: number): string {
  const T = traceAt !== undefined;
  const pops = popsExpr(lang, mut);
  const po = mut === "parenout";
  const fifo = mut === "fifoend";
  if (lang === "python") {
    return [
      "PREC = {'+': 1, '-': 1, '*': 2, '/': 2, '^': 3}",
      "",
      "def pops(top, c):",
      `    return ${pops}`,
      "",
      "def to_postfix(e):",
      "    out, st = [], []",
      T ? "    for i, c in enumerate(e):" : "    for c in e:",
      "        if c.isalpha():",
      "            out.append(c)",
      "        elif c == '(':",
      ...(po ? ["            out.append(c)"] : []),
      "            st.append(c)",
      "        elif c == ')':",
      "            while st[-1] != '(':",
      "                out.append(st.pop())",
      "            st.pop()",
      ...(po ? ["            out.append(c)"] : []),
      "        else:",
      "            while st and st[-1] != '(' and pops(st[-1], c):",
      "                out.append(st.pop())",
      "            st.append(c)",
      ...(T ? [`        if i == ${traceAt}:`, "            print(''.join(st))", "            return ''"] : []),
      "    while st:",
      `        out.append(st.pop(${fifo ? "0" : ""}))`,
      "    return ''.join(out)",
      "",
      T ? `to_postfix("${expr}")` : `print(to_postfix("${expr}"))`,
    ].join("\n");
  }
  if (lang === "c") {
    return [
      "#include <stdio.h>",
      "#include <ctype.h>",
      "int prec(char c) { return c == '^' ? 3 : (c == '*' || c == '/') ? 2 : 1; }",
      `int pops(char top, char c) { return ${pops}; }`,
      "int main(void) {",
      `    const char *e = "${expr}";`,
      "    char st[64], out[64];",
      `    int top = -1, k = 0${fifo ? ", bot = 0" : ""};`,
      "    for (int i = 0; e[i] != '\\0'; i++) {",
      "        char c = e[i];",
      "        if (isalpha((unsigned char)c)) out[k++] = c;",
      `        else if (c == '(') ${po ? "{ out[k++] = c; st[++top] = c; }" : "st[++top] = c;"}`,
      "        else if (c == ')') {",
      "            while (st[top] != '(') out[k++] = st[top--];",
      "            top--;",
      ...(po ? ["            out[k++] = c;"] : []),
      "        } else {",
      "            while (top >= 0 && st[top] != '(' && pops(st[top], c)) out[k++] = st[top--];",
      "            st[++top] = c;",
      "        }",
      ...(T ? [`        if (i == ${traceAt}) { st[top + 1] = '\\0'; printf("%s\\n", st); return 0; }`] : []),
      "    }",
      fifo ? "    while (bot <= top) out[k++] = st[bot++];" : "    while (top >= 0) out[k++] = st[top--];",
      "    out[k] = '\\0';",
      "    printf(\"%s\\n\", out);",
      "    return 0;",
      "}",
    ].join("\n");
  }
  if (lang === "cpp") {
    return [
      "#include <iostream>",
      "#include <string>",
      "#include <cctype>",
      fifo ? "#include <deque>" : "#include <stack>",
      "int prec(char c) { return c == '^' ? 3 : (c == '*' || c == '/') ? 2 : 1; }",
      `bool pops(char top, char c) { return ${pops}; }`,
      "std::string toPostfix(const std::string &e) {",
      "    std::string out;",
      fifo ? "    std::deque<char> st;" : "    std::stack<char> st;",
      ...(T ? ["    int idx = 0;"] : []),
      "    for (char c : e) {",
      "        if (std::isalpha(static_cast<unsigned char>(c))) out += c;",
      `        else if (c == '(') ${po ? "{ out += c; " : ""}st.${fifo ? "push_back" : "push"}(c);${po ? " }" : ""}`,
      "        else if (c == ')') {",
      `            while (st.${fifo ? "back" : "top"}() != '(') { out += st.${fifo ? "back" : "top"}(); st.${fifo ? "pop_back" : "pop"}(); }`,
      `            st.${fifo ? "pop_back" : "pop"}();`,
      ...(po ? ["            out += c;"] : []),
      "        } else {",
      `            while (!st.empty() && st.${fifo ? "back" : "top"}() != '(' && pops(st.${fifo ? "back" : "top"}(), c)) { out += st.${fifo ? "back" : "top"}(); st.${fifo ? "pop_back" : "pop"}(); }`,
      `            st.${fifo ? "push_back" : "push"}(c);`,
      "        }",
      ...(T ? [`        if (idx++ == ${traceAt}) {`, "            std::string s;", ...(fifo ? ["            for (char x : st) s += x;"] : ["            std::stack<char> t = st;", "            while (!t.empty()) { s = t.top() + s; t.pop(); }"]), "            std::cout << s << std::endl;", "            return \"\";", "        }"] : []),
      "    }",
      fifo ? "    while (!st.empty()) { out += st.front(); st.pop_front(); }" : "    while (!st.empty()) { out += st.top(); st.pop(); }",
      "    return out;",
      "}",
      "int main() {",
      `    std::cout << toPostfix("${expr}") << std::endl;`,
      "    return 0;",
      "}",
    ].join("\n");
  }
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static int prec(char c) { return c == '^' ? 3 : (c == '*' || c == '/') ? 2 : 1; }",
    `    static boolean pops(char top, char c) { return ${pops}; }`,
    "    static String toPostfix(String e) {",
    "        StringBuilder out = new StringBuilder();",
    "        ArrayDeque<Character> st = new ArrayDeque<>();",
    ...(T ? ["        int idx = 0;"] : []),
    "        for (char c : e.toCharArray()) {",
    "            if (Character.isLetter(c)) out.append(c);",
    `            else if (c == '(') ${po ? "{ out.append(c); st.push(c); }" : "st.push(c);"}`,
    "            else if (c == ')') {",
    "                while (st.peek() != '(') out.append(st.pop());",
    "                st.pop();",
    ...(po ? ["                out.append(c);"] : []),
    "            } else {",
    "                while (!st.isEmpty() && st.peek() != '(' && pops(st.peek(), c)) out.append(st.pop());",
    "                st.push(c);",
    "            }",
    ...(T ? [`            if (idx++ == ${traceAt}) {`, "                StringBuilder s = new StringBuilder();", "                for (char x : st) s.insert(0, x);", "                System.out.println(s);", "                return \"\";", "            }"] : []),
    "        }",
    fifo ? "        while (!st.isEmpty()) out.append(st.pollLast());" : "        while (!st.isEmpty()) out.append(st.pop());",
    "        return out.toString();",
    "    }",
    "    public static void main(String[] args) {",
    `        System.out.println(toPostfix("${expr}"));`,
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  noprec: ["conversion-precedence-pop", "This ignores precedence: it pops every waiting operator before pushing the new one, so operators come out strictly left to right. A higher-precedence operator on the stack is popped, but a lower one must stay."],
  strict: ["conversion-associativity", "This pops only operators of strictly higher precedence, i.e. it treats + - * / as right-associative. For a left-associative operator of EQUAL precedence the waiting operator must be popped first (a-b-c → ab-c-)."],
  caretleft: ["conversion-associativity", "This treats ^ as left-associative (pops an equal-precedence ^). Exponentiation is right-associative: a^b^c means a^(b^c), so its postfix is abc^^."],
  fifoend: ["stack-fifo-confusion", "At the end the remaining operators must be popped from the TOP (last pushed first). Emptying the stack from the bottom reverses their order."],
  parenout: ["conversion-paren-output", "Postfix never contains parentheses. '(' is only a marker on the stack and ')' pops back to it; both are discarded."],
  lowerpop: ["conversion-precedence-pop", "This pops waiting operators of LOWER precedence. It is the other way round: a lower-precedence operator must stay on the stack, because the new, tighter-binding operator is applied before it."],
  neverpop: ["conversion-precedence-pop", "This never pops before pushing, so all operators come out at the end in reverse order. A waiting operator of higher (or equal, left-associative) precedence must be popped before pushing."],
};

export const template: Template = {
  id: "tpl-stk-infix-postfix",
  version: "2",
  nodeIds: ["ds.stack.conversion"],
  type: "output",
  subconcepts: ["infix-postfix-algorithm", "operator-precedence-stack", "associativity-pop-rule", "parentheses-handling"],
  languages: LANGS,
  seeds: 320,
  generate(seed) {
    const g = makeExpr(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.expr, null);
      lineTags[l] = tagLines(code[l]!, [
        ["return c == '^' ? 3", "operator-precedence-stack"],
        ["PREC = {", "operator-precedence-stack"],
        ["== c", "associativity-pop-rule"],
        ["== prec(c)", "associativity-pop-rule"],
        ["== PREC[c]", "associativity-pop-rule"],
        ["!= '('", "parentheses-handling"],
        ["pops(st", "infix-postfix-algorithm"],
      ]);
    }
    const sim = simulate(g.expr);
    return {
      params: { expr: g.expr },
      stem: `This program converts the infix expression ${g.expr} to postfix with an operator stack (^ is right-associative). What does it print?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "out"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({
        tag: WHY[m][0],
        whyWrong: WHY[m][1],
        code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.expr, m)])),
      })),
      explain: (answer) => {
        const table = sim.out === answer
          ? `\n\nchar | action | stack (bottom→top) | output\n${sim.steps.join("\n")}`
          : "";
        return `Operands go straight to the output. Before pushing an operator, pop every waiting operator of higher precedence, or of equal precedence when the new operator is left-associative (+ - * /); ^ is right-associative, so an equal ^ stays. '(' is pushed; ')' pops back to the matching '(' and both are discarded. At the end the rest of the stack is popped. Result: ${answer}${table}`;
      },
    };
  },
};
