/**
 * Balanced-brackets checker run on four strings: one balanced, one with a type mismatch, one with a
 * leftover opener and one with an extra closer (in random order). Each classic mistake flips at least one.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "ignoretype" | "ignoreleftover" | "emptyok" | "peek";
const OPEN = "([{", CLOSE = ")]}";
type R = ReturnType<typeof prng>;

function balancedStr(r: R, pairs: number, types: number): string {
  if (pairs === 0) return "";
  const inner = r.int(0, pairs - 1);
  const t = r.int(0, types - 1);
  return OPEN[t] + balancedStr(r, inner, types) + CLOSE[t] + balancedStr(r, pairs - 1 - inner, types);
}

/** Positions between top-level groups of a balanced string (including both ends). */
function topLevelCuts(s: string): number[] {
  const cuts = [0];
  let d = 0;
  for (let i = 0; i < s.length; i++) { d += OPEN.includes(s[i]) ? 1 : -1; if (d === 0) cuts.push(i + 1); }
  return cuts;
}

/** Correct result plus the reason, for explanations. */
function check(s: string): { ok: boolean; why: string } {
  const st: string[] = [];
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (OPEN.includes(c)) { st.push(c); continue; }
    if (!st.length) return { ok: false, why: `'${c}' at position ${i + 1} arrives when the stack is empty` };
    const top = st.pop()!;
    if (OPEN.indexOf(top) !== CLOSE.indexOf(c)) return { ok: false, why: `'${c}' at position ${i + 1} meets '${top}' on top` };
  }
  return st.length ? { ok: false, why: `'${st.join("")}' is left on the stack at the end` } : { ok: true, why: "every closer matches and the stack ends empty" };
}

function makeStrings(seed: number): { strs: string[]; difficulty: Difficulty } | null {
  const r = prng(seed + 104729);
  const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
  const { pairs, types } = { easy: { pairs: [1, 2], types: 2 }, medium: { pairs: [2, 3], types: 3 }, hard: { pairs: [3, 4], types: 3 }, exam_plus: { pairs: [4, 6], types: 3 } }[difficulty];
  const p = () => r.int(pairs[0], pairs[1]);
  const good = balancedStr(r, p(), types);
  // type mismatch: replace one closer with a closer of another type
  let mis = balancedStr(r, Math.max(2, p()), types);
  const closers = [...mis].map((c, i) => (CLOSE.includes(c) ? i : -1)).filter((i) => i >= 0);
  const ci = r.pick(closers);
  const other = CLOSE.replace(mis[ci], "")[r.int(0, 1)];
  mis = mis.slice(0, ci) + other + mis.slice(ci + 1);
  // leftover opener at a top-level boundary
  const base1 = balancedStr(r, p(), types);
  const cut1 = r.pick(topLevelCuts(base1));
  const left = base1.slice(0, cut1) + OPEN[r.int(0, types - 1)] + base1.slice(cut1);
  // extra closer at a top-level boundary
  const base2 = balancedStr(r, p(), types);
  const cut2 = r.pick(topLevelCuts(base2));
  const extra = base2.slice(0, cut2) + CLOSE[r.int(0, types - 1)] + base2.slice(cut2);
  const strs = r.shuffle([good, mis, left, extra]);
  if (new Set(strs).size < 4) return null;
  const want = [true, false, false, false];
  if ([good, mis, left, extra].some((s, i) => check(s).ok !== want[i])) return null;
  return { strs, difficulty };
}

