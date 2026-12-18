/**
 * Output questions on Rabin–Karp over digit strings (d = 10, small prime q): the rolling hash removes the
 * leaving digit with weight h = d^(m−1) mod q, fixes a negative remainder, and every hash hit is verified
 * character by character. Prints the real match positions, then the number of hash hits and spurious hits.
 * Every instance has at least one real match and one spurious hit. Wrong options are executed mutations: hits
 * not verified, negative remainder not fixed, leaving digit not removed, leaving digit weighted d^m.
 */
import { prng, tagLines, C_MAIN, CPP_MAIN, JAVA_MAIN, type Template } from "@/lib/templates/types";
import type { Difficulty, Lang } from "@/lib/content/schemas";

type Mut = null | "noVerify" | "noNegFix" | "noRemove" | "wrongWeight";

function cLike(lang: Lang, t: string, p: string, q: number, mut: Mut): string {
  const ind = lang === "java" ? "        " : "    ";
  const at = (s: string, i: string) => (lang === "java" ? `${s}.charAt(${i})` : `${s}[${i}]`);
  const say = lang === "c" ? 'printf("%s%d", sep, s); sep = " ";' : lang === "cpp" ? 'std::cout << sep << s; sep = " ";' : 'System.out.print(sep + s); sep = " ";';
  const fin = lang === "c" ? 'printf("\\nhits=%d spurious=%d\\n", hits, spur);' : lang === "cpp" ? 'std::cout << "\\nhits=" << hits << " spurious=" << spur << std::endl;' : 'System.out.println("\\nhits=" + hits + " spurious=" + spur);';
  const verify = mut === "noVerify"
    ? [`        ${say}`]
    : [
      "        int k = 0;",
      `        while (k < m && ${at("t", "s + k")} == ${at("p", "k")}) k++;`,
      `        if (k == m) { ${say} } else spur++;`,
    ];
  const roll = mut === "noRemove"
    ? `        th = (d * th + (${at("t", "s + m")} - '0')) % q;`
    : `        th = (d * (th - (${at("t", "s")} - '0') * h) + (${at("t", "s + m")} - '0')) % q;`;
  const body = [
    lang === "java" ? `String t = "${t}", p = "${p}";` : `const char *t = "${t}", *p = "${p}";`,
    lang === "java" ? 'String sep = "";' : 'const char *sep = "";',
    `int n = ${t.length}, m = ${p.length}, d = 10, q = ${q}, h = 1, ph = 0, th = 0, hits = 0, spur = 0;`,
    `for (int i = 0; i < ${mut === "wrongWeight" ? "m" : "m - 1"}; i++) h = h * d % q;`,
    `for (int i = 0; i < m; i++) { ph = (d * ph + (${at("p", "i")} - '0')) % q; th = (d * th + (${at("t", "i")} - '0')) % q; }`,
    "for (int s = 0; s <= n - m; s++) {",
    "    if (ph == th) {",
    "        hits++;",
    ...verify.map((x) => x.slice(4)),
    "    }",
    "    if (s < n - m) {",
    roll.slice(4),
    ...(mut === "noNegFix" ? [] : ["        if (th < 0) th += q;"]),
    "    }",
    "}",
    fin,
  ].map((x) => ind + x).join("\n");
  return lang === "c" ? C_MAIN(body) : lang === "cpp" ? CPP_MAIN(body) : JAVA_MAIN(body);
}

function python(t: string, p: string, q: number, mut: Mut): string {
  return [
    `t, p = "${t}", "${p}"`,
    `n, m, d, q = ${t.length}, ${p.length}, 10, ${q}`,
    "h = 1",
    `for _ in range(${mut === "wrongWeight" ? "m" : "m - 1"}):`,
    "    h = h * d % q",
    "ph = th = 0",
    "for i in range(m):",
    "    ph = (d * ph + int(p[i])) % q",
    "    th = (d * th + int(t[i])) % q",
    "found, hits, spur = [], 0, 0",
    "for s in range(n - m + 1):",
    "    if ph == th:",
    "        hits += 1",
    ...(mut === "noVerify" ? ["        found.append(s)"] : ["        if t[s:s + m] == p:", "            found.append(s)", "        else:", "            spur += 1"]),
    "    if s < n - m:",
    mut === "noRemove" ? "        th = (d * th + int(t[s + m])) % q" : "        th = (d * (th - int(t[s]) * h) + int(t[s + m])) % q",
    ...(mut === "noNegFix" ? [] : ["        if th < 0:", "            th += q"]),
    "print(*found)",
    'print(f"hits={hits} spurious={spur}")',
  ].join("\n");
}

