/**
 * Output questions on access control: private is per CLASS, not per object (a method may read and change the
 * private fields of another object of its class), and a getter that returns an internal array hands out the
 * array itself, so callers can change private state through it. C++ (class members private by default),
 * Java (private fields) and Python (name-mangled __fields, reachable inside the class for any instance).
 * The correct answer comes from execution; each wrong option is a small program printing what a learner with
 * that misreading predicts for these exact numbers.
 */
import { prng, tagLines, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { A: number; B: number; x1: number; x2: number; poke: number };

function cpp(p: P): string {
  return [
    "#include <iostream>",
    "class Acc {",
    "    int bal;",
    "    int hist[3] = {0, 0, 0};",
    "    int n = 0;",
    "public:",
    "    explicit Acc(int b) : bal(b) {}",
    "    void transfer(Acc &to, int x) {",
    "        bal -= x;",
    "        to.bal += x;",
    "        hist[n++ % 3] = -x;",
    "        to.hist[to.n++ % 3] = x;",
    "    }",
    "    int *history() { return hist; }",
    "    int balance() const { return bal; }",
    "};",
    "int main() {",
    `    Acc a(${p.A}), b(${p.B});`,
    `    a.transfer(b, ${p.x1});`,
    `    b.transfer(a, ${p.x2});`,
    "    int *h = a.history();",
    `    h[0] = ${p.poke};`,
    "    std::cout << \"a=\" << a.balance() << \" b=\" << b.balance() << \" h0=\" << a.history()[0] << std::endl;",
    "    return 0;",
    "}",
  ].join("\n");
}

function java(p: P): string {
  return JAVA_MAIN(
    [
      `        Acc a = new Acc(${p.A}), b = new Acc(${p.B});`,
      `        a.transfer(b, ${p.x1});`,
      `        b.transfer(a, ${p.x2});`,
      "        int[] h = a.history();",
      `        h[0] = ${p.poke};`,
      "        System.out.println(\"a=\" + a.balance() + \" b=\" + b.balance() + \" h0=\" + a.history()[0]);",
    ].join("\n"),
    [
      "    static class Acc {",
      "        private int bal;",
      "        private int[] hist = new int[3];",
      "        private int n = 0;",
      "        Acc(int b) { bal = b; }",
      "        void transfer(Acc to, int x) {",
      "            bal -= x;",
      "            to.bal += x;",
      "            hist[n++ % 3] = -x;",
      "            to.hist[to.n++ % 3] = x;",
      "        }",
      "        int[] history() { return hist; }",
      "        int balance() { return bal; }",
      "    }",
    ].join("\n"),
  );
}

function python(p: P): string {
  return [
    "class Acc:",
    "    def __init__(self, b):",
    "        self.__bal = b",
    "        self.__hist = [0, 0, 0]",
    "        self.__n = 0",
    "    def transfer(self, to, x):",
    "        self.__bal -= x",
    "        to.__bal += x",
    "        self.__hist[self.__n % 3] = -x",
    "        self.__n += 1",
    "        to.__hist[to.__n % 3] = x",
    "        to.__n += 1",
    "    def history(self):",
    "        return self.__hist",
    "    def balance(self):",
    "        return self.__bal",
    `a, b = Acc(${p.A}), Acc(${p.B})`,
    `a.transfer(b, ${p.x1})`,
    `b.transfer(a, ${p.x2})`,
    "h = a.history()",
    `h[0] = ${p.poke}`,
    "print(f\"a={a.balance()} b={b.balance()} h0={a.history()[0]}\")",
  ].join("\n");
}

function literal(lang: Lang, text: string): string {
  if (lang === "python") return `print("${text}")`;
  if (lang === "java") return JAVA_MAIN(`        System.out.println("${text}");`);
  return CPP_MAIN(`    std::cout << "${text}" << std::endl;`);
}

const LANGS: Lang[] = ["cpp", "java", "python"];

export const template: Template = {
  id: "tpl-private-per-class",
  version: "1",
  nodeIds: ["oop.encap.access"],
  type: "output",
  subconcepts: ["java-access-levels", "cpp-access-levels", "cpp-struct-vs-class-default"],
  languages: LANGS,
  seeds: 80,
  generate(seed) {
    const r = prng(seed + 5555);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const A = r.int(5, 20) * 10, B = r.int(5, 20) * 10;
    const x1 = r.int(1, 9) * 5, x2 = r.int(1, 9) * 5;
    if (x1 === x2) return null;
    const poke = r.int(90, 99);
    const p: P = { A, B, x1, x2, poke };
    const code: Partial<Record<Lang, string>> = { cpp: cpp(p), java: java(p), python: python(p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) lineTags[l] = tagLines(code[l]!, [["to.bal", "java-access-levels"], ["to.__bal", "java-access-levels"], ["history()", "cpp-access-levels"], ["class Acc {", "cpp-struct-vs-class-default"]]);
    const per = (text: string) => Object.fromEntries(LANGS.map((l) => [l, literal(l, text)]));
    const fmt = (a: number, b: number, h0: number) => `a=${a} b=${b} h0=${h0}`;
    return {
      params: p,
      stem: `Two accounts start with ${A} and ${B}. a transfers ${x1} to b, then b transfers ${x2} to a; transfer() updates both accounts' private fields. Then the array returned by a.history() is changed from outside. What is printed?`,
      difficulty,
      watchedVars: [],
      code,
      lineTags,
      mutations: [
        { tag: "private-per-object", whyWrong: "This output assumes transfer() cannot touch the OTHER account's private fields. Access is checked per class: code inside Acc may use the private members of any Acc object, so the receiving balance changes too.", code: per(fmt(A - x1, B - x2, poke)) },
        { tag: "private-per-object", whyWrong: "This output expects a compile (or attribute) error for to.bal. Inside the class, another object's private members are accessible.", code: per("Compile error") },
        { tag: "getter-leaks-internal-ref", whyWrong: "This output assumes the private array is safe from outside changes. history() returns the array itself (a reference/pointer), so h[0] = … changes a's private history.", code: per(fmt(A - x1 + x2, B + x1 - x2, -x1)) },
        { tag: "private-per-object", whyWrong: "This output combines both misreadings: the other account is assumed untouched and the returned array is assumed to be a copy.", code: per(fmt(A - x1, B - x2, -x1)) },
      ],
      explain: (answer) => `Private means private to the class, so transfer() updates both objects: a = ${A} − ${x1} + ${x2}, b = ${B} + ${x1} − ${x2}. history() returns the internal array itself, so h[0] = ${poke} overwrites a's first entry (−${x1}). Output: ${answer}`,
    };
  },
};
