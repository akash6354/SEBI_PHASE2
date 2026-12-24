/**
 * Piston client (SPEC §5, §9.3). Used by the verification pipeline, coding mode and "Run it yourself".
 * Assumptions stated in every code question's metadata: 64-bit Linux, gcc 10, 4-byte int, Java class Main.
 */
export const PISTON_URL = process.env.PISTON_URL ?? "http://localhost:2000";

export type Lang = "c" | "cpp" | "java" | "python";
export type Outcome = "ok" | "compile_error" | "runtime_error" | "infinite_loop" | "sanitizer" | "internal_error";

export const RUNTIME: Record<Lang, { language: string; version: string; file: string }> = {
  c: { language: "c", version: "10.2.0", file: "main.c" },
  cpp: { language: "c++", version: "10.2.0", file: "main.cpp" },
  java: { language: "java", version: "15.0.2", file: "Main" },
  python: { language: "python", version: "3.12.0", file: "main.py" },
};

export const ENVIRONMENT_NOTE = "Assumes 64-bit Linux, gcc 10.2 (C/C++), Java 15, Python 3.12; int is 4 bytes.";

/**
 * Extra compiler flags for C/C++ (SPEC §9.3). Delivered in a file named "dryrun_flags", which our patched
 * Piston gcc compile script (scripts/piston-gcc-compile.sh, installed by setup-piston) passes to gcc.
 */
export const STRICT_C_FLAGS = ["-Wall", "-Wextra", "-fsanitize=undefined,address", "-fno-sanitize-recover=all", "-fno-omit-frame-pointer", "-g"];

export type RunRequest = {
  lang: Lang;
  code: string;
  stdin?: string;
  /** Compile C/C++ with -Wall -Wextra and UB/address sanitizers. */
  strict?: boolean;
  runTimeoutMs?: number;
  compileTimeoutMs?: number;
  memoryLimitBytes?: number;
  extraFiles?: { name: string; content: string }[];
};

export type RunResult = {
  outcome: Outcome;
  stdout: string;
  stderr: string;
  compileOutput: string;
  exitCode: number | null;
  signal: string | null;
  /** Compiler warnings (C/C++ strict mode). */
  warnings: string[];
  wallMs: number;
  raw?: unknown;
};

type PistonStage = { stdout: string; stderr: string; output: string; code: number | null; signal: string | null; status?: string | null; message?: string | null };
type PistonResponse = { run: PistonStage; compile?: PistonStage; message?: string };

function isSanitizerReport(s: string): boolean {
  return /runtime error:|AddressSanitizer|UndefinedBehaviorSanitizer|LeakSanitizer/.test(s);
}

/**
 * Java's single-file launcher runs the FIRST top-level class, so helper classes written before
 * `public class Main` would be launched instead. Move them after Main (order of top-level classes is
 * irrelevant to Java); imports stay on top. Learners always see the code as written.
 */
export function mainFirstJava(code: string): string {
  const lines = code.split("\n");
  let i = 0;
  while (i < lines.length && (/^\s*(import|package)\b/.test(lines[i]) || lines[i].trim() === "")) i++;
  const mainAt = lines.findIndex((l) => /^\s*public\s+(final\s+)?class\s+Main\b/.test(l));
  if (mainAt <= i) return code;
  return [...lines.slice(0, i), ...lines.slice(mainAt), ...lines.slice(i, mainAt)].join("\n");
}

/**
 * Runs code in Piston. An `internal_error` (Piston unreachable, HTTP error) says nothing about the code, and under the
 * load of a full verify run it occasionally happens for one request out of thousands; those are retried twice with a
 * short back-off. Real outcomes (ok, compile/runtime error, timeout, sanitizer) are never retried (D-034).
 */
export async function run(req: RunRequest): Promise<RunResult> {
  let r = await runOnce(req);
  for (const waitMs of [500, 2000]) {
    if (r.outcome !== "internal_error") break;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    r = await runOnce(req);
  }
  return r;
}

