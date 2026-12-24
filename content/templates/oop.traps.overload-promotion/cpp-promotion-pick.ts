/**
 * Output questions (C++) on which overload runs. f is overloaded on int, long and double (returning tagged names);
 * it is called with a sequence of arguments drawn from char, short, bool, int, long, float and double variables. C++
 * prefers an exact match, then a promotion (char/short/bool → int, float → double), then a conversion. Wrong options
 * are executed mutations that add an overload a learner might imagine is chosen: f(char), f(float) or f(short).
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type Arg = { t: string; v: string };
type P = { args: Arg[]; ti: string; tl: string; td: string };

const POOL: Arg[] = [
  { t: "char", v: "'a'" },
  { t: "short", v: "2" },
  { t: "bool", v: "true" },
  { t: "int", v: "3" },
  { t: "long", v: "4L" },
  { t: "float", v: "1.5f" },
  { t: "double", v: "2.5" },
];

function program(_lang: string, p: P, mut: string | null): string {
  const extra = [
    `std::string f(int) { return "${p.ti}"; }`,
    `std::string f(long) { return "${p.tl}"; }`,
    `std::string f(double) { return "${p.td}"; }`,
    ...(mut === "charExact" ? ['std::string f(char) { return "char"; }'] : []),
    ...(mut === "floatExact" ? ['std::string f(float) { return "float"; }'] : []),
    ...(mut === "shortExact" ? ['std::string f(short) { return "short"; }'] : []),
  ].join("\n");
  const decls = p.args.map((a, i) => `${a.t} a${i} = ${a.v};`);
  const out = 'std::cout << ' + p.args.map((_, i) => `f(a${i})`).join(' << " " << ') + " << std::endl;";
  return cppProg([...decls, out], extra, "#include <iostream>\n#include <string>");
}

export const template = programTemplate<P>({
  id: "tpl-cpp-promotion-pick",
  nodeIds: ["oop.traps.overload-promotion"],
  type: "output",
  subconcepts: ["char-to-int-promotion", "float-double-literal"],
  languages: ["cpp"],
  salt: 6203,
  seeds: 120,
  build(r) {
    const must = POOL.filter((a) => a.t === "char" || a.t === "float" || a.t === "short");
    const others = r.shuffle(POOL.filter((a) => !must.includes(a))).slice(0, 2);
    const args = r.shuffle([...must, ...others]);
    const [ti, tl, td] = r.shuffle(["I", "L", "D", "N", "W", "R"]).slice(0, 3);
    return { args, ti, tl, td };
  },
  program,
  stem: (p) =>
    `C++: f(int) returns "${p.ti}", f(long) returns "${p.tl}" and f(double) returns "${p.td}". The program calls f with variables of types ${p.args.map((a) => a.t).join(", ")} (in that order) and prints the results. What is printed?`,
  watchedVars: [],
  lineTags: [["std::string f(int)", "char-to-int-promotion"], ["std::string f(double)", "float-double-literal"]],
  mutations: (p) => [
    { mut: "charExact", tag: "char-is-string", whyWrong: `This output treats char as having its own overload. There is no f(char): a char is PROMOTED to int, so it gets "${p.ti}".` },
    { mut: "floatExact", tag: "float-literal-default", whyWrong: `This output assumes an f(float). There is none: a float is promoted to double, giving "${p.td}".` },
    { mut: "shortExact", tag: "widening-target-wrong", whyWrong: `This output assumes short keeps its own overload. short is promoted to int ("${p.ti}"), not converted to long.` },
  ],
  explain: (p, answer) =>
    `Exact match first, then promotion: char, short and bool become int ("${p.ti}"), float becomes double ("${p.td}"); int, long and double match exactly. Output: ${answer}`,
});