function program(lang: Lang, t: string, p: string, q: number, mut: Mut): string {
  return lang === "python" ? python(t, p, q, mut) : cLike(lang, t, p, q, mut);
}

function simulate(t: string, p: string, q: number): { matches: number; spur: number } {
  const n = t.length, m = p.length;
  let h = 1; for (let i = 0; i < m - 1; i++) h = (h * 10) % q;
  let ph = 0, th = 0;
  for (let i = 0; i < m; i++) { ph = (10 * ph + +p[i]) % q; th = (10 * th + +t[i]) % q; }
  let matches = 0, spur = 0;
  for (let s = 0; s <= n - m; s++) {
    if (ph === th) { if (t.slice(s, s + m) === p) matches++; else spur++; }
    if (s < n - m) { th = (10 * (th - +t[s] * h) + +t[s + m]) % q; if (th < 0) th += q; }
  }
  return { matches, spur };
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];

export const template: Template = {
  id: "tpl-rk-hits",
  version: "1",
  nodeIds: ["algo.pattern.rabin-karp"],
  type: "output",
  subconcepts: ["rolling-hash", "spurious-hit", "rk-modulus"],
  languages: LANGS,
  seeds: 120,
  generate(seed) {
    const r = prng(seed + 4747);
    const difficulty: Difficulty = (["easy", "medium", "hard", "exam_plus"] as const)[seed % 4];
    const n = { easy: 12, medium: 14, hard: 16, exam_plus: 18 }[difficulty];
    const m = difficulty === "easy" ? 2 : 3;
    const q = [7, 11, 13][r.int(0, 2)];
    let t = "", p = "";
    for (let tries = 0; ; tries++) {
      if (tries > 80) return null;
      p = Array.from({ length: m }, () => String(r.int(0, 9))).join("");
      const chars = Array.from({ length: n }, () => String(r.int(0, 9)));
      const pos = r.int(0, n - m);
      for (let i = 0; i < m; i++) chars[pos + i] = p[i];
      t = chars.join("");
      const sim = simulate(t, p, q);
      if (sim.matches >= 1 && sim.spur >= 1 && sim.spur <= 4) break;
    }
    const code: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, t, p, q, null);
      lineTags[l] = tagLines(code[l]!, [["th = (d * (th", "rolling-hash"], ["h = h * d % q", "rk-modulus"], ["th += q", "rk-modulus"], ["spur", "spurious-hit"]]);
    }
    const mut = (mm: Mut) => Object.fromEntries(LANGS.map((l) => [l, program(l, t, p, q, mm)]));
    return {
      params: { t, p, q },
      stem: `Rabin–Karp with d = 10, q = ${q}: text "${t}", pattern "${p}". Each hash hit is checked character by character. The program prints the real match positions, then the counts of hash hits and spurious hits. What is printed?`,
      difficulty,
      watchedVars: ["th", "ph", "s"],
      code,
      lineTags,
      mutations: [
        { tag: "spurious-hit-ignored", whyWrong: "This output reports every window whose hash equals the pattern's hash as a match. Different strings can share a hash mod q (spurious hits), so each hit must be checked character by character.", code: mut("noVerify") },
        { tag: "rk-mod-forgotten", whyWrong: "This output skips the fix for a negative remainder. After subtracting the leaving digit the value can be negative, and % keeps the sign in C, C++ and Java, so later hashes no longer match.", code: mut("noNegFix") },
        { tag: "rk-rolling-wrong", whyWrong: "This output adds the new digit without removing the leaving one, so the window hash keeps growing with old digits.", code: mut("noRemove") },
        { tag: "rk-rolling-wrong", whyWrong: "This output weights the leaving digit by d^m. In an m-digit window the leftmost digit has weight d^(m−1).", code: mut("wrongWeight") },
      ],
      explain: (answer) => `Window hash: next = (d·(cur − leaving·d^(m−1)) + entering) mod q, made non-negative. A hash hit is a real match only if the characters agree; the others are spurious. Output:\n${answer}`,
    };
  },
};
