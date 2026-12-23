/**
 * Output questions on permutations by backtracking with a used[] array over SORTED characters, skipping a
 * character equal to the previous one when that previous one is unused (so duplicates are produced once).
 * The program prints every permutation in order and the count. Wrong options are executed mutations: the
 * swap-based method (its order is not lexicographic), the duplicate-skip rule dropped, and the used check
 * dropped (characters reused), and used[k] never cleared after a branch.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "swap" | "noSkip" | "noUsed" | "noUnmark";
type P = { s: string };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.s.length;
  if (lang === "python") {
    if (m === "swap") {
      return [`a = list("${p.s}")`, "out = []", "def go(i):", "    if i == len(a):", '        out.append("".join(a))', "        return", "    for j in range(i, len(a)):", "        a[i], a[j] = a[j], a[i]", "        go(i + 1)", "        a[i], a[j] = a[j], a[i]", "go(0)", 'print(" ".join(out), len(out))'].join("\n");
    }
    const skip = m === "noSkip" ? [] : ["        if k > 0 and s[k] == s[k - 1] and not used[k - 1]:", "            continue"];
    return [
      `s = "${p.s}"`,
      `used = [False] * ${n}`,
      "cur, out = [], []",
      "def go():",
      "    if len(cur) == len(s):",
      '        out.append("".join(cur))',
      "        return",
      "    for k in range(len(s)):",
      ...(m === "noUsed" ? [] : ["        if used[k]:", "            continue"]),
      ...skip,
      "        used[k] = True",
      "        cur.append(s[k])",
      "        go()",
      "        cur.pop()",
      ...(m === "noUnmark" ? [] : ["        used[k] = False"]),
      "go()",
      'print(" ".join(out), len(out))',
    ].join("\n");
  }
  const java = lang === "java";
  const ind = java ? "    " : "";
  const st = java ? "static " : "";
  const N = java ? "s.length()" : "(int) s.size()";
  const at = (x: string) => (java ? `s.charAt(${x})` : `s[${x}]`);
  let fn: string[];
  if (m === "swap") {
    fn = [
      java ? `${ind}static char[] a = "${p.s}".toCharArray();` : `std::string a = "${p.s}";`,
      java ? `${ind}static List<String> out = new ArrayList<>();` : "std::vector<std::string> out;",
      `${ind}${st}void go(int i) {`,
      `${ind}    if (i == ${java ? "a.length" : "(int) a.size()"}) { out.${java ? "add(new String(a))" : "push_back(a)"}; return; }`,
      `${ind}    for (int j = i; j < ${java ? "a.length" : "(int) a.size()"}; j++) {`,
      `${ind}        char t = a[i]; a[i] = a[j]; a[j] = t;`,
      `${ind}        go(i + 1);`,
      `${ind}        t = a[i]; a[i] = a[j]; a[j] = t;`,
      `${ind}    }`,
      `${ind}}`,
    ];
  } else {
    fn = [
      java ? `${ind}static String s = "${p.s}";` : `std::string s = "${p.s}";`,
      java ? `${ind}static boolean[] used = new boolean[${n}];` : `bool used[${n}] = {};`,
      java ? `${ind}static StringBuilder cur = new StringBuilder();` : "std::string cur;",
      java ? `${ind}static List<String> out = new ArrayList<>();` : "std::vector<std::string> out;",
      `${ind}${st}void go() {`,
      `${ind}    if (${java ? "cur.length()" : "(int) cur.size()"} == ${N}) { out.${java ? "add(cur.toString())" : "push_back(cur)"}; return; }`,
      `${ind}    for (int k = 0; k < ${N}; k++) {`,
      ...(m === "noUsed" ? [] : [`${ind}        if (used[k]) continue;`]),
      ...(m === "noSkip" ? [] : [`${ind}        if (k > 0 && ${at("k")} == ${at("k - 1")} && !used[k - 1]) continue;`]),
      `${ind}        used[k] = true;`,
      `${ind}        cur.${java ? `append(${at("k")})` : `push_back(${at("k")})`};`,
      `${ind}        go();`,
      `${ind}        ${java ? "cur.setLength(cur.length() - 1)" : "cur.pop_back()"};`,
      ...(m === "noUnmark" ? [] : [`${ind}        used[k] = false;`]),
      `${ind}    }`,
      `${ind}}`,
    ];
  }
  const call = m === "swap" ? "go(0);" : "go();";
  const lines = java
    ? [call, 'System.out.println(String.join(" ", out) + " " + out.size());']
    : [call, "for (const std::string &x : out) std::cout << x << \" \";", "std::cout << out.size() << std::endl;"];
  return java ? javaProg(lines, fn.join("\n"), "import java.util.ArrayList;\nimport java.util.List;") : cppProg(lines, fn.join("\n"), "#include <iostream>\n#include <string>\n#include <vector>");
}

export const template: Template = {
  id: "tpl-perm-used-dups",
  version: "1",
  nodeIds: ["algo.bt.permutations"],
  type: "output",
  subconcepts: ["permutation-used-array", "permutation-order", "permutations-with-duplicates", "permutation-swap-method"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 7907);
    const difficulty = difficultyOf(seed);
    const letters = r.shuffle([..."abcdeghkmnpstxz"]);
    const dup = difficulty !== "easy" && r.chance(0.6);
    const chars = dup ? [letters[0], letters[0], letters[1]] : letters.slice(0, 3);
    const s = chars.sort().join("");
    const p: P = { s };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["if used[k]", "permutation-used-array"], ["if (used[k])", "permutation-used-array"], ["not used[k - 1]", "permutations-with-duplicates"], ["!used[k - 1]", "permutations-with-duplicates"], ["for k in range", "permutation-order"], ["for (int k = 0", "permutation-order"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Permutations of the sorted string "${s}" are built with a used[] array, trying characters left to right and skipping a character equal to the previous one when that previous one is not in use. The program prints every permutation produced and the count. What is printed?`,
      difficulty,
      watchedVars: ["cur", "used", "out"],
      code,
      lineTags,
      mutations: [
        { tag: "perm-swap-lexicographic", whyWrong: "This order comes from the swap method, which is not lexicographic (after swapping, the tail is not sorted). The used[] scan over sorted characters is.", code: mut("swap") },
        { tag: "perm-duplicates-ignored", whyWrong: "This output drops the duplicate-skip test, so equal characters produce the same permutation more than once.", code: mut("noSkip") },
        { tag: "backtrack-undo-skipped", whyWrong: "This output never clears used[k] after exploring, so every character stays taken and later branches find nothing to place.", code: mut("noUnmark") },
        { tag: "perm-used-check-wrong", whyWrong: "This output never checks used[k], so a character can be placed again; that lists every string over the alphabet, not permutations.", code: mut("noUsed") },
      ],
      explain: (answer) => `Trying unused characters left to right over a sorted string gives permutations in lexicographic order; the skip rule makes repeated characters produce each arrangement once. Output: ${answer}`,
    };
  },
};
