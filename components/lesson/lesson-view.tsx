/** Server component: compiles a lesson's MDX and renders it with the lesson components. */
import "server-only";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import * as runtime from "react/jsx-runtime";
import type { ReactNode, ReactElement } from "react";
import { highlightLines } from "@/lib/highlight";
import type { LessonMeta } from "@/lib/content/lessons";
import { LessonShell, SectionPanel, Callout, Trap, CheatSheet, CheckYourself, WorkedExampleStepper, type Step } from "./lesson-client";
import { StackViz } from "@/components/viz/stack-viz";
import { TreeViz } from "@/components/viz/tree-viz";

async function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const lines = await highlightLines(code.replace(/\n$/, ""), lang);
  return (
    <pre className="code-lines not-prose my-3 overflow-x-auto rounded-lg border bg-code-bg p-3 font-mono text-[13px] leading-6">
      {lines.map((l, i) => <div key={i} dangerouslySetInnerHTML={{ __html: l || " " }} />)}
    </pre>
  );
}

async function WorkedExample(props: { id: string; title: string; lang: string; code: string; steps: Step[]; output?: string }) {
  const lines = await highlightLines(props.code, props.lang);
  return <WorkedExampleStepper id={props.id} title={props.title} lines={lines} steps={props.steps} output={props.output} prose={props.lang === "text"} />;
}

function Section({ id, title, children }: { id: string; title: string; kind: string; children: ReactNode }) {
  return (
    <SectionPanel id={id}>
      <h2>{title}</h2>
      {children}
    </SectionPanel>
  );
}

/** Wide tables scroll sideways inside their own box instead of stretching the page on a phone. */
function Table(props: { children?: ReactNode }) {
  return (
    <div className="not-prose my-4 overflow-x-auto rounded-lg border">
      <table className="w-full min-w-max border-collapse text-sm">{props.children}</table>
    </div>
  );
}

/** MDX renders fenced code as <pre><code className="language-x">…</code></pre>. */
function Pre({ children }: { children?: ReactNode }) {
  const el = children as ReactElement<{ className?: string; children?: string }>;
  const lang = el?.props?.className?.replace("language-", "") ?? "text";
  return <CodeBlock code={String(el?.props?.children ?? "")} lang={lang} />;
}

const compiled = new Map<string, { version: string; Content: (p: { components: Record<string, unknown> }) => ReactNode }>();

async function compile(lesson: LessonMeta) {
  const key = `${lesson.nodeId}`;
  const hit = compiled.get(key);
  if (hit && hit.version === lesson.body) return hit.Content;
  // remark-gfm: GitHub-style tables (| a | b |), strikethrough and autolinks used throughout the lessons.
  const mod = await evaluate(lesson.body, { ...runtime, development: false, remarkPlugins: [remarkGfm] } as Parameters<typeof evaluate>[1]);
  const Content = mod.default as unknown as (p: { components: Record<string, unknown> }) => ReactNode;
  compiled.set(key, { version: lesson.body, Content });
  return Content;
}

export async function LessonView({
  lesson, opened, stepped, focusSections,
}: { lesson: LessonMeta; opened: string[]; stepped: string[]; focusSections?: string[] | null }) {
  const Content = await compile(lesson);
  return (
    <LessonShell nodeId={lesson.nodeId} sections={lesson.sections} initialOpened={opened} initialStepped={stepped} focusSections={focusSections}>
      <Content components={{ Section, WorkedExample, StackViz, Callout, Trap, CheatSheet, CheckYourself, TreeViz, pre: Pre, table: Table }} />
    </LessonShell>
  );
}
