/**
 * Output questions on string immutability vs in-place mutation. The same sequence of operations is written in
 * each language's idiom: Java s.toUpperCase(); / s.replace(...); and Python s.upper() / s.replace(...) as bare
 * statements return new strings that are thrown away, while the C++ equivalents (toupper loop, std::replace)
 * change s itself. Reversal goes through a mutable buffer (StringBuilder.reverse(), list.reverse(),
 * std::reverse), and an assignment appends. Wrong options are executed mutations acting out each misreading.
 */
import { prng, tagLines, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Op = { k: "upper" } | { k: "rep"; from: string; to: string } | { k: "app"; text: string } | { k: "rev" };
type Mut = null | "jpFirst" | "jpAll" | "cFirst" | "cAll" | "revGone";

const WORDS = ["big_data", "hash_map", "deep_copy", "max_heap", "min_heap", "hot_path", "test_case", "node_list", "red_black", "lazy_eval", "dead_lock"];

function program(lang: Lang, word: string, ops: Op[], mut: Mut): string {
  // index among the "call" ops (upper/rep) — the ones whose effect differs by language
  let callIdx = -1;
  const flipped = (k: Op["k"]) => {
    if (k !== "upper" && k !== "rep") return false;
    callIdx++;
    const jp = lang !== "cpp";
    if (jp) return mut === "jpAll" || (mut === "jpFirst" && callIdx === 0);
    return mut === "cAll" || (mut === "cFirst" && callIdx === 0);
  };
  const lines: string[] = [];
  for (const o of ops) {
    const f = flipped(o.k);
    if (lang === "java") {
      if (o.k === "upper") lines.push(f ? "s = s.toUpperCase();" : "s.toUpperCase();");
      else if (o.k === "rep") lines.push(f ? `s = s.replace('${o.from}', '${o.to}');` : `s.replace('${o.from}', '${o.to}');`);
      else if (o.k === "app") lines.push(`s = s + "${o.text}";`);
      else lines.push("StringBuilder b = new StringBuilder(s);", ...(mut === "revGone" ? [] : ["b.reverse();"]), "s = b.toString();");
    } else if (lang === "python") {
      if (o.k === "upper") lines.push(f ? "s = s.upper()" : "s.upper()");
      else if (o.k === "rep") lines.push(f ? `s = s.replace("${o.from}", "${o.to}")` : `s.replace("${o.from}", "${o.to}")`);
      else if (o.k === "app") lines.push(`s = s + "${o.text}"`);
      else lines.push("t = list(s)", ...(mut === "revGone" ? [] : ["t.reverse()"]), "s = \"\".join(t)");
    } else {
      // C++: a flipped call works on a copy, acting out "C++ strings are immutable"
      const tgt = f ? "c" : "s";
      const pre = f ? "{ std::string c = s; " : "";
      const post = f ? " }" : "";
      if (o.k === "upper") lines.push(`${pre}for (char &ch : ${tgt}) ch = (char)std::toupper((unsigned char)ch);${post}`);
      else if (o.k === "rep") lines.push(`${pre}std::replace(${tgt}.begin(), ${tgt}.end(), '${o.from}', '${o.to}');${post}`);
      else if (o.k === "app") lines.push(`s += "${o.text}";`);
      else if (mut !== "revGone") lines.push("std::reverse(s.begin(), s.end());");
      else lines.push("std::string r = s;");
    }
  }
  if (lang === "python") return [`s = "${word}"`, ...lines, "print(s)"].join("\n");
  if (lang === "java") return JAVA_MAIN([`String s = "${word}";`, ...lines, "System.out.println(s);"].map((x) => "        " + x).join("\n"));
  return CPP_MAIN([`std::string s = "${word}";`, ...lines, "std::cout << s << std::endl;"].map((x) => "    " + x).join("\n"), "", "#include <algorithm>\n#include <cctype>\n#include <iostream>\n#include <string>");
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-string-immut-ops",
  version: "1",
  nodeIds: ["str.immut.builders"],
  type: "output",
  subconcepts: ["string-immutable", "string-method-returns-new", "stringbuilder-mutable", "cpp-string-mutable"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 7331);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const word = WORDS[r.int(0, WORDS.length - 1)];
    const from = "_";
    const to = ["-", ".", "+", "#"][r.int(0, 3)];
    const ops: Op[] = [{ k: "upper" }, { k: "rep", from, to }, { k: "rev" }];
    const apps = { easy: 0, medium: 1, hard: 1, exam_plus: 2 }[difficulty];
    for (let i = 0; i < apps; i++) ops.push({ k: "app", text: ["7", "-x", "!", "42"][r.int(0, 3)] });
    const order = r.shuffle(ops);
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, word, order, null);
      lineTags[l] = tagLines(code[l]!, [["s.toUpperCase();", "string-method-returns-new"], ["s.upper()", "string-method-returns-new"], ["s.replace(", "string-immutable"], ["b.reverse()", "stringbuilder-mutable"], ["t.reverse()", "stringbuilder-mutable"], ["std::toupper", "cpp-string-mutable"], ["std::replace", "cpp-string-mutable"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, word, order, mm)]));
    return {
      params: { word, ops: order },
      stem: `s starts as "${word}". Each variant applies the same steps in its own language's idiom. What is printed?`,
      difficulty,
      watchedVars: ["s"],
      code,
      lineTags,
      mutations: [
        { tag: "strings-mutable", whyWrong: "Java/Python: this output treats the first bare string-method call as changing s. Strings are immutable; the call returns a new string, and the statement throws it away.", code: mut("jpFirst") },
        { tag: "strings-mutable", whyWrong: "Java/Python: this output treats every bare upper/replace call as changing s. Without s = …, the returned string is discarded.", code: mut("jpAll") },
        { tag: "cpp-string-immutable", whyWrong: "C++: this output treats the first in-place operation as leaving s unchanged. std::string is mutable; the loop / std::replace changes s itself.", code: mut("cFirst") },
        { tag: "cpp-string-immutable", whyWrong: "C++: this output treats the in-place operations as working on copies. They modify s directly.", code: mut("cAll") },
        { tag: "builder-returns-copy", whyWrong: "This output skips the reversal. StringBuilder.reverse(), list.reverse() and std::reverse change the buffer in place, and the result is copied back into s.", code: mut("revGone") },
      ],
      explain: (answer) => "Java and Python strings are immutable: s.toUpperCase(); / s.upper() and s.replace(…) on their own return new strings that are discarded. C++ std::string is mutable: the toupper loop and std::replace change s. The reversal goes through a mutable buffer and is copied back into s. Output: " + answer,
    };
  },
};
