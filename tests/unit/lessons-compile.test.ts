import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import * as runtime from "react/jsx-runtime";
import { createElement, Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VIZ_NAMES, countVizFrames } from "@/lib/viz/from-props";

const Pass = ({ children }: { children?: ReactNode }) => createElement(Fragment, null, children ?? null);
// Each visualizer stub builds the real frames from the lesson's props, so bad props fail here, not on the page.
const vizStub = (name: (typeof VIZ_NAMES)[number]) => (props: Record<string, unknown>) => { countVizFrames(name, props); return null; };
const STUBS = {
  ...Object.fromEntries(VIZ_NAMES.map((n) => [n, vizStub(n)])),
  Section: Pass, WorkedExample: Pass,
  Callout: Pass, Trap: Pass, CheatSheet: Pass, CheckYourself: Pass,
};

function lessonBody(raw: string): string {
  return raw.replace(/^---[\s\S]*?---\s*/, "");
}

/** Returns null when the lesson renders, else "line:col message". */
async function checkLesson(body: string): Promise<string | null> {
  try {
    const mod = await evaluate(body, { ...runtime, development: false, remarkPlugins: [remarkGfm] } as Parameters<typeof evaluate>[1]);
    const Content = mod.default as (p: { components: Record<string, unknown> }) => ReactNode;
    renderToStaticMarkup(createElement(Content, { components: STUBS }));
    return null;
  } catch (e) {
    const err = e as { line?: number; column?: number; reason?: string; message?: string };
    return `${err.line ?? "?"}:${err.column ?? "?"} ${err.reason ?? err.message}`;
  }
}

// A lesson that fails to compile or render makes its topic page fail with HTTP 500 (and the revision page).
// Typical causes: prose such as {−1, 0, +1}, x <= y or vector<Base> outside inline code, or a bare {a}.
describe("lesson MDX", () => {
  const dir = join(process.cwd(), "content", "lessons");
  const files = readdirSync(dir).filter((f) => f.endsWith(".mdx"));
  it("finds the lessons", () => expect(files.length).toBeGreaterThan(100));
  it("every lesson compiles and renders", async () => {
    const bad: string[] = [];
    for (const f of files) {
      const err = await checkLesson(lessonBody(readFileSync(join(dir, f), "utf8")));
      if (err) bad.push(`${f}:${err}`);
    }
    expect(bad).toEqual([]);
  }, 120_000);
});
