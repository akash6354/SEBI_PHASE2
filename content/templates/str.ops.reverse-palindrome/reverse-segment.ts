/**
 * Output questions on reversing part of a character buffer in place with two pointers: swap s[i] and s[j] while
 * i < j, moving inwards. The program reverses s[a..b] (inclusive) and then the whole buffer, printing both
 * results and the number of swaps. Wrong options are executed mutations: the loop running while i <= j (an extra
 * self-swap counted), the right pointer starting one past the segment (b + 1), and swapping all the way across
 * (i < len) which reverses twice and restores the original.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "le" | "endPlusOne" | "fullSweep";
type P = { s: string; a: number; b: number };

function program(lang: Lang, p: P, m: Mut): string {
  const cond = m === "le" ? "i <= j" : "i < j";
  const jb = m === "endPlusOne" ? `${p.b + 1}` : `${p.b}`;
  if (lang === "python") {
    const rev = (lo: string, hi: string) => (m === "fullSweep"
      ? [`i, j = ${lo}, ${hi}`, `while i <= ${hi}:`, "    c[i], c[j] = c[j], c[i]", "    swaps += 1", "    i, j = i + 1, j - 1"]
      : [`i, j = ${lo}, ${hi}`, `while ${cond}:`, "    c[i], c[j] = c[j], c[i]", "    swaps += 1", "    i, j = i + 1, j - 1"]);
    return [`c, swaps = list("${p.s}"), 0`, ...rev(`${p.a}`, jb), 'part = "".join(c)', ...rev("0", `${p.s.length - 1}`), 'print(part, "".join(c), swaps)'].join("\n");
  }
  const java = lang === "java";
  const rev = (lo: string, hi: string) => `for (int i = ${lo}, j = ${hi}; ${m === "fullSweep" ? `i <= ${hi}` : cond}; i++, j--) { char t = c[i]; c[i] = c[j]; c[j] = t; swaps++; }`;
  const lines = [
    java ? `char[] c = "${p.s}".toCharArray();` : `std::string c = "${p.s}";`,
    "int swaps = 0;",
    rev(`${p.a}`, jb),
    java ? "String part = new String(c);" : "std::string part = c;",
    rev("0", `${p.s.length - 1}`),
    java ? 'System.out.println(part + " " + new String(c) + " " + swaps);' : 'std::cout << part << " " << c << " " << swaps << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-reverse-segment",
  version: "1",
  nodeIds: ["str.ops.reverse-palindrome"],
  type: "output",
  subconcepts: ["reverse-string", "palindrome-two-pointer"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5113);
    const difficulty = difficultyOf(seed);
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const s = r.shuffle([..."abcdefghkmnpqrst"]).slice(0, n).join("");
    const a = r.int(0, n - 4), b = r.int(a + 2, n - 2); // b + 1 stays inside the buffer
    if ((b - a) % 2 === 1 && r.chance(0.5)) return null; // favour odd-length segments, where <= adds a self-swap
    const p: P = { s, a, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["i < j", "palindrome-two-pointer"], ["c[i], c[j] = c[j], c[i]", "reverse-string"], ["char t = c[i]", "reverse-string"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `The buffer "${s}" is reversed in place with two pointers (swap while i < j): first the segment from index ${a} to ${b} inclusive, then the whole buffer. The program prints the buffer after each reversal and the total number of swaps. What is printed?`,
      difficulty,
      watchedVars: ["i", "j", "c", "swaps"],
      code,
      lineTags,
      mutations: [
        { tag: "palindrome-one-end", whyWrong: "This output keeps swapping while i <= j, counting a useless swap of the middle element with itself in odd-length ranges.", code: mut("le") },
        { tag: "off-by-one-bound", whyWrong: `This output starts the right pointer at ${b + 1}. The segment ${a}..${b} is inclusive, so j starts at ${b}.`, code: mut("endPlusOne") },
        { tag: "reverse-twice", whyWrong: "This output keeps swapping until i reaches the right end, so every pair is swapped twice and the text comes back unchanged. Stop when the pointers meet.", code: mut("fullSweep") },
      ],
      explain: (answer) => `Each swap fixes one pair from the outside in; a range of length L needs ⌊L/2⌋ swaps. Output: ${answer}`,
    };
  },
};
