/** Verification ledger (docs/DECISIONS.md D-011): committed results of content:verify. */
import fs from "node:fs";
import path from "node:path";
import { CONTENT_DIR } from "@/lib/content/syllabus";
import type { BlindPass } from "./verify-question";

export type LedgerEntry = { hash: string; ok: boolean; verifiedAt: string; log: string[] };
export type Ledger = Record<string, LedgerEntry>;

const DIR = path.join(CONTENT_DIR, "verification");
const LEDGER = path.join(DIR, "ledger.json");
const BLIND = path.join(DIR, "blind-passes.json");

/**
 * Writes a verification file robustly: on Windows a virus scanner or the indexer can briefly lock the file, and
 * writeFileSync then fails with UNKNOWN/EBUSY/EPERM, which used to abort a whole content:verify run (D-035).
 * The data goes to a temporary file first and is renamed into place, retrying a few times with a short wait.
 */
export function writeFileRobust(file: string, data: string) {
  const tmp = `${file}.tmp`;
  for (let attempt = 0; ; attempt++) {
    try {
      fs.writeFileSync(tmp, data);
      fs.renameSync(tmp, file);
      return;
    } catch (e) {
      const code = (e as NodeJS.ErrnoException).code ?? "";
      if (attempt >= 6 || !["UNKNOWN", "EBUSY", "EPERM", "EACCES"].includes(code)) throw e;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100 * (attempt + 1));
    }
  }
}

export function readLedger(): Ledger {
  try { return JSON.parse(fs.readFileSync(LEDGER, "utf8")) as Ledger; } catch { return {}; }
}

export function writeLedger(l: Ledger) {
  fs.mkdirSync(DIR, { recursive: true });
  const sorted = Object.fromEntries(Object.entries(l).sort(([a], [b]) => a.localeCompare(b)));
  writeFileRobust(LEDGER, JSON.stringify(sorted, null, 1) + "\n");
}

/** Blind passes keyed by `${groupId}@${hash}` so an edited question needs fresh passes. */
export type BlindPassFile = Record<string, BlindPass[]>;

export function readBlindPasses(): BlindPassFile {
  try { return JSON.parse(fs.readFileSync(BLIND, "utf8")) as BlindPassFile; } catch { return {}; }
}
export function writeBlindPasses(b: BlindPassFile) {
  fs.mkdirSync(DIR, { recursive: true });
  writeFileRobust(BLIND, JSON.stringify(b, null, 1) + "\n");
}

/** Solvers whose blind passes do not count (content/verification/solver-policy.json, D-018). */
export function readNotAcceptedSolvers(): string[] {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(DIR, "solver-policy.json"), "utf8")) as { notAccepted?: string[] };
    return j.notAccepted ?? [];
  } catch { return []; }
}
export function acceptedPasses(passes: BlindPass[], notAccepted: string[]): BlindPass[] {
  return passes.filter((p) => !notAccepted.some((prefix) => p.solver.startsWith(prefix)));
}

export function isVerified(l: Ledger, id: string, hash: string): LedgerEntry | null {
  const e = l[id];
  return e && e.ok && e.hash === hash ? e : null;
}

/** Recorded Python traces of authored questions, keyed by `${rowId}@${contentHash}`. */
const TRACES = path.join(DIR, "traces.json");
export function readTraces(): Record<string, unknown> {
  try { return JSON.parse(fs.readFileSync(TRACES, "utf8")) as Record<string, unknown>; } catch { return {}; }
}
export function writeTraces(t: Record<string, unknown>) {
  fs.mkdirSync(DIR, { recursive: true });
  writeFileRobust(TRACES, JSON.stringify(t) + "\n");
}
