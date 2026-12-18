/**
 * Output questions on aliasing vs copying and identity vs content equality. The same-looking steps:
 *   y = x (Java/Python: second reference to the same array/list; C++ std::vector: a full copy),
 *   z = an explicit copy (x.clone() / list(x) / std::vector<int> z(x)),
 *   identity test of z against x right after copying (== / is / &z == &x) — false although contents are equal,
 *   then writes through y, z and x, and all three are printed.
 * The correct answer comes from execution; each wrong option is a small program printing what a learner with
 * that misreading predicts for these exact values.
 */
import { prng, tagLines, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { x: number[]; yi: number; yv: number; zi: number; zv: number; xi: number; xd: number };

function cpp(p: P): string {
  return CPP_MAIN(
    [
      `    std::vector<int> x = {${p.x.join(", ")}};`,
      "    std::vector<int> y = x;",
      "    std::vector<int> z(x);",
      "    std::cout << std::boolalpha << \"same=\" << (&z == &x) << std::endl;",
      `    y[${p.yi}] = ${p.yv};`,
      `    z[${p.zi}] = ${p.zv};`,
      `    x[${p.xi}] += ${p.xd};`,
      "    std::cout << \"x=\" << show(x) << \" y=\" << show(y) << \" z=\" << show(z) << std::endl;",
    ].join("\n"),
    [
      "std::string show(const std::vector<int> &v) {",
      "    std::string s = \"[\";",
      "    for (std::size_t i = 0; i < v.size(); i++) s += (i ? \", \" : \"\") + std::to_string(v[i]);",
      "    return s + \"]\";",
      "}",
    ].join("\n"),
    "#include <iostream>\n#include <string>\n#include <vector>",
  );
}

function java(p: P): string {
  return JAVA_MAIN(
    [
      `        int[] x = {${p.x.join(", ")}};`,
      "        int[] y = x;",
      "        int[] z = x.clone();",
      "        System.out.println(\"same=\" + (z == x));",
      `        y[${p.yi}] = ${p.yv};`,
      `        z[${p.zi}] = ${p.zv};`,
      `        x[${p.xi}] += ${p.xd};`,
      "        System.out.println(\"x=\" + Arrays.toString(x) + \" y=\" + Arrays.toString(y) + \" z=\" + Arrays.toString(z));",
    ].join("\n"),
    "",
    "import java.util.Arrays;",
  );
}

function python(p: P): string {
  return [
    `x = [${p.x.join(", ")}]`,
    "y = x",
    "z = list(x)",
    "print(f\"same={z is x}\")",
    `y[${p.yi}] = ${p.yv}`,
    `z[${p.zi}] = ${p.zv}`,
    `x[${p.xi}] += ${p.xd}`,
    "print(f\"x={x} y={y} z={z}\")",
  ].join("\n");
}

function literal(lang: Lang, text: string): string {
  const lines = text.split("\n");
  if (lang === "python") return lines.map((l) => `print("${l}")`).join("\n");
  if (lang === "java") return JAVA_MAIN(lines.map((l) => `        System.out.println("${l}");`).join("\n"));
  return CPP_MAIN(lines.map((l) => `    std::cout << "${l}" << std::endl;`).join("\n"));
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-alias-copy",
  version: "1",
  nodeIds: ["oop.class.references-equality"],
  type: "output",
  subconcepts: ["reference-vs-object", "java-eq-vs-equals", "python-is-vs-eq", "cpp-object-copy-assignment"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 4321);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = 4;
    const x = Array.from({ length: n }, () => r.int(1, 9));
    const [yi, zi, xi] = r.shuffle([0, 1, 2, 3]).slice(0, 3);
    const p: P = { x, yi, yv: r.int(10, 19), zi, zv: r.int(20, 29), xi, xd: r.int(1, 5) };
    // model: aliasY = y shares x; aliasZ = z shares x; sameTrue = identity test reported true
    const model = (lang: Lang, aliasY: boolean, aliasZ: boolean, sameTrue: boolean) => {
      const X = [...x];
      const Y = aliasY ? X : [...x];
      const Z = aliasZ ? X : [...x];
      Y[yi] = p.yv; Z[zi] = p.zv; X[xi] += p.xd;
      const b = lang === "python" ? (sameTrue ? "True" : "False") : sameTrue ? "true" : "false";
      const show = (a: number[]) => `[${a.join(", ")}]`;
      return `same=${b}\nx=${show(X)} y=${show(Y)} z=${show(Z)}`;
    };
    const truthAliasY = (l: Lang) => l !== "cpp";
    const code: Partial<Record<Lang, string>> = { cpp: cpp(p), java: java(p), python: python(p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["y = x", "reference-vs-object"], ["(z == x)", "java-eq-vs-equals"], ["z is x", "python-is-vs-eq"], ["&z == &x", "cpp-object-copy-assignment"], ["std::vector<int> y = x;", "cpp-object-copy-assignment"]]);
    const per = (f: (l: Lang) => string | null) => Object.fromEntries(LANGS.map((l) => { const t = f(l); return [l, t === null ? code[l]! : literal(l, t)]; }));
    return {
      params: p,
      stem: `x starts as [${x.join(", ")}]. y is assigned from x, z is an explicit copy of x, and z's identity is compared with x straight away. Then y[${yi}], z[${zi}] and x[${xi}] are changed. What is printed?`,
      difficulty,
      watchedVars: ["x", "y", "z"],
      code,
      lineTags,
      mutations: [
        { tag: "reference-copy-assumed", whyWrong: "Java/Python: this output treats y = x as a copy. It copies the reference, so y and x are the same array/list and every change shows in both.", code: per((l) => (l === "cpp" ? null : model(l, false, false, false))) },
        { tag: "cpp-assign-copies-reference", whyWrong: "C++: this output treats std::vector<int> y = x; as an alias. Initialising one vector from another copies all its elements; y is independent.", code: per((l) => (l === "cpp" ? model(l, true, false, false) : null)) },
        { tag: "java-eq-compares-content", whyWrong: "This output reports the copy as the same object because its contents are equal. ==, is and &z == &x test identity; an explicit copy is a different object.", code: per((l) => model(l, truthAliasY(l), false, true)) },
        { tag: "explicit-copy-aliases", whyWrong: "This output treats the explicit copy (clone() / list(x) / vector copy) as sharing x. It creates a new, independent container.", code: per((l) => model(l, truthAliasY(l), true, false)) },
      ],
      explain: (answer) => "Java arrays and Python lists are reached through references: y = x makes a second name for the same object, while clone() / list(x) make a new one. A C++ std::vector is a value: y = x copies. Identity tests (==, is, &a == &b) compare objects, not contents. Output:\n" + answer,
    };
  },
};
