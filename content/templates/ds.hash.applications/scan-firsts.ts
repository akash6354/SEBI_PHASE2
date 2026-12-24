/**
 * Trace questions on three hash-based scans over one array: the first element that has already been seen
 * (first repeat met in the scan), the first value that occurs exactly once, and a two-sum pair (index of the
 * complement stored earlier, current index) found by looking up BEFORE storing. Wrong options are executed
 * mutations: the first value that has any duplicate, the smallest unique value instead of the first, and the
 * current element stored before the lookup (pairing a value with itself).
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { a: number[]; T: number };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    `a = [${p.a.join(", ")}]`,
    `T = ${p.T}`,
    "counts = {}",
    "for x in a:",
    "    counts[x] = counts.get(x, 0) + 1",
    ...(mut === "firstWithDup"
      ? ["first_rep = next(x for x in a if counts[x] > 1)"]
      : ["seen = set()", "first_rep = None", "for x in a:", "    if x in seen:", "        first_rep = x", "        break", "    seen.add(x)"]),
    mut === "smallestUnique" ? "first_uniq = min(x for x in counts if counts[x] == 1)" : "first_uniq = next(x for x in a if counts[x] == 1)",
    "idx = {}",
    "pair = None",
    "for i, x in enumerate(a):",
    ...(mut === "selfPair" ? ["    idx.setdefault(x, i)"] : []),
    "    if T - x in idx:",
    "        pair = (idx[T - x], i)",
    "        break",
    "    idx.setdefault(x, i)",
    "print(first_rep, first_uniq, pair)",
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-hash-scan-firsts",
  nodeIds: ["ds.hash.applications"],
  type: "trace",
  subconcepts: ["duplicate-detection", "first-unique", "two-sum-hash", "frequency-hash"],
  languages: ["python"],
  salt: 3089,
  build(r) {
    const half = r.int(6, 12);
    const T = 2 * half;
    // a: half appears once early (self-pair bait); a real pair appears later; a value repeats with a gap
    const x = r.int(1, half - 2);
    const rep = r.int(30, 40), rep2 = rep + r.int(1, 5);
    const u1 = r.int(41, 60);
    const a = [rep, half, u1, rep2, rep2, rep, x, T - x];
    if (new Set([rep, rep2, half, u1, x, T - x]).size < 6) return null;
    return { a, T };
  },
  program,
  stem: (p) => `a = [${p.a.join(", ")}], T = ${p.T}. The program finds (1) the first element of the scan that was already seen, (2) the first element whose value occurs exactly once, and (3) the first pair of indices (j, i), j < i, with a[j] + a[i] = T, checking the map for T − a[i] before storing a[i]. What is printed?`,
  watchedVars: ["seen", "counts", "idx"],
  lineTags: [["if x in seen", "duplicate-detection"], ["counts[x] == 1", "first-unique"], ["T - x in idx", "two-sum-hash"], ["counts.get(x, 0) + 1", "frequency-hash"]],
  mutations: (p) => [
    { mut: "firstWithDup", tag: "first-dup-vs-first-repeated", whyWrong: `This output reports the first value that HAS a duplicate (${p.a[0]}). The scan meets a repeat first when ${p.a[4]} appears for the second time.` },
    { mut: "smallestUnique", tag: "first-unique-order", whyWrong: "This output picks the smallest value that occurs once. 'First unique' means the earliest such element in the array order." },
    { mut: "selfPair", tag: "two-sum-self-pair", whyWrong: `This output stores a[i] before looking up its complement, so ${p.T / 2} pairs with itself. Look up first, then store.` },
  ],
  explain: (_p, answer) => `A seen-set reports the first element already met; counting first and rescanning the array gives the earliest value with count 1; looking up T − x before storing x guarantees two different indices. Output: ${answer}`,
});
