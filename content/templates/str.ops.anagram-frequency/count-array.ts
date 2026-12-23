/**
 * Output questions on 26-slot letter counts: two words are anagrams when every count matches; the first
 * non-repeating letter is found by scanning the WORD (not the alphabet); the most frequent letter is picked
 * scanning a..z with > (the earliest letter wins ties).
 * Wrong options are executed mutations: comparing only the sets of letters, comparing only the lengths,
 * comparing position by position, scanning the alphabet for the first unique letter, and >= for ties.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "setOnly" | "lengthOnly" | "positional" | "alphaScan" | "tieGe";
type P = { a: string; b: string };

function program(lang: Lang, p: P, m: Mut): string {
  const ge = m === "tieGe" ? ">=" : ">";
  if (lang === "python") {
    const ana = m === "setOnly" ? "set(a) == set(b)" : m === "lengthOnly" ? "len(a) == len(b)" : m === "positional" ? "a == b" : "ca == cb";
    const first = m === "alphaScan"
      ? ["first = next((chr(97 + k) for k in range(26) if ca[k] == 1), '-')"]
      : ["first = next((ch for ch in a if ca[ord(ch) - 97] == 1), '-')"];
    return [
      `a, b = "${p.a}", "${p.b}"`,
      "ca, cb = [0] * 26, [0] * 26",
      "for ch in a:",
      "    ca[ord(ch) - 97] += 1",
      "for ch in b:",
      "    cb[ord(ch) - 97] += 1",
      `anagram = ${ana}`,
      ...first,
      "best = 0",
      "for k in range(26):",
      `    if ca[k] ${ge} ca[best]:`,
      "        best = k",
      'print(anagram, first, chr(97 + best) + str(ca[best]))',
    ].join("\n");
  }
  const java = lang === "java";
  const at = (s: string, i: string) => (java ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const len = (s: string) => (java ? `${s}.length()` : `${s}.size()`);
  const anaJava = m === "setOnly" ? "sameSet(ca, cb)" : m === "lengthOnly" ? `${len("a")} == ${len("b")}` : m === "positional" ? (java ? "a.equals(b)" : "a == b") : (java ? "Arrays.equals(ca, cb)" : "ca == cb");
  const firstLines = m === "alphaScan"
    ? [`for (int k = 0; k < 26; k++) if (ca[k] == 1) { first = ${java ? '"" + (char) (97 + k)' : "std::string(1, static_cast<char>(97 + k))"}; break; }`]
    : [`for (int i = 0; i < ${java ? "a.length()" : "(int) a.size()"}; i++) if (ca[${at("a", "i")} - 'a'] == 1) { first = ${java ? '"" + a.charAt(i)' : "std::string(1, a[i])"}; break; }`];
  const helper = m === "setOnly"
    ? (java ? "    static boolean sameSet(int[] x, int[] y) { for (int k = 0; k < 26; k++) if ((x[k] > 0) != (y[k] > 0)) return false; return true; }" : "bool sameSet(const std::vector<int> &x, const std::vector<int> &y) { for (int k = 0; k < 26; k++) if ((x[k] > 0) != (y[k] > 0)) return false; return true; }")
    : "";
  const lines = [
    java ? `String a = "${p.a}", b = "${p.b}";` : `std::string a = "${p.a}", b = "${p.b}";`,
    java ? "int[] ca = new int[26], cb = new int[26];" : "std::vector<int> ca(26, 0), cb(26, 0);",
    java ? "for (char ch : a.toCharArray()) ca[ch - 'a']++;" : "for (char ch : a) ca[ch - 'a']++;",
    java ? "for (char ch : b.toCharArray()) cb[ch - 'a']++;" : "for (char ch : b) cb[ch - 'a']++;",
    `${java ? "boolean" : "bool"} anagram = ${anaJava};`,
    java ? 'String first = "-";' : 'std::string first = "-";',
    ...firstLines,
    "int best = 0;",
    `for (int k = 0; k < 26; k++) if (ca[k] ${ge} ca[best]) best = k;`,
    java ? 'System.out.println(anagram + " " + first + " " + (char) (97 + best) + ca[best]);' : 'std::cout << std::boolalpha << anagram << " " << first << " " << static_cast<char>(97 + best) << ca[best] << std::endl;',
  ];
  return java ? javaProg(lines, helper, "import java.util.Arrays;") : cppProg(lines, helper, "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-anagram-counts",
  version: "1",
  nodeIds: ["str.ops.anagram-frequency"],
  type: "output",
  subconcepts: ["char-count-array", "anagram-check", "first-non-repeating", "most-frequent-char"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 9001);
    const difficulty = difficultyOf(seed);
    // built so every distractor can differ: two letters tie for most frequent (L1 < L2, twice each), and the
    // first unique letter by position (U1) is not the alphabetically first unique one (U2 < U1)
    const [w, x, y, z] = r.shuffle([..."abcdeghkmnprst"]).slice(0, 4).sort();
    const L1 = w, L2 = y, U2 = x, U1 = z;
    const extra = difficulty === "easy" ? [] : r.shuffle([L1, L2]).slice(0, 1).flatMap((c) => (difficulty === "exam_plus" ? [] : [c]));
    const tail = r.shuffle([L1, L1, L2, L2, U2, ...extra.map(() => L1).concat(extra.map(() => L2))]);
    const a = [U1, ...tail].join("");
    let b: string;
    if (r.chance(0.5)) b = r.shuffle([...a]).join("");
    else b = r.shuffle([...a.replace(L2, L1)]).join(""); // same letters, different counts
    if (a === b) return null;
    // simulate every variant so that each instance has at least three distinct wrong outputs
    const cnt = (w: string) => { const c = Array(26).fill(0); for (const ch of w) c[ch.charCodeAt(0) - 97]++; return c; };
    const ca = cnt(a), cb = cnt(b);
    const sim = (m: Mut) => {
      const ana = m === "setOnly" ? ca.every((x, k) => (x > 0) === (cb[k] > 0)) : m === "lengthOnly" ? a.length === b.length : m === "positional" ? a === b : ca.every((x, k) => x === cb[k]);
      const first = m === "alphaScan" ? (ca.findIndex((x) => x === 1) >= 0 ? String.fromCharCode(97 + ca.findIndex((x) => x === 1)) : "-") : ([...a].find((ch) => ca[ch.charCodeAt(0) - 97] === 1) ?? "-");
      let best = 0;
      for (let k = 0; k < 26; k++) if (m === "tieGe" ? ca[k] >= ca[best] : ca[k] > ca[best]) best = k;
      return `${ana} ${first} ${String.fromCharCode(97 + best)}${ca[best]}`;
    };
    const truth = sim(null);
    if (new Set((["setOnly", "lengthOnly", "positional", "alphaScan", "tieGe"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { a, b };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["ca[ord(ch) - 97] += 1", "char-count-array"], ["ca[ch - 'a']++", "char-count-array"], ["anagram =", "anagram-check"], ["== 1", "first-non-repeating"], ["ca[best]", "most-frequent-char"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `a = "${a}", b = "${b}". Using 26-slot letter counts, the program prints whether a and b are anagrams, the first letter of a that occurs exactly once in a ("-" if none), and the most frequent letter of a with its count (scanning a..z, the earlier letter wins a tie). What is printed?`,
      difficulty,
      watchedVars: ["ca", "cb", "best"],
      code,
      lineTags,
      mutations: [
        { tag: "anagram-set-only", whyWrong: "This verdict compares only WHICH letters appear. Anagrams need every letter to appear the same number of times.", code: mut("setOnly") },
        { tag: "anagram-length-only", whyWrong: "This verdict compares only the lengths. Equal length is necessary but not enough.", code: mut("lengthOnly") },
        { tag: "anagram-order-matters", whyWrong: "This verdict compares the words position by position. Anagrams may arrange the same letters in any order.", code: mut("positional") },
        { tag: "first-unique-scan-wrong", whyWrong: "This output scans the alphabet for a count of 1, giving the alphabetically first unique letter. The FIRST non-repeating letter is found by scanning the word itself.", code: mut("alphaScan") },
        { tag: "tie-break-wrong", whyWrong: "This output uses >= while scanning a..z, so a later letter with the same count wins the tie. With > the earliest letter is kept.", code: mut("tieGe") },
      ],
      explain: (answer) => `Counting each letter of a and b into 26 slots answers all three questions: equal count arrays mean anagrams; the word is then scanned for the first letter with count 1; the scan over a..z with > keeps the earliest of the most frequent letters. Output: ${answer}`,
    };
  },
};
