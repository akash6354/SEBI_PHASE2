/**
 * Display order for multiple-choice drill options. Content files often list the correct answer first, so the
 * runner shows options in a deterministic per-drill shuffle (stable across renders and reloads, seeded by the
 * drill id). Options that are ordered labels — "A".."E", "(A)", "Sentence 1", "Part 2" — keep their order,
 * because shuffling them would be confusing.
 */

const ORDERED = /^(\(?[A-E]\)?|(Sentence|Part|Statement)\s+\d+)$/i;

/** True when the options are ordered labels that must not be shuffled. */
export function isOrderedLabels(options: readonly string[]): boolean {
  return options.length > 0 && options.every((o) => ORDERED.test(o.trim()));
}

/** 32-bit FNV-1a hash of a string. */
function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Deterministic Fisher–Yates shuffle of `options` seeded by `id`; ordered labels are returned unchanged. */
export function displayOptions(id: string, options: readonly string[]): string[] {
  const out = [...options];
  if (isOrderedLabels(out)) return out;
  let state = hash(id) || 1;
  const next = () => {
    // xorshift32
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17;
    state ^= state << 5; state >>>= 0;
    return state;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = next() % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
