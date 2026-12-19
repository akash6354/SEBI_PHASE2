/**
 * Output questions on greedy vs lazy quantifiers (Python re.findall / Java Matcher.find loop), three lines:
 *   1. <.+>  greedy — one match from the first < to the LAST >;
 *   2. <.+?> lazy   — each tag separately (the shortest match that works);
 *   3. a.*b  greedy with backtracking — runs to the LAST b, giving back the characters after it.
 * Wrong options are executed mutations, one per line: greedy treated as lazy, lazy treated as greedy, and greedy
 * treated as consuming everything without backtracking to the final b.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type P = { s1: string; s2: string; s3: string };
type Mut = null | "greedyShort" | "lazyLong" | "noBacktrack";

function pats(mut: Mut): [string, string, string] {
  return [mut === "greedyShort" ? "<.+?>" : "<.+>", mut === "lazyLong" ? "<.+>" : "<.+?>", mut === "noBacktrack" ? "a.*" : "a.*b"];
}

function java(p: P, mut: Mut): string {
  const ps = pats(mut);
  const ss = [p.s1, p.s2, p.s3];
  return [
    "import java.util.*;",
    "import java.util.regex.*;",
    "public class Main {",
    "    static String all(String pat, String s) {",
    "        Matcher m = Pattern.compile(pat).matcher(s);",
    "        List<String> out = new ArrayList<>();",
    "        while (m.find()) out.add(m.group());",
    '        return out.isEmpty() ? "-" : String.join(" | ", out);',
    "    }",
    "    public static void main(String[] args) {",
    ...ps.map((pt, i) => `        System.out.println("${i + 1}: " + all("${pt}", "${ss[i]}"));`),
    "    }",
    "}",
  ].join("\n");
}

function python(p: P, mut: Mut): string {
  const ps = pats(mut);
  const ss = [p.s1, p.s2, p.s3];
  return [
    "import re",
    "def all_(pat, s):",
    "    out = re.findall(pat, s)",
    '    return " | ".join(out) if out else "-"',
    ...ps.map((pt, i) => `print("${i + 1}:", all_(r"${pt}", "${ss[i]}"))`),
  ].join("\n");
}

function program(lang: Lang, p: P, mut: Mut): string {
  return lang === "python" ? python(p, mut) : java(p, mut);
}

const LANGS: Lang[] = ["python", "java"];
const TAGS = ["b", "i", "p", "td", "li", "em", "h1"];
const WORDS = ["buy", "sell", "risk", "fund", "bond", "cash", "gold", "rate"];
const FILL = "cdefghkmnpqrstuvwxyz0123456789"; // no 'a' or 'b' so line 3 is controlled

export const template: Template = {
  id: "tpl-re-greedy-lazy",
  version: "1",
  nodeIds: ["str.regex.greedy-lazy"],
  type: "output",
  subconcepts: ["greedy-quantifier", "lazy-quantifier", "greedy-backtracking"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 5757);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const tagged = (n: number) => Array.from({ length: n }, () => { const t = r.pick(TAGS); return `<${t}>${r.pick(WORDS)}</${t}>`; }).join(" ");
    const nTags = difficulty === "easy" ? 1 : 2;
    const s1 = tagged(nTags);
    const s2 = tagged(nTags);
    const F = (k: number) => Array.from({ length: k }, () => FILL[r.int(0, FILL.length - 1)]).join("");
    const bs = difficulty === "exam_plus" ? 3 : 2;
    let s3 = F(r.int(1, 2)) + "a";
    for (let i = 0; i < bs; i++) s3 += F(r.int(1, 2)) + "b";
    s3 += F(r.int(1, 3));
    const p: P = { s1, s2, s3 };
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, p, null);
      lineTags[l] = tagLines(code[l]!, [["<.+>", "greedy-quantifier"], ["<.+?>", "lazy-quantifier"], ["a.*b", "greedy-backtracking"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, p, mm)]));
    return {
      params: p,
      stem: `Each line prints all matches (joined by " | "): the greedy <.+> in "${s1}", the lazy <.+?> in "${s2}", and the greedy a.*b in "${s3}". What is printed?`,
      difficulty,
      watchedVars: ["out"],
      code,
      lineTags,
      mutations: [
        { tag: "greedy-shortest", whyWrong: "Line 1 here stops at the first >. A greedy .+ grabs as much as it can and then backs off only as far as needed, so it runs to the LAST >.", code: mut("greedyShort") },
        { tag: "lazy-longest", whyWrong: "Line 2 here runs to the last >. The lazy .+? takes as little as possible, so each tag is a separate match.", code: mut("lazyLong") },
        { tag: "greedy-no-backtrack", whyWrong: "Line 3 here keeps the characters after the last b. The pattern still has to end with b, so the greedy .* backtracks to the final b and gives the rest back.", code: mut("noBacktrack") },
      ],
      explain: (answer) => "Greedy quantifiers take the longest match that still lets the rest of the pattern succeed (backtracking as needed); adding ? makes them lazy, taking the shortest. Output:\n" + answer,
    };
  },
};
