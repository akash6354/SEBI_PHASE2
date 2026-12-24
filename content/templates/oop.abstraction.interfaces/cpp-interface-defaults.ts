/**
 * Output questions (C++) on interface-style classes: Speaker is a pure interface (speak() = 0); Mover has a virtual
 * speed() with a default body. Dog implements both and overrides speed(); Fish implements Mover only and keeps the
 * default. Calls go through Speaker& / Mover& references and a total over a mixed list. Wrong options are executed
 * mutations: Dog's override removed (default assumed to win), Fish's inherited default replaced by 0 (defaults not
 * inherited), and Dog's speed computed as Mover::speed() + its own value (base call misread).
 */
import { cppProg, programTemplate } from "@/lib/templates/kit";

type P = { D: number; X: number; word: string };

function program(_lang: string, p: P, mut: string | null): string {
  const dogSpeed = mut === "superAdd" ? `Mover::speed() + ${p.X}` : String(p.X);
  const extra = [
    "struct Speaker {",
    "    virtual std::string speak() const = 0;",
    "    virtual ~Speaker() = default;",
    "};",
    "struct Mover {",
    `    virtual int speed() const { return ${p.D}; }`,
    "    virtual ~Mover() = default;",
    "};",
    "struct Dog : Speaker, Mover {",
    `    std::string speak() const override { return "${p.word}"; }`,
    ...(mut === "noOverride" ? [] : [`    int speed() const override { return ${dogSpeed}; }`]),
    "};",
    "struct Fish : Mover {",
    ...(mut === "fishZero" ? ["    int speed() const override { return 0; }"] : []),
    "};",
  ].join("\n");
  return cppProg(
    [
      "Dog dog;",
      "Fish fish;",
      "const Speaker& s = dog;",
      "const Mover* movers[] = {&dog, &fish, &dog};",
      "int total = 0;",
      "for (const Mover* m : movers) total += m->speed();",
      'std::cout << s.speak() << " " << movers[0]->speed() << " " << movers[1]->speed() << " " << total << std::endl;',
    ],
    extra,
    "#include <iostream>\n#include <string>",
  );
}

export const template = programTemplate<P>({
  id: "tpl-cpp-interface-defaults",
  nodeIds: ["oop.abstraction.interfaces"],
  type: "output",
  subconcepts: ["multiple-interfaces", "default-methods"],
  languages: ["cpp"],
  salt: 6271,
  seeds: 96,
  build(r) {
    const D = r.int(1, 9);
    let X = r.int(2, 20);
    if (X === D) X += 1;
    const word = r.pick(["woof", "arf", "bark", "yip", "ruff"]);
    return { D, X, word };
  },
  program,
  stem: (p) =>
    `C++: Speaker has a pure virtual speak(); Mover has a virtual speed() returning ${p.D} by default. Dog implements both (speak returns "${p.word}", speed returns ${p.X}); Fish derives from Mover only and overrides nothing. Through a Speaker& to the dog and Mover pointers to dog, fish and dog again, the program prints the speech, the first two speeds and the total speed. What is printed?`,
  watchedVars: ["total"],
  lineTags: [["virtual int speed() const", "default-methods"], ["struct Dog : Speaker, Mover", "multiple-interfaces"]],
  mutations: (p) => [
    { mut: "noOverride", tag: "default-beats-override", whyWrong: `This output uses Mover's default for the dog. Dog overrides speed(), so through any Mover pointer the dog's speed is ${p.X}.` },
    { mut: "fishZero", tag: "interface-not-inherited", whyWrong: `This output gives the fish speed 0. Fish inherits Mover's default speed(), which returns ${p.D}.` },
    { mut: "superAdd", tag: "interface-super-call-misread", whyWrong: `This output adds the default to the dog's speed. Dog::speed() simply returns ${p.X}; it never calls Mover::speed().` },
  ],
  explain: (p, answer) => `Virtual calls reach Dog's override (${p.X}); Fish inherits the default (${p.D}); total = ${p.X} + ${p.D} + ${p.X}. Output: ${answer}`,
});
