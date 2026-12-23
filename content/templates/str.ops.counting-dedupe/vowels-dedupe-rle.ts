/**
 * Output questions on counting and de-duplicating. For a phrase: vowels counted case-insensitively and words
 * counted as starts of non-space runs (extra spaces don't matter). For a word: duplicates removed keeping each
 * character's FIRST occurrence, and run-length encoding written as character then count (counts of 1 kept).
 * Wrong options are executed mutations: only lower-case vowels counted, words counted as spaces + 1, every
 * repeated character dropped, counts of 1 omitted, and the final run forgotten.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "lowerOnly" | "spacesPlusOne" | "onlyUnique" | "omitOnes" | "lastRun";
type P = { ph: string; w: string };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const vow = m === "lowerOnly" ? "ch in 'aeiou'" : "ch.lower() in 'aeiou'";
    const words = m === "spacesPlusOne" ? "ph.count(' ') + 1" : "sum(1 for i, ch in enumerate(ph) if ch != ' ' and (i == 0 or ph[i - 1] == ' '))";
    const dedup = m === "onlyUnique" ? "\"\".join(ch for ch in w if w.count(ch) == 1)" : "\"\".join(ch for i, ch in enumerate(w) if ch not in w[:i])";
    return [
      `ph, w = "${p.ph}", "${p.w}"`,
      `vowels = sum(1 for ch in ph if ${vow})`,
      `words = ${words}`,
      `dedup = ${dedup}`,
      'rle, run = "", 1',
      "for i in range(1, len(w) + 1):",
      "    if i < len(w) and w[i] == w[i - 1]:",
      "        run += 1",
      "    else:",
      ...(m === "lastRun" ? ["        if i < len(w):", "            rle += w[i - 1] + str(run)"] : [`        rle += w[i - 1] + ${m === "omitOnes" ? '(str(run) if run > 1 else "")' : "str(run)"}`]),
      "        run = 1",
      'print(f"v={vowels} w={words} dedup={dedup} rle={rle}")',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const L = (s: string) => (java ? `${s}.length()` : `(int) ${s}.size()`);
  const isV = (c: string) => (java ? `"aeiou".indexOf(${m === "lowerOnly" ? c : `Character.toLowerCase(${c})`}) >= 0` : `std::string("aeiou").find(${m === "lowerOnly" ? c : `static_cast<char>(std::tolower(static_cast<unsigned char>(${c})))`}) != std::string::npos`);
  const count = (c: string) => (java ? `(w.length() - w.replace(String.valueOf(${c}), "").length())` : `std::count(w.begin(), w.end(), ${c})`);
  const append = (sb: string, c: string) => (java ? `${sb}.append(${c})` : `${sb} += ${c}`);
  const num = (x: string) => (java ? x : `std::to_string(${x})`);
  const rleTake = m === "omitOnes" ? `${append("rle", at("w", "i - 1"))}; if (run > 1) ${append("rle", num("run"))};` : `${append("rle", at("w", "i - 1"))}; ${append("rle", num("run"))};`;
  const lines = [
    java ? `String ph = "${p.ph}", w = "${p.w}";` : `std::string ph = "${p.ph}", w = "${p.w}";`,
    "int vowels = 0, words = 0;",
    `for (int i = 0; i < ${L("ph")}; i++) if (${isV(at("ph", "i"))}) vowels++;`,
    m === "spacesPlusOne"
      ? `for (int i = 0; i < ${L("ph")}; i++) if (${at("ph", "i")} == ' ') words++; words++;`
      : `for (int i = 0; i < ${L("ph")}; i++) if (${at("ph", "i")} != ' ' && (i == 0 || ${at("ph", "i - 1")} == ' ')) words++;`,
    java ? "StringBuilder dedup = new StringBuilder(), rle = new StringBuilder();" : "std::string dedup, rle;",
    m === "onlyUnique"
      ? `for (int i = 0; i < ${L("w")}; i++) if (${count(at("w", "i"))} == 1) ${append("dedup", at("w", "i"))};`
      : `for (int i = 0; i < ${L("w")}; i++) if (${java ? "w.substring(0, i).indexOf(w.charAt(i)) < 0" : "w.substr(0, i).find(w[i]) == std::string::npos"}) ${append("dedup", at("w", "i"))};`,
    "int run = 1;",
    `for (int i = 1; i <= ${L("w")}; i++) { if (i < ${L("w")} && ${at("w", "i")} == ${at("w", "i - 1")}) run++; else { ${m === "lastRun" ? `if (i < ${L("w")}) { ${rleTake} }` : rleTake} run = 1; } }`,
    java ? 'System.out.println("v=" + vowels + " w=" + words + " dedup=" + dedup + " rle=" + rle);' : 'std::cout << "v=" << vowels << " w=" << words << " dedup=" << dedup << " rle=" << rle << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <cctype>\n#include <iostream>\n#include <string>");
}

const WORDS = ["aaabccdaa", "bookkeeper", "aabbbcab", "mississippi", "zzzyzxx", "abbcccdddd", "letter", "baaab", "xxyxxz", "committee"];
const PHRASES = ["An idea  Of order", "Every   Ox eats", "Quiet Is   useful", "Under the  Old arch", "  Ice and Ash", "Open AI ideas"];

export const template: Template = {
  id: "tpl-vowels-dedupe-rle",
  version: "1",
  nodeIds: ["str.ops.counting-dedupe"],
  type: "output",
  subconcepts: ["count-vowels", "count-words", "remove-duplicate-chars", "compress-runs"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7457);
    const difficulty = difficultyOf(seed);
    const p: P = { ph: r.pick(PHRASES), w: r.pick(WORDS) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["aeiou", "count-vowels"], ["== ' '", "count-words"], ["not in w[:i]", "remove-duplicate-chars"], ["substring(0, i)", "remove-duplicate-chars"], ["substr(0, i)", "remove-duplicate-chars"], ["run += 1", "compress-runs"], ["run++", "compress-runs"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `ph = "${p.ph}" and w = "${p.w}". The program counts vowels in ph (either case) and words in ph (runs of non-space characters), removes repeated characters from w keeping each first occurrence, and run-length encodes w as character followed by count. What is printed?`,
      difficulty,
      watchedVars: ["vowels", "words", "dedup", "rle"],
      code,
      lineTags,
      mutations: [
        { tag: "vowel-case-ignored", whyWrong: "This count misses the capital vowels. The check lower-cases each character first, so 'A' and 'O' count too.", code: mut("lowerOnly") },
        { tag: "word-count-spaces", whyWrong: "This count is spaces + 1, which over-counts when spaces repeat or lead. A word starts where a non-space follows a space (or the start).", code: mut("spacesPlusOne") },
        { tag: "dedup-keeps-only-unique", whyWrong: "This output deletes every character that repeats. Removing duplicates keeps the FIRST occurrence of each character.", code: mut("onlyUnique") },
        { tag: "rle-ones-omitted", whyWrong: "This encoding drops counts of 1. The encoder writes a count after every run, including single characters.", code: mut("omitOnes") },
        { tag: "rle-last-run", whyWrong: "This encoding forgets the final run. The loop runs to i == len(w) so the last run is written too.", code: mut("lastRun") },
      ],
      explain: (answer) => `Vowels are tested after lower-casing; a word starts at a non-space after a space or the beginning; dedup keeps a character only if it has not appeared before; RLE writes each run's character then its length. Output: ${answer}`,
    };
  },
};
