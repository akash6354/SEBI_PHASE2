import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { compile } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";

// A lesson whose MDX does not compile makes its topic page fail with HTTP 500.
// Typical cause: prose such as {−1, 0, +1}, x <= y or vector<Base> outside inline code.
describe("lesson MDX", () => {
  const dir = join(process.cwd(), "content", "lessons");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));
  it("finds the lessons", () => expect(files.length).toBeGreaterThan(100));
  it("every lesson compiles with the app's MDX options", async () => {
    const bad: string[] = [];
    for (const f of files) {
      const body = readFileSync(join(dir, f), "utf8").replace(/^---[\s\S]*?---\s*/, "");
      try {
        await compile(body, { remarkPlugins: [remarkGfm] });
      } catch (e) {
        const err = e as { line?: number; reason?: string; message?: string };
        bad.push(`${f}:${err.line ?? "?"} ${err.reason ?? err.message}`);
      }
    }
    expect(bad).toEqual([]);
  }, 120_000);
});
