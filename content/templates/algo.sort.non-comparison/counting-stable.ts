/**
 * Output questions on stable counting sort. Records have a key 0..K-1 and a one-letter tag. cnt counts keys and
 * is turned into inclusive prefix sums (cum); records are then placed from the BACK of the input with
 * out[--cnt[key]] = tag, which keeps equal keys in input order. The program prints the tags in sorted order and
 * the cumulative counts. Wrong options: placing from the front (executed: equal keys come out reversed), the
 * prefix-sum step skipped (executed: records collide, empty slots stay '.'), and a modelled belief that equal
 * keys come out ordered by their other data (here, alphabetically by tag).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "forward" | "noPrefix";
type P = { keys: number[]; tags: string; K: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.keys.length;
  if (lang === "python") {
    return [
      `keys, tags, K = [${p.keys.join(", ")}], "${p.tags}", ${p.K}`,
      "cnt = [0] * K",
      "for k in keys:",
      "    cnt[k] += 1",
      ...(m === "noPrefix" ? [] : ["for i in range(1, K):", "    cnt[i] += cnt[i - 1]"]),
      "cum = list(cnt)",
      `out = ["."] * ${n}`,
      `for j in ${m === "forward" ? `range(${n})` : `range(${n - 1}, -1, -1)`}:`,
      "    cnt[keys[j]] -= 1",
      "    out[cnt[keys[j]]] = tags[j]",
      'print("".join(out), "cum=" + ",".join(map(str, cum)))',
    ].join("\n");
  }
  const java = lang === "java";
  const loop = m === "forward" ? `for (int j = 0; j < ${n}; j++)` : `for (int j = ${n} - 1; j >= 0; j--)`;
  const lines = [
    java ? `int[] keys = {${p.keys.join(", ")}};` : `std::vector<int> keys = {${p.keys.join(", ")}};`,
    java ? `String tags = "${p.tags}";` : `std::string tags = "${p.tags}";`,
    java ? `int[] cnt = new int[${p.K}];` : `std::vector<int> cnt(${p.K}, 0);`,
    "for (int k : keys) cnt[k]++;",
    ...(m === "noPrefix" ? [] : [`for (int i = 1; i < ${p.K}; i++) cnt[i] += cnt[i - 1];`]),
    java ? "int[] cum = cnt.clone();" : "std::vector<int> cum = cnt;",
    java ? `char[] out = new char[${n}]; java.util.Arrays.fill(out, '.');` : `std::string out(${n}, '.');`,
    `${loop} { cnt[keys[j]]--; out[cnt[keys[j]]] = tags${java ? ".charAt(j)" : "[j]"}; }`,
    java ? "StringBuilder c = new StringBuilder();" : "std::string c;",
    `for (int i = 0; i < ${p.K}; i++) ${java ? 'c.append(i > 0 ? "," : "").append(cum[i]);' : 'c += (i > 0 ? "," : "") + std::to_string(cum[i]);'}`,
    java ? 'System.out.println(new String(out) + " cum=" + c);' : 'std::cout << out << " cum=" << c << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-counting-stable",
  version: "1",
  nodeIds: ["algo.sort.non-comparison"],
  type: "output",
  subconcepts: ["counting-sort-cumulative", "counting-sort-stable-backward", "non-comparison-bounds"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6703);
    const difficulty = difficultyOf(seed);
    const n = { easy: 5, medium: 6, hard: 7, exam_plus: 8 }[difficulty];
    const K = difficulty === "easy" ? 3 : 4;
    const keys = Array.from({ length: n }, () => r.int(0, K - 1));
    const tags = r.shuffle([..."abcdefghjkmnpqrs"]).slice(0, n).join("");
    // stability must matter: some key repeats with its tags NOT already in alphabetical order
    const groups = new Map<number, string[]>();
    keys.forEach((k, i) => groups.set(k, [...(groups.get(k) ?? []), tags[i]]));
    const unsortedTie = [...groups.values()].some((g) => g.length > 1 && g.join("") !== [...g].sort().join(""));
    if (!unsortedTie) return null;
    const p: P = { keys, tags, K };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["cnt[i] += cnt[i - 1]", "counting-sort-cumulative"], ["j >= 0", "counting-sort-stable-backward"], ["range(" + (n - 1), "counting-sort-stable-backward"], [`cnt = [0] * K`, "non-comparison-bounds"], [`new int[${K}]`, "non-comparison-bounds"], [`cnt(${K}, 0)`, "non-comparison-bounds"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    const cum: number[] = [];
    for (let k = 0; k < K; k++) cum.push((k ? cum[k - 1] : 0) + keys.filter((x) => x === k).length);
    const byLetter = [...keys.keys()].sort((i, j) => keys[i] - keys[j] || tags[i].localeCompare(tags[j])).map((i) => tags[i]).join("");
    return {
      params: p,
      stem: `Records (key, tag): ${keys.map((k, i) => `(${k}, ${tags[i]})`).join(" ")}. A counting sort over keys 0..${K - 1} builds cumulative counts and places records from the back of the input. The program prints the tags in sorted order and the cumulative counts. What is printed?`,
      difficulty,
      watchedVars: ["cnt", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "counting-stable-direction", whyWrong: "This output places records from the front while still filling each key's slots from the right, so equal keys come out reversed. Scanning the input from the back keeps them in input order.", code: mut("forward") },
        { tag: "counting-cumulative-wrong", whyWrong: "This output skips the prefix sums, so cnt[k] is just a count, not the end of key k's block; records collide and some slots stay empty.", code: mut("noPrefix") },
        { tag: "ties-sorted-by-value", whyWrong: "This output orders equal keys by their tags. Counting sort looks only at the key; a stable one keeps equal keys in their input order.", code: Object.fromEntries(LANGS3.map((l) => [l, literal(l, `${byLetter} cum=${cum.join(",")}`)])) },
      ],
      explain: (answer) => `Counts become prefix sums cum = ${cum.join(",")}, so key k's block ends at cum[k]. Scanning from the back and decrementing puts the last equal record in the last slot, so equal keys keep input order. Output: ${answer}`,
    };
  },
};
