/**
 * Compiles and renders every lesson MDX the way the topic page does; exits 1 on any failure.
 * (A lesson that fails returns HTTP 500 on its topic page and breaks the revision page.)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import * as runtime from "react/jsx-runtime";
import { createElement, Fragment, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { VIZ_NAMES, countVizFrames } from "../lib/viz/from-props";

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


async function main() {
  const dir = join(process.cwd(), "content", "lessons");
  const files = readdirSync(dir).filter((x) => x.endsWith(".mdx")).sort();
  const failures: string[] = [];
  for (const f of files) {
    const err = await checkLesson(lessonBody(readFileSync(join(dir, f), "utf8")));
    if (err) failures.push(`${f}:${err}`);
  }
  console.log(`lessons rendered: ${files.length - failures.length}/${files.length}`);
  if (failures.length) {
    console.log(failures.join("\n"));
    process.exit(1);
  }
}

void main();
