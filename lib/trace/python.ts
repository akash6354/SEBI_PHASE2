/**
 * Python execution traces (SPEC §9.3): the program runs inside Piston under a sys.settrace harness that
 * emits JSON (line, watched variables) per step. The recorded output must equal the plain run's output.
 */
import { normalizeOutput, type RunRequest, type RunResult } from "@/lib/runner/piston";

import type { TraceStep } from "./diverge";
export type { TraceStep } from "./diverge";
export type Trace = { out: string; steps: TraceStep[]; truncated: boolean };

const MAX_STEPS = 400;

export function pythonHarness(code: string, watched: string[]): string {
  return [
    "import sys, json, io",
    `_SRC = ${JSON.stringify(code)}`,
    `_WATCH = ${JSON.stringify(watched)}`,
    "_events = []",
    "_buf = io.StringIO()",
    "_old = sys.stdout",
    "def _snap(frame):",
    "    vals = {}",
    "    for k in _WATCH:",
    "        if k in frame.f_locals: vals[k] = repr(frame.f_locals[k])",
    "        elif k in frame.f_globals: vals[k] = repr(frame.f_globals[k])",
    "    return vals",
    "def _t(frame, event, arg):",
    "    if frame.f_code.co_filename != '<prog>':",
    "        return None",
    "    if event in ('line', 'return'):",
    "        _events.append([event, frame.f_lineno, _snap(frame), len(_buf.getvalue())])",
    `        if len(_events) > ${MAX_STEPS * 2}:`,
    "            raise SystemExit",
    "    return _t",
    "_ns = {'__name__': '__main__'}",
    "sys.stdout = _buf",
    "sys.settrace(_t)",
    "_trunc = False",
    "try:",
    "    exec(compile(_SRC, '<prog>', 'exec'), _ns)",
    "except SystemExit:",
    "    _trunc = True",
    "finally:",
    "    sys.settrace(None)",
    "    sys.stdout = _old",
    "_final = {k: repr(_ns[k]) for k in _WATCH if k in _ns}",
    "print(json.dumps({'out': _buf.getvalue(), 'events': _events, 'final': _final, 'trunc': _trunc}))",
  ].join("\n");
}

type RawEvent = [string, number, Record<string, string>, number];

/**
 * A 'line' event fires BEFORE its line runs, so the state AFTER line L is the snapshot at the next event
 * (or the final module state). We turn events into steps: "after running line L, the variables are …".
 */
export function eventsToSteps(raw: { out: string; events: RawEvent[]; final: Record<string, string> }): TraceStep[] {
  const ev = raw.events;
  const steps: TraceStep[] = [];
  for (let i = 0; i < ev.length; i++) {
    const [kind, line, , outLen] = ev[i];
    if (kind !== "line") continue;
    const next = ev[i + 1];
    const after = next ? next[2] : raw.final;
    const afterOut = next ? next[3] : raw.out.length;
    const printed = raw.out.slice(outLen, afterOut);
    // Merge with the previous snapshot so variables that are out of scope keep their last value.
    const prev = steps.length ? steps[steps.length - 1].vars : {};
    steps.push({ line, vars: { ...prev, ...after }, ...(printed ? { out: printed } : {}) });
  }
  return steps.slice(0, MAX_STEPS);
}

export async function recordPythonTrace(code: string, watched: string[], run: (r: RunRequest) => Promise<RunResult>): Promise<{ out: string; steps: TraceStep[] } | null> {
  if (!watched.length) return null;
  const r = await run({ lang: "python", code: pythonHarness(code, watched), runTimeoutMs: 5000 });
  if (r.outcome !== "ok") return null;
  try {
    const lastLine = r.stdout.trimEnd().split("\n").pop()!;
    const raw = JSON.parse(lastLine) as { out: string; events: RawEvent[]; final: Record<string, string>; trunc: boolean };
    if (raw.trunc) return null;
    return { out: normalizeOutput(raw.out), steps: eventsToSteps(raw) };
  } catch {
    return null;
  }
}

export { firstDivergence } from "./diverge";
