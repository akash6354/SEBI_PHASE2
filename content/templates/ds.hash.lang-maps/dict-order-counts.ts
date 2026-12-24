/**
 * Trace questions on Python dict semantics: words are counted with get(w, 0) + 1; re-assigning an existing key
 * keeps its position, while deleting and re-inserting a key moves it to the end; a missing key read with get()
 * gives None. The program prints the items and get("zz"). Wrong options are executed mutations: the items printed
 * in sorted order, counts restarted instead of accumulated, and get() expected to give 0 for a missing key.
 */
import { programTemplate } from "@/lib/templates/kit";

type P = { words: string[]; moved: string; bumped: string };

function program(_lang: string, p: P, mut: string | null): string {
  return [
    "d = {}",
    `for w in [${p.words.map((w) => `"${w}"`).join(", ")}]:`,
    mut === "restart" ? "    d[w] = 1" : "    d[w] = d.get(w, 0) + 1",
    `d["${p.bumped}"] = d["${p.bumped}"] * 10`,
    `c = d.pop("${p.moved}")`,
    `d["${p.moved}"] = c`,
    mut === "sorted" ? "items = sorted(d.items())" : "items = list(d.items())",
    `print(items, ${mut === "missingZero" ? 'd.get("zz", 0)' : 'd.get("zz")'})`,
  ].join("\n");
}

export const template = programTemplate<P>({
  id: "tpl-dict-order-counts",
  nodeIds: ["ds.hash.lang-maps"],
  type: "trace",
  subconcepts: ["python-dict-set", "map-iteration-order", "missing-key-behaviour"],
  languages: ["python"],
  salt: 1621,
  build(r, difficulty) {
    const pool = r.shuffle(["pear", "fig", "kiwi", "lime", "date", "plum"]);
    const kinds = pool.slice(0, { easy: 3, medium: 3, hard: 4, exam_plus: 4 }[difficulty]);
    const words = r.shuffle([...kinds, kinds[0], kinds[1], ...(difficulty === "easy" ? [] : [kinds[0]])]);
    const firstSeen = [...new Set(words)];
    if ([...firstSeen].sort().join() === firstSeen.join()) return null;
    const moved = firstSeen[0];
    const bumped = firstSeen[1];
    return { words, moved, bumped };
  },
  program,
  stem: (p) => `Python counts the words ${p.words.join(", ")} in a dict with d[w] = d.get(w, 0) + 1. Then d["${p.bumped}"] is multiplied by 10 in place, and "${p.moved}" is popped and inserted again with its count. The program prints list(d.items()) and d.get("zz"). What is printed?`,
  watchedVars: ["d"],
  lineTags: [["d.get(w, 0) + 1", "python-dict-set"], ["d.pop(", "map-iteration-order"], ['d.get("zz")', "missing-key-behaviour"]],
  mutations: (p) => [
    { mut: "sorted", tag: "map-order-assumed", whyWrong: `This output lists the keys alphabetically. A Python dict keeps insertion order; re-inserting "${p.moved}" moved it to the end, while re-assigning "${p.bumped}" kept its place.` },
    { mut: "restart", tag: "map-duplicate-key", whyWrong: "This output restarts every count at 1. A dict holds each key once, and d.get(w, 0) + 1 adds to the count already stored." },
    { mut: "missingZero", tag: "missing-key-default", whyWrong: "This output expects get() to give 0 for a missing key. Without a default argument, get returns None." },
  ],
  explain: (_p, answer) => `Keys appear in the order they were first inserted; assigning to an existing key changes only its value, but pop + insert puts it last. get(k) with no default gives None for a missing key. Output: ${answer}`,
});
