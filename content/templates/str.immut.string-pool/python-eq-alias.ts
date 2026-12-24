/**
 * Output questions on comparing strings in Python: b is built at run time by joining pieces of a word, c = a is an
 * alias, d is b round-tripped through upper() and lower(). The program prints a == b, c is a, a == d and the
 * length of b. Only behaviour the language defines is printed (value equality and aliasing), never the identity
 * of two separately built equal strings, which is an interpreter detail. Wrong options are executed mutations:
 * identity used instead of equality, a case change left in place, and the number of pieces taken as the length.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { word: string; cuts: number[] };

const WORDS = ["market", "rupee", "ledger", "broker", "equity", "credit", "audit", "rating", "spread", "margin", "option", "bond", "index", "hedge", "yield", "asset", "lender", "trader", "basket", "pledge"];

function program(_lang: string, p: P, mut: string | null): string {
  const pieces: string[] = [];
  let last = 0;
  for (const c of [...p.cuts, p.word.length]) { pieces.push(p.word.slice(last, c)); last = c; }
  return [
    `a = "${p.word}"`,
    `pieces = [${pieces.map((s) => `"${s}"`).join(", ")}]`,
    'b = "".join(pieces)',
    "c = a",
    mut === "caseKept" ? "d = b.upper()" : "d = b.upper().lower()",
    `print(${mut === "identity" ? "a is b" : "a == b"}, c is a, a == d, ${mut === "pieceCount" ? "len(pieces)" : "len(b)"})`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-python-eq-alias",
  nodeIds: ["str.immut.string-pool"],
  type: "output",
  subconcepts: ["python-string-is"],
  languages: ["python"],
  salt: 3301,
  seeds: 120,
  build(r) {
    const word = r.pick(WORDS);
    const k = r.int(1, Math.min(3, word.length - 2));
    const cuts = r.shuffle(Array.from({ length: word.length - 1 }, (_, i) => i + 1)).slice(0, k).sort((x, y) => x - y);
    return { word, cuts };
  },
  program,
  stem: (p) => `a = "${p.word}"; b is built at run time with "".join(...) from pieces of the same word; c = a; d = b.upper().lower(). The program prints a == b, c is a, a == d and len(b). What is printed?`,
  watchedVars: ["a", "b", "c", "d"],
  lineTags: [["a == b", "python-string-is"], ["c is a", "python-string-is"]],
  mutations: () => [
    { mut: "identity", tag: "python-is-for-strings", whyWrong: "This output tests a is b. Two strings built separately need not be the same object; == compares their characters and is True here." },
    { mut: "caseKept", tag: "python-is-vs-eq", whyWrong: "This output compares a with the UPPER-case copy. upper() then lower() gives back the original lower-case text, which equals a." },
    { mut: "pieceCount", tag: "count-miscount", whyWrong: "This output counts the pieces that were joined. len(b) is the number of characters in the joined string." },
  ],
  explain: (p, answer) => `== compares characters, so the joined string equals "${p.word}"; c is another name for a, so c is a is True; case conversion there and back restores the text. Output: ${answer}`,
});
