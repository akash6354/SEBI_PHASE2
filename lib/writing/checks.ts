/** Deterministic writing checks (SPEC §7.3) — always on, no API needed. Pure. */

export function words(text: string): string[] {
  return text.toLowerCase().replace(/[’']/g, "'").match(/[a-z0-9]+(?:'[a-z]+)?/g) ?? [];
}
export function wordCount(text: string): number {
  return (text.trim().match(/\S+/g) ?? []).length;
}
export function sentences(text: string): string[] {
  return text.replace(/\s+/g, " ").split(/(?<=[.!?])\s+(?=[A-Z0-9"'“(])/).map((s) => s.trim()).filter((s) => s.length > 0);
}

/** Runs of ≥ n consecutive words shared with the source passage (lifting). */
export function liftedPhrases(answer: string, source: string, n = 5): string[] {
  const a = words(answer), s = words(source);
  const grams = new Set<string>();
  for (let i = 0; i + n <= s.length; i++) grams.add(s.slice(i, i + n).join(" "));
  const hits: string[] = [];
  let i = 0;
  while (i + n <= a.length) {
    if (grams.has(a.slice(i, i + n).join(" "))) {
      let j = i + n; // extend the run as far as it keeps matching
      while (j < a.length && grams.has(a.slice(j - n + 1, j + 1).join(" "))) j++;
      hits.push(a.slice(i, j).join(" "));
      i = j;
    } else i++;
  }
  return hits;
}

const STOP = new Set("the a an and or but of to in on at for with by from as is are was were be been being this that these those it its it's their there they we you he she his her our your i not no so than then which who whom whose what when where why how also can could should would will may might must do does did has have had into over under about more most such very".split(" "));

export function repeatedWords(text: string, minCount = 4): { word: string; count: number }[] {
  const m = new Map<string, number>();
  for (const w of words(text)) if (w.length > 3 && !STOP.has(w)) m.set(w, (m.get(w) ?? 0) + 1);
  return [...m.entries()].filter(([, c]) => c >= minCount).sort((a, b) => b[1] - a[1]).map(([word, count]) => ({ word, count }));
}

/** Heuristic passive count: a form of "be" followed (within two words) by a past participle. */
export function passiveCount(text: string): { count: number; examples: string[] } {
  const re = /\b(am|is|are|was|were|be|been|being)\s+(?:\w+ly\s+)?(\w+(?:ed|en)|made|done|seen|given|taken|held|built|paid|sold|told|found|kept|left|led|meant|set|shown|known|thought|brought|bought|caught|taught|spent|sent|run|put|cut)\b/gi;
  const ex: string[] = [];
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) { n++; if (ex.length < 5) ex.push(m[0]); }
  return { count: n, examples: ex };
}

export type CheckResult = {
  wordCount: number;
  target?: number;
  limit?: number;
  withinLimit: boolean;
  compressionRatio?: number; // précis words / passage words
  compressionOk?: boolean;
  lifted: string[];
  titlePresent?: boolean;
  repeated: { word: string; count: number }[];
  longSentences: string[];
  passive: { count: number; examples: string[] };
  sentenceCount: number;
  avgSentenceLength: number;
  notes: string[];
};

export function runChecks(params: {
  kind: "essay" | "precis" | "comprehension" | "drill";
  text: string;
  source?: string; // passage (précis / comprehension / paraphrase)
  target?: number;
  limit?: number;
  compressionTarget?: number;
  requireTitle?: boolean;
}): CheckResult {
  const { kind, text, source } = params;
  const body = params.requireTitle ? text.split("\n").slice(1).join("\n") : text;
  const wc = wordCount(body);
  const sents = sentences(body);
  const notes: string[] = [];
  const res: CheckResult = {
    wordCount: wc,
    target: params.target,
    limit: params.limit,
    withinLimit: params.limit ? wc <= params.limit : true,
    lifted: source ? liftedPhrases(body, source) : [],
    repeated: repeatedWords(body, kind === "essay" ? 5 : 3),
    longSentences: sents.filter((s) => wordCount(s) > 35),
    passive: passiveCount(body),
    sentenceCount: sents.length,
    avgSentenceLength: sents.length ? Math.round((wc / sents.length) * 10) / 10 : 0,
    notes,
  };
  if (params.limit && wc > params.limit) notes.push(`Over the word limit by ${wc - params.limit} words.`);
  if (params.target && wc < params.target * 0.8) notes.push(`Short of the ${params.target}-word target (${wc} words).`);
  if (kind === "precis" && source) {
    const ratio = wc / Math.max(1, wordCount(source));
    const target = params.compressionTarget ?? 1 / 3;
    res.compressionRatio = Math.round(ratio * 100) / 100;
    res.compressionOk = Math.abs(ratio - target) <= 0.06;
    if (!res.compressionOk) notes.push(`Compression ${Math.round(ratio * 100)}% of the passage; aim for about ${Math.round(target * 100)}%.`);
  }
  if (params.requireTitle) {
    const first = text.split("\n")[0]?.trim() ?? "";
    res.titlePresent = first.length > 0 && wordCount(first) <= 10 && !/[.!?]$/.test(first);
    if (!res.titlePresent) notes.push("Put a short title on the first line.");
  }
  if (res.lifted.length) notes.push(`${res.lifted.length} phrase(s) of 5+ words copied from the passage.`);
  if (res.longSentences.length) notes.push(`${res.longSentences.length} sentence(s) over 35 words.`);
  if (res.passive.count > Math.max(2, sents.length / 4)) notes.push(`Many passive constructions (${res.passive.count}); prefer active voice.`);
  return res;
}

/** Words per minute from typed words and active typing time. */
export function wpm(wordCountTyped: number, activeMs: number): number {
  return activeMs > 0 ? Math.round((wordCountTyped / (activeMs / 60000)) * 10) / 10 : 0;
}
