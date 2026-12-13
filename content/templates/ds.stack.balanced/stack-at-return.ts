/**
 * Trace questions on the bracket checker: what is on the stack at the moment the function returns?
 * (A mismatch or an extra closer returns early; otherwise the scan ends.) Answer from execution.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "ignoretype" | "emptyok" | "peek";
const OPEN = "([{", CLOSE = ")]}";
type R = ReturnType<typeof prng>;

function balancedStr(r: R, pairs: number): string {
  if (pairs === 0) return "";
  const inner = r.int(0, pairs - 1);
  const t = r.int(0, 2);
  return OPEN[t] + balancedStr(r, inner) + CLOSE[t] + balancedStr(r, pairs - 1 - inner);
}

function program(lang: Lang, s: string, mut: Mut): string {
  if (lang === "python") {
    const cond = mut === "ignoretype" ? "if not st or not st.pop():" : mut === "emptyok" ? "if st and st.pop() != PAIRS[ch]:" : mut === "peek" ? "if not st or st[-1] != PAIRS[ch]:" : "if not st or st.pop() != PAIRS[ch]:";
    return [
      "PAIRS = {')': '(', ']': '[', '}': '{'}",
      "st = []",
      "def check(s):",
      "    for ch in s:",
      "        if ch in '([{':",
      "            st.append(ch)",
      `        elif ${cond.slice(3)}`,
      "            return False",
      "    return not st",
      `check("${s}")`,
      "print(''.join(st) if st else 'empty')",
    ].join("\n");
  }
  if (lang === "c") {
    const cond = mut === "ignoretype" ? "top < 0 || (st[top--] != want && want == 0)" : mut === "emptyok" ? "top >= 0 && st[top--] != want" : mut === "peek" ? "top < 0 || st[top] != want" : "top < 0 || st[top--] != want";
    return [
      "#include <stdio.h>",
      "char st[64];",
      "int top = -1;",
      "int check(const char *s) {",
      "    for (int i = 0; s[i] != '\\0'; i++) {",
      "        char ch = s[i];",
      "        if (ch == '(' || ch == '[' || ch == '{') { st[++top] = ch; continue; }",
      "        char want = ch == ')' ? '(' : ch == ']' ? '[' : '{';",
      `        if (${cond}) return 0;`,
      "    }",
      "    return top == -1;",
      "}",
      "int main(void) {",
      `    check("${s}");`,
      "    if (top < 0) printf(\"empty\\n\");",
      "    else { st[top + 1] = '\\0'; printf(\"%s\\n\", st); }",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const cond = mut === "ignoretype" ? "st.isEmpty() || st.pop() == null" : mut === "emptyok" ? "!st.isEmpty() && st.pop() != want" : mut === "peek" ? "st.isEmpty() || st.peek() != want" : "st.isEmpty() || st.pop() != want";
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static ArrayDeque<Character> st = new ArrayDeque<>();",
    "    static boolean check(String s) {",
    "        for (char ch : s.toCharArray()) {",
    "            if (ch == '(' || ch == '[' || ch == '{') { st.push(ch); continue; }",
    "            char want = ch == ')' ? '(' : ch == ']' ? '[' : '{';",
    `            if (${cond}) return false;`,
    "        }",
    "        return st.isEmpty();",
    "    }",
    "    public static void main(String[] args) {",
    `        check("${s}");`,
    "        StringBuilder b = new StringBuilder();",
    "        for (char c : st) b.insert(0, c);",
    "        System.out.println(st.isEmpty() ? \"empty\" : b.toString());",
    "    }",
    "}",
  ].join("\n");
}

/** Stack at return for the correct checker. */
function stackAtReturn(s: string): { st: string; why: string } {
  const st: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (OPEN.includes(c)) { st.push(c); continue; }
    if (!st.length) return { st: "", why: `'${c}' at position ${i + 1} finds the stack empty → returns` };
    const t = st.pop()!;
    if (OPEN.indexOf(t) !== CLOSE.indexOf(c)) return { st: st.join(""), why: `'${c}' at position ${i + 1} pops '${t}' (wrong type) → returns` };
  }
  return { st: st.join(""), why: st.length ? "the scan ends with openers left" : "the scan ends with the stack empty" };
}

const LANGS: Lang[] = ["c", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  ignoretype: ["balanced-ignore-type", "This pops on every closer without comparing types, so the scan does not stop at the mismatch."],
  emptyok: ["stack-overflow-check-wrong", "This skips a closer that arrives on an empty stack instead of returning, so the scan continues past it."],
  peek: ["stack-pop-is-peek", "This compares with the top but never pops, so matched openers stay on the stack."],
};

export const template: Template = {
  id: "tpl-stk-balanced-trace",
  version: "1",
  nodeIds: ["ds.stack.balanced"],
  type: "trace",
  subconcepts: ["balanced-push-open", "balanced-match-close", "balanced-mismatch-type"],
  languages: LANGS,
  seeds: 200,
  generate(seed) {
    const r = prng(seed + 7777);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const pairs = { easy: 2, medium: 3, hard: 4, exam_plus: r.int(5, 6) }[difficulty];
    let s = balancedStr(r, pairs);
    // Break it: change a closer's type, or insert an extra closer, then add trailing openers sometimes.
    const kind = r.int(0, 2);
    if (kind === 0) {
      const idx = [...s].map((c, i) => (CLOSE.includes(c) ? i : -1)).filter((i) => i > 1);
      if (!idx.length) return null;
      const i = r.pick(idx);
      s = s.slice(0, i) + CLOSE.replace(s[i], "")[r.int(0, 1)] + s.slice(i + 1);
    } else if (kind === 1) {
      const i = r.int(1, s.length);
      s = s.slice(0, i) + CLOSE[r.int(0, 2)] + s.slice(i);
    } else {
      s = s + OPEN[r.int(0, 2)] + OPEN[r.int(0, 2)];
    }
    const res = stackAtReturn(s);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, s, null);
      lineTags[l] = tagLines(code[l]!, [["st.append(ch)", "balanced-push-open"], ["st[++top] = ch", "balanced-push-open"], ["st.push(ch)", "balanced-push-open"], ["!= PAIRS[ch]", "balanced-match-close"], ["!= want", "balanced-match-close"], ["char want", "balanced-mismatch-type"]]);
    }
    return {
      params: { s },
      stem: `check("${s}") is called. What is on the stack (bottom → top) when it returns? The program prints it, or "empty".`,
      difficulty,
      watchedVars: ["st", "top"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({ tag: WHY[m][0], whyWrong: WHY[m][1], code: Object.fromEntries(LANGS.map((l) => [l, program(l, s, m)])) })),
      explain: (answer) => `Openers are pushed; a closer pops the top and must match it; the function returns at the first failure. Here ${res.why}. Stack at return: ${answer}.`,
    };
  },
};
