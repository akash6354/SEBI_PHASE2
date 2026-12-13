/**
 * Trace questions on infix → postfix: what does the operator stack hold just after character k?
 * The answer is printed by an instrumented copy of the shown program; wrong options by instrumented mutants.
 */
import { prng, tagLines, type Template } from "@/lib/templates/types";
import type { Lang } from "@/lib/content/schemas";
import { program, makeExpr, PREC, WHY, type Mut } from "./infix-postfix";

/** Operator stack after each character, from the correct algorithm (used to choose k and explain). */
function stacks(e: string): string[] {
  const st: string[] = [];
  const res: string[] = [];
  for (const c of e) {
    if (/[a-z]/.test(c)) { /* operand */ }
    else if (c === "(") st.push(c);
    else if (c === ")") { while (st[st.length - 1] !== "(") st.pop(); st.pop(); }
    else {
      while (st.length && st[st.length - 1] !== "(" && (PREC[st[st.length - 1]] > PREC[c] || (PREC[st[st.length - 1]] === PREC[c] && c !== "^"))) st.pop();
      st.push(c);
    }
    res.push(st.join(""));
  }
  return res;
}

const LANGS: Lang[] = ["c", "cpp", "java", "python"];
const STACK_MUTS: Exclude<Mut, null | "fifoend" | "parenout">[] = ["noprec", "strict", "caretleft", "neverpop", "lowerpop"];

export const template: Template = {
  id: "tpl-stk-infix-trace",
  version: "1",
  nodeIds: ["ds.stack.conversion"],
  type: "trace",
  subconcepts: ["operator-precedence-stack", "associativity-pop-rule", "parentheses-handling"],
  languages: LANGS,
  seeds: 240,
  generate(seed) {
    const g = makeExpr(seed + 50021);
    if (!g) return null;
    const after = stacks(g.expr);
    // Pick a position just after an operator or bracket where at least two operators are waiting.
    const r = prng(seed);
    const candidates = [...g.expr].map((c, i) => i).filter((i) => !/[a-z]/.test(g.expr[i]) && after[i].replace(/\(/g, "").length >= (g.difficulty === "easy" ? 1 : 2));
    if (!candidates.length) return null;
    const k = r.pick(candidates);
    const code: Partial<Record<Lang, string>> = {};
    const answerCode: Partial<Record<Lang, string>> = {};
    const lineTags: Partial<Record<Lang, Record<string, string>>> = {};
    for (const l of LANGS) {
      code[l] = program(l, g.expr, null);
      answerCode[l] = program(l, g.expr, null, k);
      lineTags[l] = tagLines(code[l]!, [
        ["return c == '^' ? 3", "operator-precedence-stack"],
        ["PREC = {", "operator-precedence-stack"],
        ["== c", "associativity-pop-rule"],
        ["== prec(c)", "associativity-pop-rule"],
        ["== PREC[c]", "associativity-pop-rule"],
        ["!= '('", "parentheses-handling"],
      ]);
    }
    const pos = k + 1;
    return {
      params: { expr: g.expr, k },
      stem: `The program converts ${g.expr} to postfix (^ is right-associative). What does the operator stack hold, bottom → top, just after character ${pos} ('${g.expr[k]}') has been processed?`,
      difficulty: g.difficulty,
      watchedVars: ["st", "out"],
      code,
      answerCode,
      lineTags,
      mutations: STACK_MUTS.map((m) => ({
        tag: WHY[m][0],
        whyWrong: WHY[m][1],
        code: Object.fromEntries(LANGS.map((l) => [l, program(l, g.expr, m, k)])),
      })),
      explain: (answer) => {
        const rows = [...g.expr.slice(0, pos)].map((c, i) => `${String(i + 1).padStart(2)} '${c}' → stack ${after[i] || "(empty)"}`);
        return `Operands never touch the stack. '(' is pushed; ')' pops back to '('. Before pushing an operator, waiting operators of higher precedence (or equal and left-associative) are popped.\n${rows.join("\n")}\nStack after character ${pos}: ${answer}`;
      },
    };
  },
};
