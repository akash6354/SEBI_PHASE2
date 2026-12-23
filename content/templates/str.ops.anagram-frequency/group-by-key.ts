/**
 * Output questions on grouping anagrams by a canonical key: the key of a word is its letters sorted; words with
 * the same key go in the same group, groups listed in order of first appearance. The program prints the groups
 * and their count. Wrong options are executed mutations: the key taken as the SET of letters (different counts
 * merged), the key taken as the length only, and the key taken as the first and last letters.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "setKey" | "lengthKey" | "endsKey";
type P = { words: string[] };

function program(lang: Lang, p: P, m: Mut): string {
  if (lang === "python") {
    const key = m === "setKey" ? '"".join(sorted(set(w)))' : m === "lengthKey" ? "len(w)" : m === "endsKey" ? "w[0] + w[-1]" : '"".join(sorted(w))';
    return [`words = [${p.words.map((w) => `"${w}"`).join(", ")}]`, "groups = {}", "for w in words:", `    groups.setdefault(${key}, []).append(w)`, 'print(" | ".join(",".join(g) for g in groups.values()), len(groups))'].join("\n");
  }
  const java = lang === "java";
  const key = java
    ? (m === "setKey" ? "w.chars().distinct().sorted().collect(StringBuilder::new, StringBuilder::appendCodePoint, StringBuilder::append).toString()" : m === "lengthKey" ? "String.valueOf(w.length())" : m === "endsKey" ? '"" + w.charAt(0) + w.charAt(w.length() - 1)' : "sortedKey(w)")
    : (m === "setKey" ? "setKey(w)" : m === "lengthKey" ? "std::to_string(w.size())" : m === "endsKey" ? "std::string{w.front(), w.back()}" : "sortedKey(w)");
  const helper = java
    ? "    static String sortedKey(String w) { char[] c = w.toCharArray(); Arrays.sort(c); return new String(c); }"
    : "std::string sortedKey(std::string w) { std::sort(w.begin(), w.end()); return w; }\nstd::string setKey(std::string w) { std::sort(w.begin(), w.end()); w.erase(std::unique(w.begin(), w.end()), w.end()); return w; }";
  const lines = java
    ? [
      `String[] words = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
      "Map<String, List<String>> groups = new LinkedHashMap<>();",
      `for (String w : words) groups.computeIfAbsent(${key}, x -> new ArrayList<>()).add(w);`,
      "StringBuilder s = new StringBuilder();",
      'for (List<String> g : groups.values()) s.append(s.length() > 0 ? " | " : "").append(String.join(",", g));',
      'System.out.println(s + " " + groups.size());',
    ]
    : [
      `std::vector<std::string> words = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
      "std::vector<std::string> keys;",
      "std::vector<std::vector<std::string>> groups;",
      `for (const std::string &w : words) { std::string k = ${key}; std::size_t g = 0; while (g < keys.size() && keys[g] != k) g++; if (g == keys.size()) { keys.push_back(k); groups.push_back({}); } groups[g].push_back(w); }`,
      "std::string s;",
      'for (auto &g : groups) { if (!s.empty()) s += " | "; for (std::size_t q = 0; q < g.size(); q++) s += (q ? "," : "") + g[q]; }',
      'std::cout << s << " " << groups.size() << std::endl;',
    ];
  return java ? javaProg(lines, helper, "import java.util.ArrayList;\nimport java.util.Arrays;\nimport java.util.LinkedHashMap;\nimport java.util.List;\nimport java.util.Map;") : cppProg(lines, helper, "#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-anagram-groups",
  version: "1",
  nodeIds: ["str.ops.anagram-frequency"],
  type: "output",
  subconcepts: ["anagram-check", "char-count-array"],
  languages: LANGS3,
  seeds: 72, // the distinct-mutants filter keeps about two thirds of the seeds
  generate(seed) {
    const r = prng(seed + 7487);
    const difficulty = difficultyOf(seed);
    const families = [["listen", "silent", "enlist"], ["stone", "notes", "tones"], ["evil", "vile", "live"], ["dusty", "study"], ["night", "thing"], ["loop", "pool", "polo"], ["race", "care", "acre"], ["mate", "meat", "team"]];
    const fams = r.shuffle(families).slice(0, { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty]);
    // one pair with the same letters in different counts, so a set-of-letters key wrongly merges it
    const trap = [r.pick(["aab", "aba", "baa"]), r.pick(["abb", "bab", "bba"])];
    const words = r.shuffle([...trap, ...fams.flatMap((f) => r.shuffle(f).slice(0, 2))]);
    const sim = (m: Mut) => {
      const key = (w: string) => (m === "setKey" ? [...new Set(w)].sort().join("") : m === "lengthKey" ? String(w.length) : m === "endsKey" ? w[0] + w[w.length - 1] : [...w].sort().join(""));
      const g = new Map<string, string[]>();
      for (const w of words) g.set(key(w), [...(g.get(key(w)) ?? []), w]);
      return [...g.values()].map((x) => x.join(",")).join(" | ");
    };
    const truth = sim(null);
    if (new Set((["setKey", "lengthKey", "endsKey"] as Mut[]).map(sim).filter((o) => o !== truth)).size < 3) return null;
    const p: P = { words };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["sorted(w)", "anagram-check"], ["sortedKey(w)", "anagram-check"], ["groups", "char-count-array"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Words [${words.join(", ")}] are grouped as anagrams: each word's key is its letters in sorted order, and words with equal keys share a group (groups in order of first appearance). The program prints the groups separated by " | " and the number of groups. What is printed?`,
      difficulty,
      watchedVars: ["groups"],
      code,
      lineTags,
      mutations: [
        { tag: "anagram-set-only", whyWrong: "This output keys words by the SET of their letters, so words with the same letters in different amounts merge. Anagrams need the same count of every letter.", code: mut("setKey") },
        { tag: "anagram-length-only", whyWrong: "This output keys words by length only, so unrelated words of equal length merge.", code: mut("lengthKey") },
        { tag: "anagram-order-matters", whyWrong: "This output keys words by their first and last letters. Anagrams may start and end with any of their letters; only the multiset of letters matters.", code: mut("endsKey") },
      ],
      explain: (answer) => `Sorting the letters gives the same key exactly for anagrams. Output: ${answer}`,
    };
  },
};
