/**
 * Output questions (Java) on interface default methods and constants. Sized has a constant SIZE and a default
 * size(); Named has a default name() that calls size(). Box overrides size() as Sized.super.size() * k;
 * Tag overrides name(); Plain overrides nothing. Calls go through interface-typed references.
 * The answer comes from execution; wrong options print what each misreading predicts: the default running
 * despite an override, the default's inner call to size() not dispatching to the override, X.super.m()
 * treated as calling the override again (counted once), and the constant treated as per-object state.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

type P = { size: number; k: number; tagName: string; base: string };

function program(p: P): string {
  const extra = [
    "    interface Sized {",
    `        int SIZE = ${p.size};`,
    "        default int size() { return SIZE; }",
    "    }",
    "    interface Named extends Sized {",
    `        default String name() { return "${p.base}" + size(); }`,
    "    }",
    "    static class Box implements Named {",
    `        public int size() { return Named.super.size() * ${p.k}; }`,
    "    }",
    "    static class Tag implements Named {",
    `        public String name() { return "${p.tagName}"; }`,
    "    }",
    "    static class Plain implements Named {}",
  ].join("\n");
  return javaProg([
    "Named[] xs = { new Box(), new Tag(), new Plain() };",
    "StringBuilder sb = new StringBuilder();",
    'for (Named x : xs) sb.append(x.name()).append("/").append(x.size()).append(" ");',
    'System.out.println(sb + "SIZE=" + Sized.SIZE);',
  ], extra);
}

export const template: Template = {
  id: "tpl-default-methods",
  version: "1",
  nodeIds: ["oop.abstraction.interfaces"],
  type: "output",
  subconcepts: ["default-methods", "java-interface"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4049);
    const difficulty = difficultyOf(seed);
    const size = r.int(2, 9);
    const k = r.int(2, 5);
    const p: P = { size, k, tagName: r.pick(["tag", "label", "id", "chip"]), base: r.pick(["n", "item", "x", "obj"]) };
    const code = { java: program(p) };
    const lineTags = { java: tagLines(code.java, [["default int size", "default-methods"], ["Named.super.size()", "default-methods"], ["int SIZE", "java-interface"]]) };
    const line = (boxName: string, boxSize: number, tagLine: string, plain: string, sz: number) => `${boxName}/${boxSize} ${tagLine} ${plain} SIZE=${sz}`;
    const B = size * k;
    const lit = (t: string) => ({ java: literal("java", t) });
    return {
      params: p,
      stem: `Java: Sized has int SIZE = ${size} and default size() { return SIZE; }. Named extends Sized with default name() { return "${p.base}" + size(); }. Box overrides size() as Named.super.size() * ${k}; Tag overrides name() as "${p.tagName}"; Plain overrides nothing. For a Box, a Tag and a Plain the program prints name()/size(), then SIZE. What is printed?`,
      difficulty,
      watchedVars: ["xs"],
      code,
      lineTags,
      mutations: [
        { tag: "default-beats-override", whyWrong: "This output runs the interface defaults even where the class overrides the method. A method defined in the class always wins over an interface default.", code: lit(line(p.base + size, size, `${p.base}${size}/${size}`, `${p.base}${size}/${size}`, size)) },
        { tag: "dynamic-dispatch-ignored", whyWrong: `This output lets the default name() call Sized's own size(). The call size() inside the default dispatches on the object, so for a Box it runs Box.size() = ${B}.`, code: lit(line(p.base + size, B, `${p.tagName}/${size}`, `${p.base}${size}/${size}`, size)) },
        { tag: "interface-super-call-misread", whyWrong: `This output reads Named.super.size() as Box's own size() and skips the * ${k}. X.super.m() calls the interface's default, SIZE = ${size}, which is then multiplied.`, code: lit(line(p.base + size, size, `${p.tagName}/${size}`, `${p.base}${size}/${size}`, size)) },
        { tag: "interface-fields-instance", whyWrong: `This output treats SIZE as per-object state that Box's size() changes. Interface fields are public static final constants; SIZE stays ${size}.`, code: lit(line(p.base + B, B, `${p.tagName}/${size}`, `${p.base}${size}/${size}`, B)) },
      ],
      explain: (answer) => `A class's own method beats an interface default; inside a default, size() still dispatches on the object. Named.super.size() runs the inherited default (SIZE = ${size}), so Box.size() = ${B}. Output: ${answer}`,
    };
  },
};
