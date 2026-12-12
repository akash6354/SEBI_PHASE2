/** Pure: compares a learner's hand trace with the recorded one. Safe for client bundles. */
export type TraceStep = { line: number; vars: Record<string, string>; out?: string };

/** First step where the learner's table differs from the real trace (SPEC §6.9). */
export function firstDivergence(real: TraceStep[], mine: { line: number; vars: Record<string, string> }[], watched: string[]): { step: number; line: number; variable: string; expected: string; got: string } | null {
  const norm = (s: string | undefined) => (s ?? "").replace(/\s+/g, "").replace(/^'(.*)'$/, "$1");
  for (let i = 0; i < real.length; i++) {
    const m = mine[i];
    if (!m) return { step: i, line: real[i].line, variable: "(missing step)", expected: `line ${real[i].line}`, got: "" };
    if (m.line !== real[i].line) return { step: i, line: real[i].line, variable: "(line)", expected: String(real[i].line), got: String(m.line) };
    for (const v of watched) {
      if (!(v in real[i].vars)) continue;
      if (norm(real[i].vars[v]) !== norm(m.vars[v])) return { step: i, line: real[i].line, variable: v, expected: real[i].vars[v], got: m.vars[v] ?? "" };
    }
  }
  return null;
}
