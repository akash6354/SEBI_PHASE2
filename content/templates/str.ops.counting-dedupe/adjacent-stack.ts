/**
 * Output questions on removing ADJACENT equal pairs with a stack: for each character, pop if it equals the top,
 * otherwise push; newly adjacent pairs vanish too ("abba" → ""). The program prints the result ("-" if empty)
 * and the number of pairs removed. Wrong options are executed mutations: a single left-to-right pass over the
 * original string removing only pairs present at the start, all repeated characters removed, and runs collapsed
 * to one character instead of removed in pairs.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "onePass" | "allRepeated" | "collapse";
type P = { s: string };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const body = m === "onePass"
      ? ["i = 0", "while i < len(s):", "    if i + 1 < len(s) and s[i] == s[i + 1]:", "        pairs += 1", "        i += 2", "    else:", "        st.append(s[i])", "        i += 1"]
      : m === "allRepeated"
        ? ["for ch in s:", "    if s.count(ch) == 1:", "        st.append(ch)", "pairs = sum(s.count(c) // 2 for c in set(s))"]
        : m === "collapse"
          ? ["for ch in s:", "    if st and st[-1] == ch:", "        pairs += 1", "    else:", "        st.append(ch)"]
          : ["for ch in s:", "    if st and st[-1] == ch:", "        st.pop()", "        pairs += 1", "    else:", "        st.append(ch)"];
    return [`s = "${p.s}"`, "st, pairs = [], 0", ...body, 'print("".join(st) or "-", pairs)'].join("\n");
  }
  const java = lang === "java";
  const at = (i: string) => (java ? `s.charAt(${i})` : `s[${i}]`);
  const n = java ? "s.length()" : "(int) s.size()";
  const top = java ? "st.charAt(st.length() - 1)" : "st.back()";
  const empty = java ? "st.length() == 0" : "st.empty()";
  const pop = java ? "st.setLength(st.length() - 1);" : "st.pop_back();";
  const push = (c: string) => (java ? `st.append(${c});` : `st.push_back(${c});`);
  const body = m === "onePass"
    ? [`for (int i = 0; i < ${n};) { if (i + 1 < ${n} && ${at("i")} == ${at("i + 1")}) { pairs++; i += 2; } else { ${push(at("i"))} i++; } }`]
    : m === "allRepeated"
      ? [`for (int i = 0; i < ${n}; i++) { int c = 0; for (int j = 0; j < ${n}; j++) if (${at("j")} == ${at("i")}) c++; if (c == 1) ${push(at("i"))} }`, `for (char ch = 'a'; ch <= 'z'; ch++) { int c = 0; for (int j = 0; j < ${n}; j++) if (${at("j")} == ch) c++; pairs += c / 2; }`]
      : [`for (int i = 0; i < ${n}; i++) { char ch = ${at("i")}; if (!(${empty}) && ${top} == ch) { ${m === "collapse" ? "" : pop} pairs++; } else ${push("ch")} }`];
  const lines = [
    java ? `String s = "${p.s}";` : `std::string s = "${p.s}";`,
    java ? "StringBuilder st = new StringBuilder();" : "std::string st;",
    "int pairs = 0;",
    ...body,
    java ? 'System.out.println((st.length() > 0 ? st.toString() : "-") + " " + pairs);' : 'std::cout << (st.empty() ? "-" : st) << " " << pairs << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-adjacent-stack",
  version: "1",
  nodeIds: ["str.ops.counting-dedupe"],
  type: "output",
  subconcepts: ["remove-adjacent-duplicates", "remove-duplicate-chars"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6563);
    const difficulty = difficultyOf(seed);
    const core = r.pick(["abba", "acca", "bccb", "abccba", "deed", "xyyx"]);
    const pre = r.pick(["", "k", "mn", "z", "kz"]), post = r.pick(["", "q", "pp", "rr", "qs"]);
    // core[0] again after the core (past a "t") survives, so "drop every repeated letter" differs from pair cancelling
    const s = difficulty === "easy" ? pre + core + "t" + core[0] : pre + core + "t" + core[0] + post + (difficulty === "exam_plus" ? "ww" : "");
    const sim = (m: Mut) => {
      const st: string[] = []; let pairs = 0;
      if (m === "onePass") for (let i = 0; i < s.length;) { if (i + 1 < s.length && s[i] === s[i + 1]) { pairs++; i += 2; } else st.push(s[i++]); }
      else if (m === "allRepeated") { for (const ch of s) if (s.split(ch).length === 2) st.push(ch); for (const c of new Set(s)) pairs += Math.floor((s.split(c).length - 1) / 2); }
      else for (const ch of s) { if (st.length && st[st.length - 1] === ch) { if (m !== "collapse") st.pop(); pairs++; } else st.push(ch); }
      return `${st.join("") || "-"} ${pairs}`;
    };
    const truth = sim(null);
    if (new Set((["onePass", "allRepeated", "collapse"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["st.pop()", "remove-adjacent-duplicates"], ["st.setLength", "remove-adjacent-duplicates"], ["st.pop_back()", "remove-adjacent-duplicates"], ["st.append(ch)", "remove-duplicate-chars"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `s = "${s}". Adjacent equal pairs are removed with a stack: a character equal to the top pops it, otherwise it is pushed, so pairs that become adjacent later vanish too. The program prints what is left ("-" if nothing) and how many pairs were removed. What is printed?`,
      difficulty,
      watchedVars: ["st", "pairs"],
      code,
      lineTags,
      mutations: [
        { tag: "adjacent-once", whyWrong: "This output removes only the pairs that are adjacent in the ORIGINAL string, in one pass. After a pair goes, its neighbours become adjacent and may form a new pair; the stack catches those.", code: mut("onePass") },
        { tag: "dedup-keeps-only-unique", whyWrong: "This output deletes every character that occurs more than once anywhere. Only ADJACENT equal pairs are removed.", code: mut("allRepeated") },
        { tag: "adjacent-collapse-confused", whyWrong: "This output collapses a run of equal characters to one instead of cancelling them in pairs. Two equal neighbours both disappear.", code: mut("collapse") },
      ],
      explain: (answer) => `The stack always holds the reduced prefix; each character either cancels the top or is pushed. Output: ${answer}`,
    };
  },
};
