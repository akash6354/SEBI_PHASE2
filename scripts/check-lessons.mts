/**
 * Compiles every lesson MDX with the same options the app uses, and fails loudly on any parse error.
 * (A lesson that does not compile returns HTTP 500 on its topic page.)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";

async function main() {
  const dir = join(process.cwd(), "content", "lessons");
  const failures: string[] = [];
  const files = readdirSync(dir).filter((x) => x.endsWith(".mdx")).sort();
  for (const f of files) {
    const raw = readFileSync(join(dir, f), "utf8");
    const body = raw.replace(/^---[\s\S]*?---\s*/, "");
    try {
      await compile(body, { remarkPlugins: [remarkGfm] });
    } catch (e) {
      const err = e as { line?: number; column?: number; reason?: string; message?: string };
      const line = err.line ? body.split("\n")[err.line - 1] ?? "" : "";
      failures.push(`${f}:${err.line ?? "?"}:${err.column ?? "?"} ${err.reason ?? err.message}\n    ${line.trim().slice(0, 160)}`);
    }
  }
  console.log(`lessons compiled: ${files.length - failures.length}/${files.length}`);
  if (failures.length) {
    console.log(failures.join("\n"));
    process.exit(1);
  }
}

void main();