async function runOnce(req: RunRequest): Promise<RunResult> {
  const rt = RUNTIME[req.lang];
  const source = req.lang === "java" ? mainFirstJava(req.code) : req.code;
  const files: { name: string; content: string }[] = [{ name: rt.file, content: source }, ...(req.extraFiles ?? [])];
  if (req.strict && (req.lang === "c" || req.lang === "cpp")) {
    files.push({ name: "dryrun_flags", content: STRICT_C_FLAGS.join(" ") });
  }
  const t0 = Date.now();
  let body: PistonResponse;
  try {
    const res = await fetch(`${PISTON_URL}/api/v2/execute`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        language: rt.language,
        version: rt.version,
        files,
        stdin: req.stdin ?? "",
        // The JVM compiles the source in-process on several threads: give it more wall and CPU time.
        run_timeout: req.lang === "java" ? Math.max(req.runTimeoutMs ?? 3000, 8000) : (req.runTimeoutMs ?? 3000),
        run_cpu_time: req.lang === "java" ? 15000 : (req.runTimeoutMs ?? 3000),
        compile_timeout: req.compileTimeoutMs ?? 15000,
        ...(req.memoryLimitBytes ? { run_memory_limit: req.memoryLimitBytes } : {}),
      }),
    });
    body = (await res.json()) as PistonResponse;
    if (!res.ok) {
      return { outcome: "internal_error", stdout: "", stderr: body.message ?? `HTTP ${res.status}`, compileOutput: "", exitCode: null, signal: null, warnings: [], wallMs: Date.now() - t0, raw: body };
    }
  } catch (e) {
    return { outcome: "internal_error", stdout: "", stderr: `Piston unreachable at ${PISTON_URL}: ${e instanceof Error ? e.message : String(e)}`, compileOutput: "", exitCode: null, signal: null, warnings: [], wallMs: Date.now() - t0 };
  }
  const wallMs = Date.now() - t0;
  const compileOutput = body.compile ? `${body.compile.stdout}${body.compile.stderr}` : "";
  const warnings = compileOutput.split("\n").filter((l) => /warning:/.test(l));
  const base = { stdout: body.run?.stdout ?? "", stderr: body.run?.stderr ?? "", compileOutput, exitCode: body.run?.code ?? null, signal: body.run?.signal ?? null, warnings, wallMs, raw: body };

  if (body.compile && (body.compile.code !== 0 || body.compile.signal)) return { ...base, outcome: "compile_error" };
  const r = body.run;
  const timedOut = r.status === "TO" || /time limit|timed out/i.test(r.message ?? "") || (r.signal === "SIGKILL" && r.code === null);
  if (timedOut) return { ...base, outcome: "infinite_loop" };
  if (isSanitizerReport(r.stderr)) return { ...base, outcome: "sanitizer" };
  // Java (single-file source launcher) and Python report compile/syntax errors when run.
  if (req.lang === "java" && r.code !== 0 && /^\S+\.java:\d+: error:/m.test(r.stderr)) return { ...base, compileOutput: r.stderr, outcome: "compile_error" };
  if (req.lang === "python" && r.code !== 0 && /^(SyntaxError|IndentationError|TabError)\b/m.test(r.stderr)) return { ...base, compileOutput: r.stderr, outcome: "compile_error" };
  if (r.code !== 0 || r.signal) return { ...base, outcome: "runtime_error" };
  return { ...base, outcome: "ok" };
}

/** Normalises program output for comparison: CRLF → LF, trailing whitespace per line, trailing blank lines. */
export function normalizeOutput(s: string): string {
  return s.replace(/\r\n/g, "\n").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/\n+$/, "");
}

export async function runtimesAvailable(): Promise<string[]> {
  try {
    const res = await fetch(`${PISTON_URL}/api/v2/runtimes`);
    const rts = (await res.json()) as { language: string; version: string }[];
    return rts.map((r) => `${r.language}@${r.version}`);
  } catch {
    return [];
  }
}
