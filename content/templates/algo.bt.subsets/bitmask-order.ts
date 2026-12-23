/**
 * Output questions on enumerating subsets with bitmasks: for mask = 0 .. 2^n − 1, element i is included when bit
 * i is set, so element 0 changes fastest. The program prints the subsets for a range of masks and how many have
 * exactly k elements. Wrong options are executed mutations: bit i mapped to element n − 1 − i (reversed), the mask
 * loop stopping at 2^n − 2, and inclusion tested with == instead of a bit test.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "reversedBits" | "shortLoop" | "eqTest";
type P = { s: string; k: number };

function program(lang: Lang, p: P, m: Mut): string {
  const n = p.s.length;
  const idx = m === "reversedBits" ? `${n - 1} - i` : "i";
  const test = m === "eqTest" ? "mask == (1 << i)" : "mask >> i & 1";
  const end = m === "shortLoop" ? `(1 << ${n}) - 1` : `1 << ${n}`;
  if (lang === "python") {
    return [
      `s, k = "${p.s}", ${p.k}`,
      "out, cnt = [], 0",
      `for mask in range(${end}):`,
      `    sub = "".join(s[${idx}] for i in range(${n}) if ${test})`,
      '    out.append(sub or "-")',
      "    cnt += len(sub) == k",
      'print(" ".join(out), cnt)',
    ].join("\n");
  }
  const java = lang === "java";
  const ctest = m === "eqTest" ? "mask == (1 << i)" : "((mask >> i) & 1) != 0";
  const lines = [
    java ? `String s = "${p.s}";` : `std::string s = "${p.s}";`,
    `int k = ${p.k}, cnt = 0;`,
    java ? "StringBuilder out = new StringBuilder();" : "std::string out;",
    `for (int mask = 0; mask < (${end}); mask++) {`,
    java ? "    StringBuilder sub = new StringBuilder();" : "    std::string sub;",
    `    for (int i = 0; i < ${n}; i++) if (${ctest}) sub${java ? `.append(s.charAt(${idx}))` : ` += s[${idx}]`};`,
    `    ${java ? 'out.append(out.length() > 0 ? " " : "").append(sub.length() > 0 ? sub.toString() : "-");' : 'out += (out.empty() ? "" : " ") + (sub.empty() ? std::string("-") : sub);'}`,
    `    if (${java ? "sub.length()" : "(int) sub.size()"} == k) cnt++;`,
    "}",
    java ? 'System.out.println(out + " " + cnt);' : 'std::cout << out << " " << cnt << std::endl;',
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-bitmask-subsets",
  version: "1",
  nodeIds: ["algo.bt.subsets"],
  type: "output",
  subconcepts: ["subsets-output-order", "subsets-include-exclude"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2347);
    const difficulty = difficultyOf(seed);
    const n = difficulty === "easy" ? 2 : 3;
    const s = r.shuffle([..."abcdeghkmnp"]).slice(0, n).join("");
    const p: P = { s, k: r.int(1, n - 1) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["mask >> i & 1", "subsets-include-exclude"], ["(mask >> i) & 1", "subsets-include-exclude"], [`range(1 << ${n})`, "subsets-output-order"], [`(1 << ${n})`, "subsets-output-order"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Subsets of "${s}" by bitmask: for mask = 0 to 2^${n} − 1, character i is included when bit i of mask is set ("-" for the empty set). The program prints the subsets in mask order and how many have exactly ${p.k} characters. What is printed?`,
      difficulty,
      watchedVars: ["mask", "i", "sub"],
      code,
      lineTags,
      mutations: [
        { tag: "bitmask-order-wrong", whyWrong: "This output maps bit i to the character at the other end. Bit 0 (the lowest) selects s[0], so the first character changes fastest.", code: mut("reversedBits") },
        { tag: "subsets-count-wrong", whyWrong: `This output stops one mask early and misses the full set. Masks run from 0 to 2^${n} − 1 inclusive: ${2 ** n} subsets.`, code: mut("shortLoop") },
        { tag: "bitmask-test-wrong", whyWrong: "This output tests mask == 2^i, which is true only for single-element masks. Membership is a bit test: (mask >> i) & 1.", code: mut("eqTest") },
      ],
      explain: (answer) => `Counting masks in binary turns bits on and off in order; bit i decides whether s[i] is in the subset. Output: ${answer}`,
    };
  },
};
