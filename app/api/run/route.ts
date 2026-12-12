import { run, type Lang } from "@/lib/runner/piston";

const LANGS = ["c", "cpp", "java", "python"];

/** Code runner for "Run it yourself" and coding mode. (Rate-limit before any public deployment — SPEC §16.) */
export async function POST(req: Request) {
  const b = (await req.json()) as { lang: Lang; code: string; stdin?: string };
  if (!LANGS.includes(b.lang) || typeof b.code !== "string" || b.code.length > 100_000)
    return Response.json({ error: "bad request" }, { status: 400 });
  const r = await run({ lang: b.lang, code: b.code, stdin: b.stdin, strict: true, runTimeoutMs: 3000 });
  return Response.json({ outcome: r.outcome, stdout: r.stdout, stderr: r.stderr, compileOutput: r.compileOutput, wallMs: r.wallMs, warnings: r.warnings });
}
