/**
 * Output questions on what char arithmetic PRINTS. c + n promotes to int (prints a number in C++/Java;
 * Python needs ord), a cast back to char prints a letter, c - 'a' + 1 is the alphabet position, and
 * ch - '0' + m turns a digit character into its value. Wrong options are executed mutations of one
 * expression: the int sum printed as a char, the char cast dropped, a 0-based position, the digit's code.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { LANGS3, MEDIUM_SEEDS, cppProg, difficultyOf, javaProg } from "@/lib/templates/kit";
import type { Lang } from "@/lib/content/schemas";

type Mut = null | "sumAsChar" | "castLost" | "zeroBased" | "digitCode";
type P = { c: string; n: number; ch: string; m: number };

function program(lang: Lang, p: P, mu: Mut): string {
  const pos = mu === "zeroBased" ? "" : " + 1";
  if (lang === "python") {
    const a = mu === "sumAsChar" ? "chr(ord(c) + n)" : "ord(c) + n";
    const b = mu === "castLost" ? "ord(c) + n" : "chr(ord(c) + n)";
    const d = mu === "digitCode" ? "ord(ch) + m" : "ord(ch) - ord('0') + m";
    return [`c, ch = '${p.c}', '${p.ch}'`, `n, m = ${p.n}, ${p.m}`, `print(${a}, ${b}, ord(c) - ord('a')${pos}, ${d})`].join("\n");
  }
  if (lang === "java") {
    const a = mu === "sumAsChar" ? "(char) (c + n)" : "(c + n)";
    const b = mu === "castLost" ? "(c + n)" : "(char) (c + n)";
    const d = mu === "digitCode" ? "(ch + m)" : "(ch - '0' + m)";
    return javaProg([`char c = '${p.c}', ch = '${p.ch}';`, `int n = ${p.n}, m = ${p.m};`, `System.out.println(${a} + " " + ${b} + " " + (c - 'a'${pos}) + " " + ${d});`]);
  }
  const a = mu === "sumAsChar" ? "static_cast<char>(c + n)" : "c + n";
  const b = mu === "castLost" ? "c + n" : "static_cast<char>(c + n)";
  const d = mu === "digitCode" ? "ch + m" : "ch - '0' + m";
  return cppProg([`char c = '${p.c}', ch = '${p.ch}';`, `int n = ${p.n}, m = ${p.m};`, `std::cout << ${a} << " " << ${b} << " " << c - 'a'${pos} << " " << ${d} << std::endl;`]);
}

export const template: Template = {
  id: "tpl-char-int-print",
  version: "1",
  nodeIds: ["str.ops.char-arith"],
  type: "output",
  subconcepts: ["char-int-printing", "char-to-digit", "ord-chr"],
  languages: LANGS3,
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 5113);
    const difficulty = difficultyOf(seed);
    const c = String.fromCharCode(97 + r.int(0, 22));
    const p: P = { c, n: r.int(1, 3), ch: String(r.int(1, 9)), m: r.int(1, 6) };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS3) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["print", "char-int-printing"], ["std::cout", "char-int-printing"]]);
    }
    const mut = (m: Mut) => Object.fromEntries(LANGS3.map((l) => [l, program(l, p, m)]));
    return {
      params: p,
      stem: `c = '${c}' and ch = '${p.ch}'. The program prints c + ${p.n} as a number, the same sum cast back to a character, c's position in the alphabet counting 'a' as 1, and ch's digit value plus ${p.m}. What is printed?`,
      difficulty,
      watchedVars: ["c", "ch", "n", "m"],
      code,
      lineTags,
      mutations: [
        { tag: "char-plus-int-stays-char", whyWrong: "This output prints c + n as a letter. Adding an int to a char promotes it to int, so the sum prints as a number (Python: ord(c) + n is an int).", code: mut("sumAsChar") },
        { tag: "char-cast-shows-code", whyWrong: "This output prints the second value as a number. Casting the sum back to char (chr in Python) prints the character itself.", code: mut("castLost") },
        { tag: "zero-vs-one-indexing", whyWrong: "This output gives the 0-based offset c - 'a'. Counting 'a' as 1 needs c - 'a' + 1.", code: mut("zeroBased") },
        { tag: "char-code-as-digit", whyWrong: `This output adds ${p.m} to the character code of '${p.ch}' (${p.ch.charCodeAt(0)}). Its digit value is ch - '0'.`, code: mut("digitCode") },
      ],
      explain: (answer) => `'${c}' has code ${c.charCodeAt(0)}; char + int is an int. Casting back gives a character. c - 'a' + 1 is the 1-based position and ch - '0' is the digit's value. Output: ${answer}`,
    };
  },
};
