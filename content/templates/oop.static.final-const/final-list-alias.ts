/**
 * Trace questions on Java final references: final List<Integer> a is mutated through a helper method and through
 * an alias b, while final int k is only read. The program prints a.size(), a and k + 1. Wrong options are executed
 * mutations: the final list never changes, changes through the final name ignored but those through the alias
 * kept, and the alias taken as a copy.
 */
import { javaProg, programTemplate } from "@/lib/templates/kit";

type P = { init: number[]; X: number; Y: number; K: number };

function program(_lang: string, p: P, mut: string | null): string {
  const target = mut === "immutable" || mut === "finalIgnored" ? "new ArrayList<>(a)" : "a";
  const alias = mut === "immutable" || mut === "copyAlias" ? "new ArrayList<>(a)" : "a";
  return javaProg([
    `final List<Integer> a = new ArrayList<>(List.of(${p.init.join(", ")}));`,
    `List<Integer> b = ${alias};`,
    `addTo(${target}, ${p.X});`,
    `b.add(${p.Y});`,
    `final int k = ${p.K};`,
    "int m = k + 1;",
    'System.out.println(a.size() + " " + a + " " + m);',
  ], "    static void addTo(List<Integer> xs, int v) { xs.add(v); }", "import java.util.ArrayList;\nimport java.util.List;");
}

export const template = programTemplate<P>({
  id: "tpl-final-list-alias",
  nodeIds: ["oop.static.final-const"],
  type: "trace",
  subconcepts: ["final-reference-mutable-object", "final-variable"],
  languages: ["java"],
  salt: 2377,
  build(r) {
    const init = Array.from({ length: r.int(1, 3) }, () => r.int(1, 9));
    return { init, X: r.int(10, 49), Y: r.int(50, 99), K: r.int(2, 20) };
  },
  program,
  stem: (p) => `final List<Integer> a = new ArrayList<>(List.of(${p.init.join(", ")})); List<Integer> b = a; then addTo(a, ${p.X}) (which calls xs.add(v)), b.add(${p.Y}), final int k = ${p.K}; int m = k + 1. The program prints a.size(), a and m. What is printed?`,
  watchedVars: ["a", "b", "m"],
  lineTags: [["final List<Integer> a", "final-reference-mutable-object"], ["final int k", "final-variable"]],
  mutations: (p) => [
    { mut: "immutable", tag: "final-means-immutable", whyWrong: "This output keeps the list unchanged. final only stops a from being reassigned; the list object itself can still be modified." },
    { mut: "finalIgnored", tag: "final-blocks-mutator", whyWrong: `This output ignores the add through the final name but keeps b's. Both names refer to the same list, so ${p.X} and ${p.Y} are both added.` },
    { mut: "copyAlias", tag: "aliasing-vs-copy", whyWrong: `This output treats b = a as a copy. b refers to the same list, so b.add(${p.Y}) shows up in a.` },
  ],
  explain: (p, answer) => `a and b are two names for one ArrayList; final fixes the reference, not the contents, so both adds land in it. k is only read. Output: ${answer}`,
});
