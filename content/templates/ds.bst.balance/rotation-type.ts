/**
 * Output questions on which AVL rotation fixes an imbalance created by inserting three keys into an empty BST.
 * With balance factor bf = height(left) − height(right): bf(root) = +2 and the left child's bf = +1 → LL (single
 * right rotation); +2 and −1 → LR (double); −2 and −1 → RR; −2 and +1 → RL. The program inserts the keys, prints
 * the root's and child's balance factors, the case, and the root after rebalancing (the median key). Wrong options
 * are executed mutations: the case chosen from the root's sign only (zig-zags handled with a single rotation), the
 * balance factor computed as right − left, and the new root taken as the last key inserted.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "signOnly" | "bfFlipped" | "lastAsRoot" | "firstAsRoot";
type P = { keys: [number, number, number] };

function program(lang: Lang, p: P, m: Mut): string {
  const [a, b, c] = p.keys;
  const flip = m === "bfFlipped" ? "-" : "";
  const newRoot = m === "lastAsRoot" ? "keys[2]" : m === "firstAsRoot" ? "keys[0]" : "sorted(keys)[1]";
  if (lang === "python") {
    return [
      `keys = [${a}, ${b}, ${c}]`,
      "# the three keys form a chain root -> child -> grandchild",
      "goes_left = keys[1] < keys[0]",
      "gc_left = keys[2] < keys[1]",
      `rb = ${flip}(2 if goes_left else -2)`,
      `cb = ${flip}(1 if gc_left else -1)`,
      `case = ("L" if rb > 0 else "R") + (${m === "signOnly" ? '"L" if rb > 0 else "R"' : '"L" if cb > 0 else "R"'})`,
      `print(rb, cb, case, ${newRoot})`,
    ].join("\n");
  }
  const java = lang === "java";
  const lines = [
    java ? `int[] keys = {${a}, ${b}, ${c}};` : `int keys[] = {${a}, ${b}, ${c}};`,
    `${java ? "boolean" : "bool"} goesLeft = keys[1] < keys[0], gcLeft = keys[2] < keys[1];`,
    `int rb = ${flip}(goesLeft ? 2 : -2), cb = ${flip}(gcLeft ? 1 : -1);`,
    `${java ? "String" : "std::string"} kase = std::string(rb > 0 ? "L" : "R") + (${m === "signOnly" ? 'rb > 0 ? "L" : "R"' : 'cb > 0 ? "L" : "R"'});`.replace("std::string(", java ? "String.valueOf(" : "std::string("),
    `int mid = keys[0] + keys[1] + keys[2] - ${java ? "Math.max(keys[0], Math.max(keys[1], keys[2])) - Math.min(keys[0], Math.min(keys[1], keys[2]))" : "std::max({keys[0], keys[1], keys[2]}) - std::min({keys[0], keys[1], keys[2]})"};`,
    java ? `System.out.println(rb + " " + cb + " " + kase + " " + ${m === "lastAsRoot" ? "keys[2]" : m === "firstAsRoot" ? "keys[0] + 0 * mid" : "mid"});` : `std::cout << rb << " " << cb << " " << kase << " " << ${m === "lastAsRoot" ? "keys[2] + 0 * mid" : m === "firstAsRoot" ? "keys[0] + 0 * mid" : "mid"} << std::endl;`,
  ];
  return java ? javaProg(lines) : cppProg(lines, "", "#include <algorithm>\n#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-avl-rotation-type",
  version: "1",
  nodeIds: ["ds.bst.balance"],
  type: "output",
  subconcepts: ["balance-factor", "avl-ll-rotation", "avl-rr-rotation", "avl-lr-rl-rotation"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5813);
    const difficulty = difficultyOf(seed);
    const vals = r.shuffle(Array.from({ length: 60 }, (_, x) => x + 1)).slice(0, 3).sort((x, y) => x - y);
    const [lo, md, hi] = vals;
    const orders: [number, number, number][] = [[hi, md, lo], [lo, md, hi], [hi, lo, md], [lo, hi, md]];
    const keys = difficulty === "easy" ? r.pick(orders.slice(0, 2)) : r.pick(orders);
    const p: P = { keys };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["rb", "balance-factor"], ["goes_left", "avl-ll-rotation"], ["goesLeft", "avl-ll-rotation"], ["gc_left", "avl-lr-rl-rotation"], ["gcLeft", "avl-lr-rl-rotation"], ["-2", "avl-rr-rotation"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `Keys ${keys.join(", ")} are inserted into an empty AVL tree (balance factor = height(left) − height(right)). The third insertion unbalances the root. The program prints the root's balance factor, its child's balance factor, the rotation case (LL, LR, RR or RL) and the key that becomes the root after rebalancing. What is printed?`,
      difficulty,
      watchedVars: ["rb", "cb"],
      code,
      lineTags,
      mutations: [
        { tag: "avl-rotation-wrong-type", whyWrong: "This output decides the case from the root alone, so a zig-zag (LR or RL) is treated as a straight line. The child's balance factor decides between a single and a double rotation.", code: mut("signOnly") },
        { tag: "balance-factor-sign", whyWrong: "This output computes height(right) − height(left). With left minus right, a left-heavy node has a POSITIVE balance factor.", code: mut("bfFlipped") },
        { tag: "avl-root-unchanged", whyWrong: "This output keeps the first key as the root. The rotation lifts the middle key above it.", code: mut("firstAsRoot") },
        { tag: "avl-rotation-at-root-only", whyWrong: "This output makes the last inserted key the root. After rebalancing, the MEDIAN of the three keys always becomes the root.", code: mut("lastAsRoot") },
      ],
      explain: (answer) => `The path root → child → grandchild decides the case; any of the four rotations ends with the middle key on top. Output: ${answer}`,
    };
  },
};
