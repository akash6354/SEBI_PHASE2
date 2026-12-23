/**
 * Output questions on a phrase palindrome check and word reversal. The phrase is cleaned (letters/digits only,
 * lower-cased), then two pointers walk inwards counting comparisons; the program prints the verdict, the number
 * of comparisons, whether the RAW phrase equals its reverse, and the words in reverse order.
 * Wrong options are executed mutations: case kept while cleaning, spaces/punctuation kept, and the whole
 * phrase reversed character by character instead of word by word.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "caseKept" | "punctKept" | "charsReversed";
type P = { s: string };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const keep = m === "punctKept" ? "True" : "ch.isalnum()";
    const low = m === "caseKept" ? "ch" : "ch.lower()";
    return [
      `s = "${p.s}"`,
      `t = [${low} for ch in s if ${keep}]`,
      "i, j, cmp, ok = 0, len(t) - 1, 0, True",
      "while i < j:",
      "    cmp += 1",
      "    if t[i] != t[j]:",
      "        ok = False",
      "        break",
      "    i, j = i + 1, j - 1",
      `words = ${m === "charsReversed" ? "s[::-1]" : '" ".join(reversed(s.split()))'}`,
      "print(ok, cmp, s == s[::-1], words)",
    ].join("\n");
  }
  const java = lang === "java";
  if (java) {
    return javaProg([
      `String s = "${p.s}";`,
      "StringBuilder t = new StringBuilder();",
      `for (char ch : s.toCharArray()) if (${m === "punctKept" ? "true" : "Character.isLetterOrDigit(ch)"}) t.append(${m === "caseKept" ? "ch" : "Character.toLowerCase(ch)"});`,
      "int i = 0, j = t.length() - 1, cmp = 0;",
      "boolean ok = true;",
      "while (i < j) { cmp++; if (t.charAt(i) != t.charAt(j)) { ok = false; break; } i++; j--; }",
      "boolean raw = new StringBuilder(s).reverse().toString().equals(s);",
      "String[] parts = s.trim().split(\" +\");",
      "StringBuilder w = new StringBuilder();",
      m === "charsReversed" ? "w.append(new StringBuilder(s).reverse());" : 'for (int k = parts.length - 1; k >= 0; k--) w.append(parts[k]).append(k > 0 ? " " : "");',
      'System.out.println(ok + " " + cmp + " " + raw + " " + w);',
    ]);
  }
  return cppProg([
    `std::string s = "${p.s}";`,
    "std::string t;",
    `for (unsigned char ch : s) if (${m === "punctKept" ? "true" : "std::isalnum(ch)"}) t += static_cast<char>(${m === "caseKept" ? "ch" : "std::tolower(ch)"});`,
    "int i = 0, j = static_cast<int>(t.size()) - 1, cmp = 0;",
    "bool ok = true;",
    "while (i < j) { cmp++; if (t[i] != t[j]) { ok = false; break; } i++; j--; }",
    "bool raw = s == std::string(s.rbegin(), s.rend());",
    "std::istringstream in(s);",
    "std::vector<std::string> parts;",
    "for (std::string x; in >> x;) parts.push_back(x);",
    "std::string w;",
    m === "charsReversed" ? "w = std::string(s.rbegin(), s.rend());" : 'for (int k = static_cast<int>(parts.size()) - 1; k >= 0; k--) w += parts[k] + (k > 0 ? " " : "");',
    'std::cout << std::boolalpha << ok << " " << cmp << " " << raw << " " << w << std::endl;',
  ], "", "#include <cctype>\n#include <iostream>\n#include <sstream>\n#include <string>\n#include <vector>");
}

const PHRASES = ["Never odd or even", "Step on no pets", "Was it a car or a cat I saw", "No lemon, no melon", "Top spot", "Race car", "Taco cat", "Live not on evil", "Draw, o coward", "Red rum, sir, is murder", "Nurses run", "Stack cats"];

export const template: Template = {
  id: "tpl-clean-palindrome",
  version: "1",
  nodeIds: ["str.ops.reverse-palindrome"],
  type: "output",
  subconcepts: ["palindrome-two-pointer", "palindrome-ignore-case-nonalnum", "reverse-words"],
  languages: LANGS3,
  seeds: 90, // about half the seeds separate all three mutants
  generate(seed) {
    const r = prng(seed + 2129);
    const difficulty = difficultyOf(seed);
    // vary the capitals inside the phrase; the first letter stays upper-case and the last lower-case, so keeping
    // case fails at the first comparison while keeping spaces/punctuation fails later
    const words = r.pick(PHRASES).split(" ");
    const s = words.map((w, i) => (i > 0 && i < words.length - 1 && r.chance(0.4) ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["isalnum", "palindrome-ignore-case-nonalnum"], ["isLetterOrDigit", "palindrome-ignore-case-nonalnum"], ["while i < j", "palindrome-two-pointer"], ["while (i < j)", "palindrome-two-pointer"], ["reversed(s.split())", "reverse-words"], ["parts[k]", "reverse-words"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `s = "${s}". The program keeps only letters and digits, lower-cases them, and checks for a palindrome with two pointers, counting comparisons. It prints that verdict, the comparison count, whether the raw s equals its reverse, and the words of s in reverse order. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "cmp"],
      code,
      lineTags,
      mutations: [
        { tag: "palindrome-case-kept", whyWrong: "This output keeps upper-case letters while cleaning, so the first comparison already fails (e.g. 'N' vs 'n'). The cleaned text is lower-cased first.", code: mut("caseKept") },
        { tag: "palindrome-raw-compare", whyWrong: "This output keeps spaces and punctuation in the comparison, which shifts the pointers out of step. They are removed before the check.", code: mut("punctKept") },
        { tag: "reverse-words-vs-chars", whyWrong: "This output reverses the characters of the whole phrase. Only the ORDER of the words is reversed; each word keeps its spelling.", code: mut("charsReversed") },
      ],
      explain: (answer) => `The cleaned text "${[...s].filter((c) => /[a-z0-9]/i.test(c)).join("").toLowerCase()}" reads the same both ways, so the pointers meet after ${Math.floor([...s].filter((c) => /[a-z0-9]/i.test(c)).length / 2)} comparisons. The raw text differs from its reverse because of capitals, spaces and punctuation. Output: ${answer}`,
    };
  },
};