function program(lang: Lang, strs: string[], mut: Mut): string {
  const list = strs.map((s) => `"${s}"`).join(", ");
  if (lang === "python") {
    const cond = mut === "ignoretype" ? "if not st or not st.pop():" : mut === "emptyok" ? "if st and st.pop() != PAIRS[ch]:" : mut === "peek" ? "if not st or st[-1] != PAIRS[ch]:" : "if not st or st.pop() != PAIRS[ch]:";
    return [
      "PAIRS = {')': '(', ']': '[', '}': '{'}",
      "",
      "def balanced(s):",
      "    st = []",
      "    for ch in s:",
      "        if ch in '([{':",
      "            st.append(ch)",
      "        else:",
      `            ${cond}`,
      "                return False",
      `    return ${mut === "ignoreleftover" ? "True" : "not st"}`,
      "",
      `print(*[balanced(s) for s in [${list}]])`,
    ].join("\n");
  }
  if (lang === "c" || lang === "cpp") {
    const c = lang === "c";
    const cond = mut === "ignoretype" ? "top < 0 || (st[top--] != want && want == 0)" : mut === "emptyok" ? "top >= 0 && st[top--] != want" : mut === "peek" ? "top < 0 || st[top] != want" : "top < 0 || st[top--] != want";
    return [
      c ? "#include <stdio.h>" : "#include <iostream>",
      `${c ? "int" : "bool"} balanced(const char *s) {`,
      "    char st[64];",
      "    int top = -1;",
      "    for (int i = 0; s[i] != '\\0'; i++) {",
      "        char ch = s[i];",
      "        if (ch == '(' || ch == '[' || ch == '{') st[++top] = ch;",
      "        else {",
      "            char want = ch == ')' ? '(' : ch == ']' ? '[' : '{';",
      `            if (${cond}) return ${c ? "0" : "false"};`,
      "        }",
      "    }",
      `    return ${mut === "ignoreleftover" ? (c ? "top >= -1" : "top >= -1") : "top == -1"};`,
      "}",
      `int main(${c ? "void" : ""}) {`,
      `    const char *t[] = {${list}};`,
      c ? "    for (int i = 0; i < 4; i++) printf(i ? \" %d\" : \"%d\", balanced(t[i]));" : "    for (int i = 0; i < 4; i++) std::cout << (i ? \" \" : \"\") << balanced(t[i]);",
      c ? "    printf(\"\\n\");" : "    std::cout << std::endl;",
      "    return 0;",
      "}",
    ].join("\n");
  }
  const cond = mut === "ignoretype" ? "st.isEmpty() || st.pop() == null" : mut === "emptyok" ? "!st.isEmpty() && st.pop() != want" : mut === "peek" ? "st.isEmpty() || st.peek() != want" : "st.isEmpty() || st.pop() != want";
  return [
    "import java.util.ArrayDeque;",
    "public class Main {",
    "    static boolean balanced(String s) {",
    "        ArrayDeque<Character> st = new ArrayDeque<>();",
    "        for (char ch : s.toCharArray()) {",
    "            if (ch == '(' || ch == '[' || ch == '{') st.push(ch);",
    "            else {",
    "                char want = ch == ')' ? '(' : ch == ']' ? '[' : '{';",
    `                if (${cond}) return false;`,
    "            }",
    "        }",
    `        return ${mut === "ignoreleftover" ? "true" : "st.isEmpty()"};`,
    "    }",
    "    public static void main(String[] args) {",
    `        String[] t = {${list}};`,
    "        StringBuilder out = new StringBuilder();",
    "        for (int i = 0; i < t.length; i++) out.append(i > 0 ? \" \" : \"\").append(balanced(t[i]));",
    "        System.out.println(out);",
    "    }",
    "}",
  ].join("\n");
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const WHY: Record<Exclude<Mut, null>, [string, string]> = {
  ignoretype: ["balanced-ignore-type", "This accepts any closer for any opener, so a string like ([)] passes. A closing bracket must match the TYPE of the opener on top of the stack."],
  ignoreleftover: ["balanced-ignore-leftover", "This returns true without checking that the stack is empty at the end, so unclosed openers such as (() pass."],
  emptyok: ["stack-overflow-check-wrong", "This skips a closer that arrives when the stack is empty instead of rejecting the string, so an extra closer such as ()) passes."],
  peek: ["stack-pop-is-peek", "This compares with the top but never pops it, so a matched opener stays on the stack and later closers are compared with the wrong bracket."],
};

export const template: Template = {
  id: "tpl-stk-balanced",
  version: "1",
  nodeIds: ["ds.stack.balanced"],
  type: "output",
  subconcepts: ["balanced-push-open", "balanced-match-close", "balanced-empty-at-end", "balanced-mismatch-type"],
  languages: LANGS,
  seeds: 160,
  generate(seed) {
    const g = makeStrings(seed);
    if (!g) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.strs, null);
      lineTags[l] = tagLines(code[l]!, [
        ["st.append(ch)", "balanced-push-open"],
        ["st[++top] = ch", "balanced-push-open"],
        ["st.push(ch)", "balanced-push-open"],
        ["!= PAIRS[ch]", "balanced-match-close"],
        ["!= want", "balanced-match-close"],
        ["char want", "balanced-mismatch-type"],
        ["PAIRS = {", "balanced-mismatch-type"],
        ["return not st", "balanced-empty-at-end"],
        ["top == -1", "balanced-empty-at-end"],
        ["st.isEmpty();", "balanced-empty-at-end"],
      ]);
    }
    const reasons = g.strs.map((s) => `${s}: ${check(s).ok ? "balanced" : "not balanced"} — ${check(s).why}`);
    return {
      params: { strs: g.strs },
      stem: `balanced() is applied to ${g.strs.join(", ")} in that order. What does the program print?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "top"],
      code,
      lineTags,
      mutations: (Object.keys(WHY) as Exclude<Mut, null>[]).map((m) => ({
        tag: WHY[m][0],
        whyWrong: WHY[m][1],
        code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.strs, m)])),
      })),
      explain: (answer) => `Push every opener. A closer must find a non-empty stack whose top is the matching opener (and pops it). At the end the stack must be empty.\n${reasons.join("\n")}\nOutput: ${answer}`,
    };
  },
};
