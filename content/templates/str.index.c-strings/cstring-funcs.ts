/**
 * Output questions on <cstring> functions in C++: strcat appends into the destination buffer, strlen counts
 * up to the '\0', sizeof is the declared buffer size, strchr returns a POINTER (p - buf is its index), and
 * strcmp returns 0 for equal strings. Wrong options are executed mutations: sizeof replaced by strlen,
 * strcat treated as leaving the buffer alone, the strchr index read 1-based, strcmp's 0 read as "not equal".
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import { MEDIUM_SEEDS, cppProg, difficultyOf } from "@/lib/templates/kit";

type Mut = null | "sizeofLen" | "catNoop" | "chrOneBased" | "cmpTruthy";
type P = { a: string; b: string; size: number; ch: string; eq: string };

function program(p: P, m: Mut): string {
  return cppProg([
    `char buf[${p.size}] = "${p.a}";`,
    ...(m === "catNoop" ? [] : [`std::strcat(buf, "${p.b}");`]),
    `const char *hit = std::strchr(buf, '${p.ch}');`,
    `long idx = hit ? (hit - buf)${m === "chrOneBased" ? " + 1" : ""} : -1;`,
    `int same = ${m === "cmpTruthy" ? `std::strcmp(buf, "${p.eq}") ? 1 : 0` : `std::strcmp(buf, "${p.eq}") == 0 ? 1 : 0`};`,
    `std::cout << buf << " " << std::strlen(buf) << " " << ${m === "sizeofLen" ? "std::strlen(buf)" : "sizeof(buf)"} << " " << idx << " " << same << std::endl;`,
  ], "", "#include <cstring>\n#include <iostream>");
}

export const template: Template = {
  id: "tpl-cstring-funcs",
  version: "1",
  nodeIds: ["str.index.c-strings"],
  type: "output",
  subconcepts: ["string-functions-c", "strlen-vs-sizeof", "null-terminator", "buffer-size-plus-one"],
  languages: ["cpp"],
  seeds: MEDIUM_SEEDS,
  generate(seed) {
    const r = prng(seed + 4447);
    const difficulty = difficultyOf(seed);
    const letters = r.shuffle([..."abcdefghkmnprstw"]);
    const la = r.int(2, 4), lb = r.int(1, 3);
    const a = letters.slice(0, la).join(""), b = letters.slice(la, la + lb).join("");
    const size = r.int(la + lb + 2, 16);
    const whole = a + b;
    const ch = difficulty === "easy" ? whole[r.int(0, la - 1)] : whole[r.int(la, la + lb - 1)];
    const eq = r.chance(0.5) ? whole : a;
    const p: P = { a, b, size, ch, eq };
    const code = { cpp: program(p, null) };
    const lineTags = { cpp: tagLines(code.cpp, [["strcat", "string-functions-c"], ["sizeof(buf)", "strlen-vs-sizeof"], [`char buf[${size}]`, "buffer-size-plus-one"], ["strchr", "string-functions-c"]]) };
    const mut = (m: Mut) => ({ cpp: program(p, m) });
    return {
      params: p,
      stem: `char buf[${size}] = "${a}"; then strcat(buf, "${b}"). The program prints buf, strlen(buf), sizeof(buf), the index of the first '${ch}' found by strchr, and 1 if strcmp(buf, "${eq}") reports equal. What is printed?`,
      difficulty,
      watchedVars: ["buf", "idx", "same"],
      code,
      lineTags,
      mutations: [
        { tag: "sizeof-equals-strlen", whyWrong: `This output prints strlen for sizeof. sizeof(buf) is the declared array size, ${size}, however much of it is used.`, code: mut("sizeofLen") },
        { tag: "c-string-func-misread", whyWrong: `This output leaves buf as "${a}". strcat writes "${b}" onto the end of buf itself.`, code: mut("catNoop") },
        { tag: "zero-vs-one-indexing", whyWrong: "This output counts the strchr position from 1. hit - buf is the 0-based index.", code: mut("chrOneBased") },
        { tag: "strcmp-truthy-equal", whyWrong: "This output treats a non-zero strcmp as 'equal'. strcmp returns 0 when the strings are equal.", code: mut("cmpTruthy") },
      ],
      explain: (answer) => `After strcat buf holds "${whole}" (${whole.length} characters plus '\\0' in a ${size}-byte array). strchr returns a pointer; subtracting buf gives the index. strcmp returns 0 for equal strings. Output: ${answer}`,
    };
  },
};
