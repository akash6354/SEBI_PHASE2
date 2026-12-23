/**
 * Output questions (C++, Java) on access that is visible at run time. C++: members of a struct are public by
 * default and of a class private; a friend function may read private members; a member function may read the
 * private members of ANOTHER object of the same class. Java: private is per class too — a method can read
 * other.secret. The program prints values gathered through these routes. Wrong options print what each
 * misreading predicts: private treated as per object, a friend treated as unable to read private members, and
 * the struct's members treated as private (read through accessors that return defaults).
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf, javaProg, literal } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type P = { a: number; b: number; s: number };

function program(lang: Lang, p: P): string {
  if (lang === "java") {
    const extra = [
      "    static class Box {",
      "        private int secret;",
      "        Box(int s) { secret = s; }",
      "        int sumWith(Box other) { return secret + other.secret; }",
      "        boolean sameAs(Box other) { return secret == other.secret; }",
      "    }",
    ].join("\n");
    return javaProg([`Box x = new Box(${p.a}), y = new Box(${p.b}), z = new Box(${p.a});`, 'System.out.println(x.sumWith(y) + " " + x.sameAs(z) + " " + y.sameAs(z));'], extra);
  }
  const extra = [
    `struct Point { int x = ${p.s}; };`,
    "class Box {",
    "    int secret;",
    "public:",
    "    explicit Box(int s) : secret(s) {}",
    "    int sumWith(const Box &other) const { return secret + other.secret; }",
    "    friend int peek(const Box &b);",
    "};",
    "int peek(const Box &b) { return b.secret * 10; }",
  ].join("\n");
  return cppProg([`Box x(${p.a}), y(${p.b});`, "Point pt;", 'std::cout << x.sumWith(y) << " " << peek(y) << " " << pt.x << std::endl;'], extra);
}

const LANGS: Lang[] = ["cpp", "java"];

export const template: Template = {
  id: "tpl-access-runtime",
  version: "1",
  nodeIds: ["oop.encap.access"],
  type: "output",
  subconcepts: ["cpp-struct-vs-class-default", "friend-cpp", "java-access-levels", "cpp-access-levels"],
  languages: LANGS,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 6977);
    const difficulty = difficultyOf(seed);
    const a = r.int(1, 40), b = r.int(41, 90), s = r.int(1, 99);
    void difficulty;
    const p: P = { a, b, s };
    const code: Partial<Record<Lang, string>> = { cpp: program("cpp", p), java: program("java", p) };
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {
      cpp: tagLines(code.cpp!, [["struct Point", "cpp-struct-vs-class-default"], ["friend int peek", "friend-cpp"], ["other.secret", "cpp-access-levels"]]),
      java: tagLines(code.java!, [["private int secret", "java-access-levels"], ["other.secret", "java-access-levels"]]),
    };
    const lit = (cpp: string | null, java: string | null) => Object.fromEntries([...(cpp ? [["cpp", literal("cpp", cpp)]] : []), ...(java ? [["java", literal("java", java)]] : [])]);
    return {
      params: p,
      stem: `C++: Box has a private int secret, sumWith(other) returns secret + other.secret, and a friend peek(b) returns b.secret * 10; Point is a struct with int x = ${s}. The program prints x.sumWith(y), peek(y) and pt.x for Box x(${a}), y(${b}). Java: Box has a private secret; sumWith(other) and sameAs(other) read other.secret; it prints x.sumWith(y), x.sameAs(z), y.sameAs(z) with x = Box(${a}), y = Box(${b}), z = Box(${a}). What is printed?`,
      difficulty: difficultyOf(seed),
      watchedVars: ["secret"],
      code,
      lineTags,
      mutations: [
        { tag: "private-per-object", whyWrong: "This output lets a method see only its own object's private field (treating other.secret as 0). Access is per CLASS: any Box method may read any Box's private members.", code: lit(`${a} ${b * 10} ${s}`, `${a} false false`) },
        { tag: "friend-inherited-or-mutual", whyWrong: "C++: this output denies the friend function the private value (0). A friend declared in the class may read its private members.", code: lit(`${a + b} 0 ${s}`, null) },
        { tag: "cpp-class-default-public", whyWrong: "This output mixes up the defaults: it treats the struct's member as hidden (0) and the class's as visible. Struct members are public by default, class members private.", code: lit(`${a + b} ${b * 10} 0`, null) },
        { tag: "default-equals-content", whyWrong: "Java: this output compares the boxes as unequal even with equal secrets. sameAs reads other.secret directly and compares the values.", code: lit(null, `${a + b} false false`.replace("false false", `false ${a === b}`)) },
        { tag: "private-access-in-subclass", whyWrong: "Java: this output adds the secrets of x with itself, as if other.secret were unreachable and the method fell back on its own field.", code: lit(null, `${2 * a} true false`) },
      ],
      explain: (answer, lang) => (lang === "cpp" ? "Private members are visible to all member functions of the class (for any object) and to friends; struct members are public." : "private restricts access to code inside the class, for any object of it.") + ` Output: ${answer}`,
    };
  },
};
