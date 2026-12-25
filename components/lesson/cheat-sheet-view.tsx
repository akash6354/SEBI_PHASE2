import "server-only";
import { evaluate } from "@mdx-js/mdx";
import remarkGfm from "remark-gfm";
import * as runtime from "react/jsx-runtime";
import type { ReactNode } from "react";
import type { LessonMeta } from "@/lib/content/lessons";
import { VIZ_NAMES } from "@/lib/viz/from-props";

type Content = (p: { components: Record<string, unknown> }) => ReactNode;
// Compiled lessons, reused across requests (the revision page shows every lesson's cheat sheet).
const cache = new Map<string, { body: string; Content: Content }>();

async function compiled(lesson: LessonMeta): Promise<Content> {
  const hit = cache.get(lesson.nodeId);
  if (hit && hit.body === lesson.body) return hit.Content;
  const mod = await evaluate(lesson.body, { ...runtime, development: false, remarkPlugins: [remarkGfm] } as Parameters<typeof evaluate>[1]);
  const Content = mod.default as unknown as Content;
  cache.set(lesson.nodeId, { body: lesson.body, Content });
  return Content;
}

/** Renders only the cheat-sheet section of a lesson (for the revision pages and printing). */
export async function CheatSheetView({ lesson, kinds = ["cheat-sheet"] }: { lesson: LessonMeta; kinds?: string[] }) {
  const Content = await compiled(lesson);
  const none = () => null;
  const pass = ({ children }: { children?: ReactNode }) => <>{children}</>;
  return (
    <div className="prose-lesson text-sm">
      <Content
        components={{
          Section: ({ kind, children }: { kind: string; children: ReactNode }) => (kinds.includes(kind) ? <>{children}</> : null),
          CheatSheet: pass, Trap: ({ title, children }: { title: string; children: ReactNode }) => <div><b>{title}.</b> {children}</div>,
          ...Object.fromEntries(VIZ_NAMES.map((n) => [n, none])),
          Callout: pass, WorkedExample: none, CheckYourself: none,
        }}
      />
    </div>
  );
}
