/**
 * Output questions (Java) on which overload runs. f is overloaded on a random subset of int, long, double,
 * Integer, always plus Object; it is called with a char, a short, an int, a long and a float variable.
 * Java resolves in phases: (1) primitive widening only, picking the most specific (narrowest) applicable
 * type; (2) only if nothing applies, boxing (then widening reference: Integer, else Object).
 * The answer comes from execution; wrong options print what each misreading predicts, computed with the
 * same rules: boxing tried before widening, the widest primitive chosen, char treated as non-numeric.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

const PRIMS = ["int", "long", "double"] as const;
type Arg = "char" | "short" | "int" | "long" | "float";
type Over = "int" | "long" | "double" | "Integer" | "Object";
const RANK: Record<string, number> = { char: 1, short: 1, int: 2, long: 3, float: 4, double: 5 };
const VAL: Record<Arg, string> = { char: "'k'", short: "(short) 7", int: "9", long: "9L", float: "2.5f" };
const BOX: Record<Arg, string> = { char: "Character", short: "Short", int: "Integer", long: "Long", float: "Float" };

function widens(a: Arg, p: (typeof PRIMS)[number]): boolean {
  if (a === "char" && p === "int") return true;
  if (a === p) return true;
  if (a === "float") return p === "double";
  return RANK[a] < RANK[p];
}

function pick(a: Arg, set: Over[], m: { boxFirst?: boolean; widest?: boolean; charNotNumeric?: boolean }): string {
  const prim = () => {
    if (m.charNotNumeric && a === "char") return null;
    const ok = PRIMS.filter((p) => set.includes(p) && widens(a, p));
    if (!ok.length) return null;
    return m.widest ? ok[ok.length - 1] : ok[0];
  };
  const boxed = () => (set.includes("Integer") && BOX[a] === "Integer" ? "Integer" : "Object");
  if (m.boxFirst) return boxed();
  return prim() ?? boxed();
}

function program(set: Over[], args: Arg[]): string {
  const extra = set.map((o) => `    static String f(${o} x) { return "${o}"; }`).join("\n");
  return javaProg([
    ...args.map((a, i) => `${a} v${i} = ${VAL[a]};`),
    `System.out.println(${args.map((_, i) => `f(v${i})`).join(' + " " + ')});`,
  ], extra);
}

export const template: Template = {
  id: "tpl-java-overload-pick",
  version: "1",
  nodeIds: ["oop.traps.overload-promotion"],
  type: "output",
  subconcepts: ["char-to-int-promotion", "int-to-long-widening", "boxing-vs-widening", "float-double-literal"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 2399);
    const difficulty = difficultyOf(seed);
    const k = { easy: 2, medium: 2, hard: 3, exam_plus: 3 }[difficulty];
    const set: Over[] = [...r.shuffle<Over>(["int", "long", "double", "Integer"]).slice(0, k), "Object"];
    const args = r.shuffle<Arg>(["char", "short", "int", "long", "float"]).slice(0, { easy: 3, medium: 4, hard: 4, exam_plus: 5 }[difficulty]);
    if (!args.includes("char")) args[0] = "char";
    const code = { java: program(set, args) };
    const lineTags = { java: tagLines(code.java, [["char v", "char-to-int-promotion"], ["long x", "int-to-long-widening"], ["Integer x", "boxing-vs-widening"], ["2.5f", "float-double-literal"]]) };
    const line = (m: Parameters<typeof pick>[2]) => args.map((a) => pick(a, set, m)).join(" ");
    const lit = (t: string) => ({ java: literal("java", t) });
    return {
      params: { set, args },
      stem: `Java: f is overloaded as ${set.map((o) => `f(${o})`).join(", ")}, each returning the name of its parameter type. It is called with variables of type ${args.join(", ")}. What does printing the results (space-separated) show?`,
      difficulty,
      watchedVars: args.map((_, i) => `v${i}`),
      code,
      lineTags,
      mutations: [
        { tag: "boxing-preferred", whyWrong: "This output boxes the argument first. Java tries primitive widening before boxing; boxing (Integer, else Object) is used only when no primitive overload applies.", code: lit(line({ boxFirst: true })) },
        { tag: "widening-target-wrong", whyWrong: "This output picks the widest primitive that fits. Among applicable widenings Java picks the most specific one, the narrowest type.", code: lit(line({ widest: true })) },
        { tag: "char-is-string", whyWrong: "This output treats char as non-numeric, so it goes to Object. A char widens to int (and further) like any other integral type.", code: lit(line({ charNotNumeric: true })) },
      ],
      explain: (answer) => `Phase 1 uses only primitive widening (char → int → long → float → double, short → int, float → double) and picks the narrowest applicable type; only if none applies does Java box the argument (Integer for an int, otherwise Object). Output: ${answer}`,
    };
  },
};
