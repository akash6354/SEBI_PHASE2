/**
 * Output questions on character arithmetic. A lowercase word is Caesar-shifted by k with wrap-around
 * ((c - 'a' + k) % 26 + 'a'), upper-cased by subtracting 32, and the digits of a code string are summed
 * via c - '0'. Wrong options are the same program with one executed mistake: no % 26 wrap (letters run
 * past 'z' into '{', '|', ...; k ≤ 4 keeps that printable), the character code used as the digit value,
 * a case offset of 26 instead of 32, and the shift applied in the wrong direction.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "noWrap" | "codeAsDigit" | "backward" | "upperOff";
type P = { w: string; k: number; d: string };

function program(lang: Lang, p: P, m: Mut): string {
  const shift = m === "noWrap" ? "(c - 'a' + K)" : m === "backward" ? "((c - 'a' - K) % 26 + 26) % 26" : "(c - 'a' + K) % 26";
  const up = m === "upperOff" ? "c - 26" : "c - 32";
  const dig = m === "codeAsDigit" ? "c" : "c - '0'";
  if (lang === "python") {
    const pshift = m === "noWrap" ? "(ord(c) - 97 + K)" : m === "backward" ? "(ord(c) - 97 - K) % 26" : "(ord(c) - 97 + K) % 26";
    return [
      `w, K, d = "${p.w}", ${p.k}, "${p.d}"`,
      `enc = "".join(chr(${pshift} + 97) for c in w)`,
      `up = "".join(chr(ord(c) - ${m === "upperOff" ? 26 : 32}) for c in w)`,
      `total = sum(${m === "codeAsDigit" ? "ord(c)" : "ord(c) - ord('0')"} for c in d)`,
      'print(enc, up, total)',
    ].join("\n");
  }
  if (lang === "java") {
    return javaProg([
      `String w = "${p.w}", d = "${p.d}";`,
      `int K = ${p.k};`,
      "StringBuilder enc = new StringBuilder(), up = new StringBuilder();",
      `for (char c : w.toCharArray()) enc.append((char) (${shift} + 'a'));`,
      `for (char c : w.toCharArray()) up.append((char) (${up}));`,
      "int total = 0;",
      `for (char c : d.toCharArray()) total += ${dig};`,
      'System.out.println(enc + " " + up + " " + total);',
    ]);
  }
  return cppProg([
    `std::string w = "${p.w}", d = "${p.d}";`,
    `int K = ${p.k};`,
    "std::string enc, up;",
    `for (char c : w) enc += static_cast<char>(${shift} + 'a');`,
    `for (char c : w) up += static_cast<char>(${up});`,
    "int total = 0;",
    `for (char c : d) total += ${dig};`,
    'std::cout << enc << " " << up << " " << total << std::endl;',
  ], "", "#include <iostream>\n#include <string>");
}

const WORDS = ["zebra", "query", "wax", "yolk", "vivid", "jazz", "oxygen", "xray", "puzzle", "waltz", "lynx", "fuzzy", "quartz", "sky", "twixt", "joy"];

export const template: Template = {
  id: "tpl-caesar-digits",
  version: "1",
  nodeIds: ["str.ops.char-arith"],
  type: "output",
  subconcepts: ["caesar-shift-mod-26", "case-offset-32", "char-to-digit", "ord-chr"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7301);
    const difficulty = difficultyOf(seed);
    const w = r.pick(WORDS);
    // k ≤ 4 keeps the no-wrap mutant printable ('z' + 4 = '~')
    const k = { easy: 1, medium: r.int(2, 3), hard: r.int(3, 4), exam_plus: 4 }[difficulty];
    if (![...w].some((c) => c.charCodeAt(0) + k > 122)) return null; // the wrap must matter
    const d = Array.from({ length: { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty] }, () => r.int(0, 9)).join("");
    const p: P = { w, k, d };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["% 26", "caesar-shift-mod-26"], ["- 32", "case-offset-32"], ["- '0'", "char-to-digit"], ["ord(c) - 97", "ord-chr"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `The word "${w}" is Caesar-shifted forward by ${k} with wrap-around, upper-cased by subtracting 32 from each character code, and the digits of "${d}" are summed. What is printed?`,
      difficulty,
      watchedVars: ["enc", "up", "total"],
      code,
      lineTags,
      mutations: [
        { tag: "caesar-no-wrap", whyWrong: `This output drops the % 26, so letters near the end of the alphabet run past 'z' into punctuation. Shifting by ${k} must wrap round to 'a'.`, code: mut("noWrap") },
        { tag: "char-code-as-digit", whyWrong: "This total adds the character codes ('0' is 48). A digit's value is c - '0'.", code: mut("codeAsDigit") },
        { tag: "caesar-shift-direction", whyWrong: `This output shifts each letter backward by ${k}. The shift here is forward: (c - 'a' + ${k}) % 26.`, code: mut("backward") },
        { tag: "case-offset-wrong", whyWrong: "This output subtracts 26 (the alphabet length) instead of 32. Upper- and lower-case letters are exactly 32 apart in ASCII ('a' = 97, 'A' = 65).", code: mut("upperOff") },
      ],
      explain: (answer) => `Each letter's position is c - 'a'; adding ${k} and taking % 26 wraps past 'z' back to 'a'. Subtracting 32 turns a lowercase ASCII letter into its uppercase form. A digit character's value is c - '0'. Output: ${answer}`,
    };
  },
};
