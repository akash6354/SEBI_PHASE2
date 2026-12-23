/**
 * Output questions on shallow vs deep copies of an object holding a number and a list.
 *   Python: copy.copy (shallow) and copy.deepcopy.
 *   Java: super.clone() (shallow: the int[] is shared) and a deep copy that also clones the array.
 *   C++: a struct with a std::shared_ptr<std::vector<int>> member — the default copy is memberwise, so the
 *   pointer (and the vector it owns) is shared; the deep copy makes a new vector.
 * Then s.items[0], s.n and d.items[1] are changed, and the original is printed with the deep copy's list.
 * The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { n: number; xs: number[]; a: number; sn: number; b: number };

function program(lang: Lang, v: P): string {
  if (lang === "python") {
    return [
      "import copy",
      "",
      "class Bag:",
      "    def __init__(self, n, items):",
      "        self.n, self.items = n, items",
      "",
      `o = Bag(${v.n}, [${v.xs.join(", ")}])`,
      "s = copy.copy(o)",
      "d = copy.deepcopy(o)",
      `s.items[0] = ${v.a}`,
      `s.n = ${v.sn}`,
      `d.items[1] = ${v.b}`,
      'print(f"o.n={o.n} o={o.items} d={d.items}")',
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static class Bag implements Cloneable {",
      "        int n;",
      "        int[] items;",
      "        Bag(int n, int[] items) { this.n = n; this.items = items; }",
      "        Bag shallow() throws CloneNotSupportedException { return (Bag) super.clone(); }",
      "        Bag deep() throws CloneNotSupportedException { Bag b = shallow(); b.items = items.clone(); return b; }",
      "    }",
    ].join("\n");
    return JAVA(extra, [
      `Bag o = new Bag(${v.n}, new int[] {${v.xs.join(", ")}});`,
      "Bag s = o.shallow();",
      "Bag d = o.deep();",
      `s.items[0] = ${v.a};`,
      `s.n = ${v.sn};`,
      `d.items[1] = ${v.b};`,
      'System.out.println("o.n=" + o.n + " o=" + Arrays.toString(o.items) + " d=" + Arrays.toString(d.items));',
    ]);
  }
  const extra = [
    "struct Bag {",
    "    int n;",
    "    std::shared_ptr<std::vector<int>> items;",
    "};",
    "std::string show(const std::vector<int> &v) {",
    '    std::string s = "[";',
    '    for (std::size_t i = 0; i < v.size(); i++) s += (i ? ", " : "") + std::to_string(v[i]);',
    '    return s + "]";',
    "}",
  ].join("\n");
  return cppProg([
    `Bag o{${v.n}, std::make_shared<std::vector<int>>(std::vector<int>{${v.xs.join(", ")}})};`,
    "Bag s = o;",
    "Bag d{o.n, std::make_shared<std::vector<int>>(*o.items)};",
    `(*s.items)[0] = ${v.a};`,
    `s.n = ${v.sn};`,
    `(*d.items)[1] = ${v.b};`,
    'std::cout << "o.n=" << o.n << " o=" << show(*o.items) << " d=" << show(*d.items) << std::endl;',
  ], extra, "#include <iostream>\n#include <memory>\n#include <string>\n#include <vector>");
}

function JAVA(extra: string, lines: string[]): string {
  return javaProg(lines, extra, "import java.util.Arrays;").replace("public static void main(String[] args) {", "public static void main(String[] args) throws Exception {");
}

export const template: Template = {
  id: "tpl-shallow-deep",
  version: "1",
  nodeIds: ["oop.traps.copy-semantics"],
  type: "output",
  subconcepts: ["shallow-copy-object", "deep-copy-object", "java-clone-shallow", "python-copy-module", "default-copy-ctor-pointer"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1291);
    const difficulty = difficultyOf(seed);
    const len = { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty];
    const xs = Array.from({ length: len }, () => r.int(1, 9));
    const v: P = { n: r.int(1, 9), xs, a: r.int(10, 49), sn: r.int(50, 99), b: r.int(100, 199) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, v);
      lineTags[l] = tagLines(code[l]!, [["copy.copy", "python-copy-module"], ["copy.deepcopy", "deep-copy-object"], ["super.clone()", "java-clone-shallow"], ["Bag s = o;", "default-copy-ctor-pointer"], ["items.clone()", "deep-copy-object"]]);
    }
    const show = (a: number[]) => `[${a.join(", ")}]`;
    const oShared = [v.a, ...xs.slice(1)];
    const dTruth = [xs[0], v.b, ...xs.slice(2)];
    const line = (n: number, o: number[], d: number[]) => `o.n=${n} o=${show(o)} d=${show(d)}`;
    const lit = (t: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, t)]));
    return {
      params: v,
      stem: `An object o has n = ${v.n} and items = [${xs.join(", ")}]. s is a shallow copy of o and d is a deep copy. Then s.items[0] = ${v.a}, s.n = ${v.sn} and d.items[1] = ${v.b}. The program prints o.n, o's items and d's items. What is printed?`,
      difficulty,
      watchedVars: ["o", "s", "d"],
      code,
      lineTags,
      mutations: [
        { tag: "shallow-is-deep", whyWrong: "This output treats the shallow copy as independent. A shallow copy has its own fields but shares the list object, so s.items[0] = ... also changes o's list.", code: lit(line(v.n, xs, dTruth)) },
        { tag: "shallow-copy-is-alias", whyWrong: `This output makes s.n change o.n too. A shallow copy is a new object: assigning its own field leaves o.n = ${v.n}; only the nested list is shared.`, code: lit(line(v.sn, oShared, dTruth)) },
        { tag: "shallow-vs-deep-copy", whyWrong: "This output lets the deep copy share the list as well. A deep copy also copies the nested list, so d.items[1] = ... never reaches o.", code: lit(line(v.n, [v.a, v.b, ...xs.slice(2)], [v.a, v.b, ...xs.slice(2)])) },
      ],
      explain: (answer) => `The shallow copy s shares o's list but has its own n; the deep copy d has its own list. So only s.items[0] reaches o. Output: ${answer}`,
    };
  },
};
