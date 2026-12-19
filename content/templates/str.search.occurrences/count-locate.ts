/**
 * Output questions that count a pattern in a string two ways and locate its last occurrence:
 *   a = non-overlapping count (resume the search after each match), b = overlapping count (test every start),
 *   c = start index of the last occurrence.
 * Strings are drawn over a two-letter alphabet with a self-overlapping pattern, so the counts usually differ.
 * The correct output comes from execution; each wrong option is a literal program printing what a learner with
 * that misreading predicts.
 */
import { prng, tagLines, CPP_MAIN, C_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

const PATTERNS: Record<Difficulty, string[]> = {
  easy: ["aa", "ab", "ba"],
  medium: ["aa", "aba", "bab"],
  hard: ["aba", "aab", "abab"],
  exam_plus: ["abab", "aaa", "abaa"],
};

function occOver(s: string, p: string): number[] {
  const out: number[] = [];
  for (let i = 0; i + p.length <= s.length; i++) if (s.startsWith(p, i)) out.push(i);
  return out;
}
function occNon(s: string, p: string): number[] {
  const out: number[] = [];
  for (let i = s.indexOf(p); i !== -1; i = s.indexOf(p, i + p.length)) out.push(i);
  return out;
}

function program(lang: Lang, s: string, p: string): string {
  if (lang === "python")
    return [
      `s, p = "${s}", "${p}"`,
      "a = s.count(p)",
      "b = sum(1 for i in range(len(s) - len(p) + 1) if s[i:i + len(p)] == p)",
      "c = s.rfind(p)",
      "print(a, b, c)",
    ].join("\n");
  if (lang === "java")
    return JAVA_MAIN(
      [
        `        String s = "${s}", p = "${p}";`,
        "        int a = 0;",
        "        for (int i = s.indexOf(p); i != -1; i = s.indexOf(p, i + p.length())) a++;",
        "        int b = 0;",
        "        for (int i = 0; i + p.length() <= s.length(); i++) if (s.startsWith(p, i)) b++;",
        "        int c = s.lastIndexOf(p);",
        "        System.out.println(a + \" \" + b + \" \" + c);",
      ].join("\n"),
    );
  if (lang === "cpp")
    return CPP_MAIN(
      [
        `    std::string s = "${s}", p = "${p}";`,
        "    int a = 0;",
        "    for (std::size_t i = s.find(p); i != std::string::npos; i = s.find(p, i + p.size())) a++;",
        "    int b = 0;",
        "    for (std::size_t i = 0; i + p.size() <= s.size(); i++) if (s.compare(i, p.size(), p) == 0) b++;",
        "    std::size_t r = s.rfind(p);",
        "    long c = r == std::string::npos ? -1 : static_cast<long>(r);",
        "    std::cout << a << \" \" << b << \" \" << c << std::endl;",
      ].join("\n"),
      "",
      "#include <iostream>\n#include <string>",
    );
  return C_MAIN(
    [
      `    const char *s = "${s}", *p = "${p}";`,
      "    size_t n = strlen(s), m = strlen(p);",
      "    int a = 0;",
      "    for (const char *q = strstr(s, p); q; q = strstr(q + m, p)) a++;",
      "    int b = 0;",
      "    long c = -1;",
      "    for (size_t i = 0; i + m <= n; i++) if (strncmp(s + i, p, m) == 0) { b++; c = (long)i; }",
      "    printf(\"%d %d %ld\\n\", a, b, c);",
    ].join("\n"),
    "",
    "#include <stdio.h>\n#include <string.h>",
  );
}

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print("${text}")`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println("${text}");`);
  if (lang === "cpp") return CPP_MAIN(`    std::cout << "${text}" << std::endl;`);
  return C_MAIN(`    printf("${text}\\n");`);
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-occ-count-locate",
  version: "1",
  nodeIds: ["str.search.occurrences"],
  type: "output",
  subconcepts: ["overlapping-count", "non-overlapping-count", "count-method-non-overlapping", "rfind-lastindexof"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 5113);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const p = r.pick(PATTERNS[difficulty]);
    const len = { easy: 6, medium: 8, hard: 10, exam_plus: 12 }[difficulty];
    // Build s by planting the pattern (sometimes twice, overlapping) into random a/b noise.
    let s = "";
    while (s.length < len) s += r.pick(["a", "b"]);
    const at = r.int(0, len - p.length);
    s = s.slice(0, at) + p + s.slice(at + p.length);
    s = s.slice(0, len);
    const over = occOver(s, p);
    const non = occNon(s, p);
    if (over.length === 0) return null;
    const a = non.length, b = over.length, c = over[over.length - 1];
    if (a === b && difficulty !== "easy") return null; // keep the overlap distinction visible above easy
    const truth = `${a} ${b} ${c}`;
    const wrongs: { tag: string; whyWrong: string; text: string }[] = [
      { tag: "count-overlap-assumed", whyWrong: "This output treats the library count as overlapping (or the every-start loop as non-overlapping). Resuming after a whole match skips matches that begin inside it.", text: `${b} ${a} ${c}` },
      { tag: "rfind-end-index", whyWrong: "This output reports where the last match ENDS. The last-occurrence search returns its start index.", text: `${a} ${b} ${c + p.length}` },
      { tag: "first-last-confused", whyWrong: "This output uses the FIRST match position; the program asks for the last.", text: `${a} ${b} ${over[0]}` },
      { tag: "count-overlap-assumed", whyWrong: "This output counts every overlapping match in both counts. Resuming after each whole match finds fewer.", text: `${b} ${b} ${c}` },
      { tag: "concept-confusion", whyWrong: "This output misses the final start position (len(s) − len(p)); a match there must also be tested.", text: `${a} ${over.filter((i) => i < s.length - p.length).length} ${c}` },
    ];
    const seen = new Set([truth]);
    const mutations = [];
    for (const w of wrongs) {
      if (seen.has(w.text)) continue;
      seen.add(w.text);
      mutations.push({ tag: w.tag, whyWrong: w.whyWrong, code: Object.fromEntries(LANGS.map((l) => [l, literal(l, w.text)])) });
    }
    if (mutations.length < 3) return null;
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, s, p);
      lineTags[l] = tagLines(code[l]!, [
        ["s.count(p)", "count-method-non-overlapping"],
        ["i + p.length())) a++", "non-overlapping-count"],
        ["i + p.size())) a++", "non-overlapping-count"],
        ["strstr(q + m, p)", "non-overlapping-count"],
        ["b++", "overlapping-count"],
        ["range(len(s) - len(p) + 1)", "overlapping-count"],
        ["rfind(p)", "rfind-lastindexof"],
        ["lastIndexOf(p)", "rfind-lastindexof"],
      ]);
    }
    return {
      params: { s, p },
      stem: `s = "${s}" and p = "${p}". a counts p without overlap, b counts it at every start position, and c is the start of its last occurrence. What does the program print?`,
      difficulty,
      watchedVars: ["a", "b", "c"],
      code,
      lineTags,
      mutations,
      explain: () => `p starts at ${over.join(", ")} (testing every start). Resuming after each whole match finds ${non.join(", ")}. The last match starts at ${c}. Output: ${truth}`,
    };
  },
};
