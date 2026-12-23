/**
 * Output questions (Java) on field hiding. P declares name and getName(); C extends P, declares its own name,
 * overrides getName() and exposes super.name; K extends P, declares its own name but does NOT override
 * getName(), so the inherited getter still reads P's field. Accesses go through P-typed and own-typed
 * references. The answer comes from execution; wrong options print what each misreading predicts.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, difficultyOf, javaProg, literal } from "@/lib/templates/kit";

const ACC = ["r.name", "r.getName()", "((C) r).name", "((C) r).parent()", "k.getName()", "k.name", "((P) k).name"] as const;
type Acc = (typeof ACC)[number];
type P = { pn: string; cn: string; kn: string; acc: Acc[] };

function program(p: P): string {
  const extra = [
    "    static class P {",
    `        String name = "${p.pn}";`,
    "        String getName() { return name; }",
    "    }",
    "    static class C extends P {",
    `        String name = "${p.cn}";`,
    "        @Override String getName() { return name; }",
    "        String parent() { return super.name; }",
    "    }",
    "    static class K extends P {",
    `        String name = "${p.kn}";`,
    "    }",
  ].join("\n");
  return javaProg(["P r = new C();", "K k = new K();", `System.out.println(${p.acc.join(' + " " + ')});`], extra);
}

export const template: Template = {
  id: "tpl-hidden-fields",
  version: "1",
  nodeIds: ["oop.traps.field-hiding"],
  type: "output",
  subconcepts: ["field-hiding", "field-access-declared-type", "super-field-access"],
  languages: ["java"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5779);
    const difficulty = difficultyOf(seed);
    const [pn, cn, kn] = r.shuffle(["par", "kid", "base", "sub", "top", "low", "pa", "ch"]).slice(0, 3);
    const n = { easy: 3, medium: 4, hard: 5, exam_plus: 6 }[difficulty];
    const must: Acc[] = ["r.name", "k.getName()"];
    const acc = r.shuffle([...must, ...r.shuffle(ACC.filter((a) => !must.includes(a))).slice(0, n - 2)]);
    const p: P = { pn, cn, kn, acc };
    const code = { java: program(p) };
    const lineTags = { java: tagLines(code.java, [[`String name = "${cn}"`, "field-hiding"], ["P r = new C()", "field-access-declared-type"], ["super.name", "super-field-access"]]) };
    const truth: Record<Acc, string> = { "r.name": pn, "r.getName()": cn, "((C) r).name": cn, "((C) r).parent()": pn, "k.getName()": pn, "k.name": kn, "((P) k).name": pn };
    const line = (over: Partial<Record<Acc, string>>) => acc.map((a) => over[a] ?? truth[a]).join(" ");
    const lit = (t: string) => ({ java: literal("java", t) });
    return {
      params: p,
      stem: `Java: P has name = "${pn}" and getName() returning name. C extends P with its own name = "${cn}", an overriding getName(), and parent() returning super.name. K extends P with its own name = "${kn}" and no getName(). With P r = new C() and K k = new K(), what does printing ${acc.join(", ")} (space-separated) show?`,
      difficulty,
      watchedVars: ["r", "k"],
      code,
      lineTags,
      mutations: [
        { tag: "field-overridden", whyWrong: `This output reads the object's own field through every reference. Fields are hidden, not overridden: r.name uses the declared type P, giving "${pn}".`, code: lit(line({ "r.name": cn, "((P) k).name": kn })) },
        { tag: "inherited-method-reports-child", whyWrong: `This output lets K's inherited getName() read K's field. The getter is written in P, so the name it reads is P's field, "${pn}".`, code: lit(line({ "k.getName()": kn })) },
        { tag: "field-hiding-replaces", whyWrong: `This output treats the subclass field as replacing P's. Both fields exist side by side; P's code and P-typed accesses still see "${pn}".`, code: lit(line({ "r.name": cn, "((C) r).parent()": cn, "k.getName()": kn, "((P) k).name": kn })) },
      ],
      explain: (answer) => `A field access uses the declared type of the expression; a method call uses the object. An inherited (not overridden) getter reads the field of the class it was written in. Output: ${answer}`,
    };
  },
};
