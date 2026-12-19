/**
 * Output questions on which class's method runs in single, multilevel and hierarchical inheritance.
 * Base A defines every method; B extends A, C extends B (multilevel) and, from hard upwards, D extends A (a
 * sibling branch, hierarchical). Each method returns the name of the class whose body runs. Objects of C (and
 * B, D) call every method; the answer is the nearest definition walking up the object's own chain.
 * Calls are on objects of their own static type, so C++ needs no virtual. The correct output comes from
 * execution; each wrong option is a literal program printing what a learner with that misreading predicts.
 */
import { prng, tagLines, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

const DOMAINS: { cls: [string, string, string, string]; methods: string[] }[] = [
  { cls: ["Account", "Savings", "Fixed", "Current"], methods: ["fee", "rate", "limit", "report"] },
  { cls: ["Employee", "Manager", "Director", "Clerk"], methods: ["pay", "bonus", "leave", "title"] },
  { cls: ["Vehicle", "Car", "SportsCar", "Truck"], methods: ["wheels", "fuel", "speed", "tax"] },
  { cls: ["Device", "Phone", "SmartPhone", "Tablet"], methods: ["power", "screen", "call", "price"] },
  { cls: ["Order", "OnlineOrder", "ExpressOrder", "StoreOrder"], methods: ["ship", "charge", "track", "bill"] },
  { cls: ["Shape", "Polygon", "Square", "Circle"], methods: ["area", "sides", "label", "draw"] },
];

type Key = "A" | "B" | "C" | "D";
type P = { dom: number; methods: string[]; defs: Record<Key, string[]>; objs: Key[] };
const PARENT: Record<Key, Key | null> = { A: null, B: "A", C: "B", D: "A" };

function chain(k: Key): Key[] {
  const out: Key[] = [];
  for (let c: Key | null = k; c; c = PARENT[c]) out.push(c);
  return out;
}

function generateDefs(r: ReturnType<typeof prng>, nm: number, withD: boolean): Record<Key, string[]> {
  const idx = r.shuffle(Array.from({ length: nm }, (_, i) => i));
  // Guaranteed roles keep the mutations distinct: mc is overridden in C, mb only in B, md (if D) only in D.
  const mc = idx[0], mb = idx[1], md = idx[2];
  const B = new Set<number>([mb]), C = new Set<number>([mc]), D = new Set<number>();
  if (withD) D.add(md);
  for (let i = 0; i < nm; i++) {
    if (i === mb || i === md) continue;
    if (i !== mc && r.chance(0.3)) B.add(i);
    if (i === mc && r.chance(0.5)) B.add(i); // both B and C define it: C's wins
    if (withD && i !== mc && r.chance(0.35)) D.add(i);
  }
  const all = Array.from({ length: nm }, (_, i) => i);
  const toNames = (s: Iterable<number>) => [...s].sort((a, b) => a - b).map(String);
  return { A: toNames(all), B: toNames(B), C: toNames(C), D: toNames(D) };
}

function code(lang: Lang, p: P): string {
  const d = DOMAINS[p.dom];
  const name = (k: Key) => d.cls["ABCD".indexOf(k)];
  const keys: Key[] = p.defs.D.length ? ["A", "B", "C", "D"] : ["A", "B", "C"];
  const mname = (i: string) => p.methods[Number(i)];
  const objVar = (k: Key) => k.toLowerCase();
  if (lang === "python") {
    const lines: string[] = [];
    for (const k of keys) {
      const par = PARENT[k];
      lines.push(par ? `class ${name(k)}(${name(par)}):` : `class ${name(k)}:`);
      for (const m of p.defs[k]) lines.push(`    def ${mname(m)}(self): return "${name(k)}"`);
    }
    for (const k of p.objs) lines.push(`${objVar(k)} = ${name(k)}()`);
    for (const k of p.objs) lines.push(`print("${name(k)}:", ${p.methods.map((m) => `${objVar(k)}.${m}()`).join(", ")})`);
    return lines.join("\n");
  }
  if (lang === "java") {
    const extra: string[] = [];
    for (const k of keys) {
      const par = PARENT[k];
      extra.push(`    static class ${name(k)}${par ? ` extends ${name(par)}` : ""} {`);
      for (const m of p.defs[k]) extra.push(`        String ${mname(m)}() { return "${name(k)}"; }`);
      extra.push("    }");
    }
    const body: string[] = [];
    for (const k of p.objs) body.push(`        ${name(k)} ${objVar(k)} = new ${name(k)}();`);
    for (const k of p.objs) body.push(`        System.out.println("${name(k)}: " + ${p.methods.map((m) => `${objVar(k)}.${m}()`).join(' + " " + ')});`);
    return JAVA_MAIN(body.join("\n"), extra.join("\n"));
  }
  const extra: string[] = [];
  for (const k of keys) {
    const par = PARENT[k];
    extra.push(`struct ${name(k)}${par ? ` : ${name(par)}` : ""} {`);
    for (const m of p.defs[k]) extra.push(`    std::string ${mname(m)}() const { return "${name(k)}"; }`);
    extra.push("};");
  }
  const body: string[] = [];
  for (const k of p.objs) body.push(`    ${name(k)} ${objVar(k)};`);
  for (const k of p.objs) body.push(`    std::cout << "${name(k)}: " << ${p.methods.map((m) => `${objVar(k)}.${m}()`).join(' << " " << ')} << std::endl;`);
  return CPP_MAIN(body.join("\n"), extra.join("\n"), "#include <iostream>\n#include <string>");
}

function literal(lang: Lang, text: string): string {
  const lines = text.split("\n");
  if (lang === "python") return lines.map((l) => `print("${l}")`).join("\n");
  if (lang === "java") return JAVA_MAIN(lines.map((l) => `        System.out.println("${l}");`).join("\n"));
  return CPP_MAIN(lines.map((l) => `    std::cout << "${l}" << std::endl;`).join("\n"));
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-inherit-resolve-chain",
  version: "1",
  nodeIds: ["oop.inherit.types"],
  type: "output",
  subconcepts: ["single-inheritance", "multilevel-inheritance", "hierarchical-inheritance", "is-a-relationship"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 9187);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const dom = r.int(0, DOMAINS.length - 1);
    const nm = { easy: 2, medium: 3, hard: 3, exam_plus: 4 }[difficulty];
    const withD = difficulty === "hard" || difficulty === "exam_plus";
    const methods = DOMAINS[dom].methods.slice(0, nm);
    const defs = generateDefs(r, nm, withD);
    const objs: Key[] = { easy: ["C"], medium: ["C", "B"], hard: ["C", "B", "D"], exam_plus: ["C", "D", "B"] }[difficulty] as Key[];
    const p: P = { dom, methods, defs, objs };
    const d = DOMAINS[dom];
    const name = (k: Key) => d.cls["ABCD".indexOf(k)];
    const has = (k: Key, i: number) => defs[k].includes(String(i));

    const truth = (k: Key, i: number): Key => chain(k).find((c) => has(c, i))!;
    const resolvers: Record<string, (k: Key, i: number) => Key> = {
      truth,
      base: () => "A",
      skipMiddle: (k, i) => (k === "C" ? (has("C", i) ? "C" : "A") : truth(k, i)),
      selfName: (k) => k,
      sibling: (k, i) => (k !== "D" && truth(k, i) === "A" && has("D", i) ? "D" : truth(k, i)),
    };
    const out = (res: (k: Key, i: number) => Key) =>
      objs.map((k) => `${name(k)}: ${methods.map((_, i) => name(res(k, i))).join(" ")}`).join("\n");

    const codeBy: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      codeBy[l] = code(l, p);
      const hdr = (k: Key) => (l === "python" ? `class ${name(k)}(` : l === "java" ? `class ${name(k)} extends` : `struct ${name(k)} :`);
      lineTags[l] = tagLines(codeBy[l]!, [[hdr("B"), "single-inheritance"], [hdr("C"), "multilevel-inheritance"], [hdr("D"), "hierarchical-inheritance"], [`"${name("C")}: "`, "is-a-relationship"], [`"${name("C")}:"`, "is-a-relationship"]]);
    }
    const per = (text: string) => Object.fromEntries(LANGS.map((l) => [l, literal(l, text)]));
    const mutations = [
      { tag: "inherit-always-base", whyWrong: `This output runs ${name("A")}'s version for every call. A subclass's own definition (or the nearest ancestor's) replaces the base version for objects of that subclass.`, code: per(out(resolvers.base)) },
      { tag: "multilevel-middle-skipped", whyWrong: `This output jumps from ${name("C")} straight to ${name("A")}. In multilevel inheritance ${name("C")} also inherits everything ${name("B")} defines, so ${name("B")}'s version is found first.`, code: per(out(resolvers.skipMiddle)) },
      { tag: "inherited-method-reports-child", whyWrong: "This output assumes an inherited method returns the calling object's class name. The inherited body is the ancestor's code, so it returns the ancestor's name.", code: per(out(resolvers.selfName)) },
    ];
    if (withD) mutations.push({ tag: "sibling-shares-overrides", whyWrong: `This output lets ${name("D")}'s override affect ${name("B")} and ${name("C")}. Siblings that share a parent do not inherit from each other.`, code: per(out(resolvers.sibling)) });
    const shape = withD ? `${name("B")} and ${name("D")} both extend ${name("A")}, and ${name("C")} extends ${name("B")}` : `${name("B")} extends ${name("A")}, and ${name("C")} extends ${name("B")}`;
    return {
      params: p,
      stem: `${shape}. Each method returns the name of the class whose definition runs. What does the program print?`,
      difficulty,
      watchedVars: [],
      code: codeBy,
      lineTags,
      mutations,
      explain: (answer) => `A call runs the nearest definition found by walking up from the object's own class: ${name("C")} → ${name("B")} → ${name("A")}${withD ? `, and ${name("D")} → ${name("A")}` : ""}. Siblings never see each other's methods, and an inherited method still runs the ancestor's body. Output:\n` + answer,
    };
  },
};
