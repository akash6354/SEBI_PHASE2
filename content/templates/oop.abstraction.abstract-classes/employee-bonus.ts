/**
 * Output questions on an abstract base with a constructor, a field, a static counter, an abstract method
 * and a concrete "template method". Employee(pay) stores pay and counts objects; total() = pay + bonus()
 * with bonus() abstract; label() returns "E" unless overridden. Manager overrides bonus (pay / 2, integer)
 * and label ("M"); Intern overrides only bonus (a fixed amount), so it inherits label "E".
 * The answer comes from execution; wrong options are programs printing what each misreading predicts:
 * the abstract constructor never running, the inherited label reporting the child, pay shared by all
 * objects, and pay / 2 computed as a fraction.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { pm: number; pi: number; fix: number };

function program(lang: Lang, p: P): string {
  if (lang === "python") {
    return [
      "from abc import ABC, abstractmethod",
      "",
      "class Employee(ABC):",
      "    count = 0",
      "    def __init__(self, pay):",
      "        self.pay = pay",
      "        Employee.count += 1",
      "    @abstractmethod",
      "    def bonus(self): ...",
      "    def label(self):",
      '        return "E"',
      "    def total(self):",
      "        return self.pay + self.bonus()",
      "",
      "class Manager(Employee):",
      "    def bonus(self):",
      "        return self.pay // 2",
      "    def label(self):",
      '        return "M"',
      "",
      "class Intern(Employee):",
      "    def bonus(self):",
      `        return ${p.fix}`,
      "",
      `staff = [Manager(${p.pm}), Intern(${p.pi})]`,
      'print(" ".join(e.label() + str(e.total()) for e in staff), "count=" + str(Employee.count))',
    ].join("\n");
  }
  if (lang === "java") {
    const extra = [
      "    static abstract class Employee {",
      "        static int count = 0;",
      "        protected int pay;",
      "        Employee(int pay) { this.pay = pay; count++; }",
      "        abstract int bonus();",
      '        String label() { return "E"; }',
      "        int total() { return pay + bonus(); }",
      "    }",
      "    static class Manager extends Employee {",
      "        Manager(int pay) { super(pay); }",
      "        int bonus() { return pay / 2; }",
      '        String label() { return "M"; }',
      "    }",
      "    static class Intern extends Employee {",
      "        Intern(int pay) { super(pay); }",
      `        int bonus() { return ${p.fix}; }`,
      "    }",
    ].join("\n");
    return javaProg([
      `Employee[] staff = { new Manager(${p.pm}), new Intern(${p.pi}) };`,
      "StringBuilder sb = new StringBuilder();",
      'for (Employee e : staff) sb.append(e.label()).append(e.total()).append(" ");',
      'System.out.println(sb + "count=" + Employee.count);',
    ], extra);
  }
  const extra = [
    "struct Employee {",
    "    static int count;",
    "    int pay;",
    "    explicit Employee(int p) : pay(p) { count++; }",
    "    virtual ~Employee() = default;",
    "    virtual int bonus() const = 0;",
    '    virtual std::string label() const { return "E"; }',
    "    int total() const { return pay + bonus(); }",
    "};",
    "int Employee::count = 0;",
    "struct Manager : Employee {",
    "    explicit Manager(int p) : Employee(p) {}",
    "    int bonus() const override { return pay / 2; }",
    '    std::string label() const override { return "M"; }',
    "};",
    "struct Intern : Employee {",
    "    explicit Intern(int p) : Employee(p) {}",
    `    int bonus() const override { return ${p.fix}; }`,
    "};",
  ].join("\n");
  return cppProg([
    `Manager m(${p.pm});`,
    `Intern i(${p.pi});`,
    "const Employee *staff[] = { &m, &i };",
    'for (const Employee *e : staff) std::cout << e->label() << e->total() << " ";',
    'std::cout << "count=" << Employee::count << std::endl;',
  ], extra, "#include <iostream>\n#include <string>");
}

export const template: Template = {
  id: "tpl-abstract-employee",
  version: "1",
  nodeIds: ["oop.abstraction.abstract-classes"],
  type: "output",
  subconcepts: ["abstract-with-constructor", "pure-virtual", "python-abc"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 1777);
    const difficulty = difficultyOf(seed);
    const pm = r.int(20, 90) * 10 + (difficulty === "easy" ? 0 : r.pick([1, 3, 5, 7]));
    const pi = r.int(10, 40) * 10;
    const fix = r.int(2, 9) * 10;
    const p: P = { pm, pi, fix };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p);
      lineTags[l] = tagLines(code[l]!, [["count++", "abstract-with-constructor"], ["Employee.count += 1", "abstract-with-constructor"], ["= 0;", "pure-virtual"], ["@abstractmethod", "python-abc"], ["abstract int bonus", "pure-virtual"]]);
    }
    const out = (mt: number, it: number, il: string, count: number) => `M${mt} ${il}${it} count=${count}`;
    const lit = (text: string) => Object.fromEntries(LANGS3.map((l) => [l, literal(l, text)]));
    return {
      params: p,
      stem: `Abstract Employee stores pay and counts objects in its constructor; total() = pay + bonus(), and label() returns "E". Manager overrides bonus() as pay / 2 (integer division) and label() as "M"; Intern overrides only bonus() as ${fix}. A Manager(${pm}) and an Intern(${pi}) are created and each prints label() + total(), then the count. What is printed?`,
      difficulty,
      watchedVars: ["pay", "count"],
      code,
      lineTags,
      mutations: [
        { tag: "abstract-no-constructor", whyWrong: "This output never counts the objects, as if an abstract class had no constructor. Its constructor runs for every Manager and Intern through super(...) / the base initialiser.", code: lit(out(pm + Math.floor(pm / 2), pi + fix, "E", 0)) },
        { tag: "inherited-method-reports-child", whyWrong: "This output gives the Intern its own label. Intern does not override label(), so it inherits Employee's \"E\".", code: lit(out(pm + Math.floor(pm / 2), pi + fix, "I", 2)) },
        { tag: "instance-fields-shared", whyWrong: `This output uses the last pay (${pi}) for both objects. pay is an instance field: each object keeps its own.`, code: lit(out(pi + Math.floor(pi / 2), pi + fix, "E", 2)) },
        ...(pm % 2 ? [{ tag: "int-vs-float-division", whyWrong: `This output keeps the .5 of ${pm} / 2. Integer division (// in Python) drops it.`, code: lit(out(pm + pm / 2, pi + fix, "E", 2)) }] : []),
      ],
      explain: (answer) => `Manager: ${pm} + ${pm} / 2 = ${pm + Math.floor(pm / 2)} with label M. Intern: ${pi} + ${fix} = ${pi + fix}, and it inherits label E. The abstract constructor ran for both objects, so count = 2. Output: ${answer}`,
    };
  },
};
