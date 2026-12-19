/**
 * Output questions on language map semantics (C++ unordered_map, Java HashMap, Python dict): count words with
 * a map, look up a word that is not present, then print the map size, the looked-up value and one word's count.
 * The trap differs by language and is the point of the question:
 *   C++ — reading cnt["missing"] with operator[] INSERTS the key with value 0, so the size grows;
 *   Java — getOrDefault does not insert; Python — dict.get does not insert.
 * C has no standard map, so this template covers C++, Java and Python.
 * Wrong options are executed mutations: the opposite insertion behaviour for the lookup, counts that restart
 * at 1 instead of accumulating, and the size taken as the number of words (as if keys could repeat).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { words: string[]; probe: string; miss: string };
type Mut = null | "insertFlip" | "restart" | "sizeWords";

function cpp(p: P, mut: Mut): string {
  const look = mut === "insertFlip"
    ? `    int miss = cnt.count("${p.miss}") ? cnt.at("${p.miss}") : 0;`
    : `    int miss = cnt["${p.miss}"];`;
  return [
    "#include <iostream>",
    "#include <string>",
    "#include <unordered_map>",
    "#include <vector>",
    "int main() {",
    `    std::vector<std::string> words = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
    "    std::unordered_map<std::string, int> cnt;",
    `    for (const std::string &w : words) ${mut === "restart" ? "cnt[w] = 1;" : "cnt[w]++;"}`,
    look,
    `    std::cout << "size=" << ${mut === "sizeWords" ? "words.size()" : "cnt.size()"} << " miss=" << miss << " ${p.probe}=" << cnt.at("${p.probe}") << std::endl;`,
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P, mut: Mut): string {
  const look = mut === "insertFlip"
    ? [`        cnt.putIfAbsent("${p.miss}", 0);`, `        int miss = cnt.get("${p.miss}");`]
    : [`        int miss = cnt.getOrDefault("${p.miss}", 0);`];
  return [
    "import java.util.*;",
    "public class Main {",
    "    public static void main(String[] args) {",
    `        String[] words = {${p.words.map((w) => `"${w}"`).join(", ")}};`,
    "        Map<String, Integer> cnt = new HashMap<>();",
    `        for (String w : words) ${mut === "restart" ? "cnt.put(w, 1);" : "cnt.put(w, cnt.getOrDefault(w, 0) + 1);"}`,
    ...look,
    `        System.out.println("size=" + ${mut === "sizeWords" ? "words.length" : "cnt.size()"} + " miss=" + miss + " ${p.probe}=" + cnt.get("${p.probe}"));`,
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  return [
    `words = [${p.words.map((w) => `"${w}"`).join(", ")}]`,
    "cnt = {}",
    "for w in words:",
    mut === "restart" ? "    cnt[w] = 1" : "    cnt[w] = cnt.get(w, 0) + 1",
    mut === "insertFlip" ? `miss = cnt.setdefault("${p.miss}", 0)` : `miss = cnt.get("${p.miss}", 0)`,
    `print(f"size={${mut === "sizeWords" ? "len(words)" : "len(cnt)"}} miss={miss} ${p.probe}={cnt['${p.probe}']}")`,
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : lang === "java" ? java(p, mut) : cpp(p, mut);
}

const LANGS: Lang[] = ["cpp", "java", "python"];
const VOCAB = ["buy", "sell", "hold", "bond", "fund", "risk", "gold", "loan", "cash", "debt", "rate", "tax"];

export const template: Template = {
  id: "tpl-map-semantics",
  version: "1",
  nodeIds: ["ds.hash.lang-maps"],
  type: "output",
  subconcepts: ["cpp-unordered-map", "java-hashmap-hashset", "python-dict-set", "missing-key-behaviour"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7171);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 6, medium: 7, hard: 8, exam_plus: 9 }[difficulty];
    const kinds = { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty];
    const pool = r.shuffle(VOCAB);
    const chosen = pool.slice(0, kinds), miss = pool[kinds];
    const words = [...chosen, ...Array.from({ length: n - kinds }, () => r.pick(chosen))];
    const shuffled = r.shuffle(words);
    const counts = new Map<string, number>();
    for (const w of shuffled) counts.set(w, (counts.get(w) ?? 0) + 1);
    const probe = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    if ((counts.get(probe) ?? 0) < 2) return null;
    const p: P = { words: shuffled, probe, miss };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [[`cnt["${miss}"]`, "cpp-unordered-map"], ["getOrDefault(\"" + miss, "java-hashmap-hashset"], [`cnt.get("${miss}"`, "python-dict-set"], ["miss", "missing-key-behaviour"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `The words ${shuffled.join(", ")} are counted with a hash map. The program then looks up "${miss}" (not in the list) and prints the map's size, that lookup, and the count of "${probe}". What is printed?`,
      difficulty,
      watchedVars: ["cnt", "miss"],
      code,
      lineTags,
      mutations: [
        { tag: "missing-key-insert-ignored", whyWrong: `This output gets the insertion behaviour of the lookup backwards. In C++, cnt["${miss}"] inserts the key with value 0, so the size grows by one; Java's getOrDefault and Python's dict.get only read and never insert.`, code: mut("insertFlip") },
        { tag: "map-duplicate-key", whyWrong: "This output resets each count to 1 instead of adding to it. A repeated key updates its existing entry, so counts accumulate.", code: mut("restart") },
        { tag: "map-duplicate-key", whyWrong: "This output reports the number of words as the map size. A map holds each distinct key once, so its size is the number of distinct words (plus any key a lookup inserted).", code: mut("sizeWords") },
      ],
      explain: (answer) => `The map ends with one entry per distinct word, each count adding up its repeats. The lookup of "${miss}" returns 0 in every language, but only C++'s operator[] also inserts it, which adds one to the size. Output: ${answer}`,
    };
  },
};
