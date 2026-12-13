import { aiAvailable } from "@/lib/ai";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getTask } from "@/lib/writing/service";
import { getEnglish } from "@/lib/writing/content";
import { readExamConfig } from "@/lib/exam-config";
import { settingsOf } from "@/lib/learner/data";
import { WritingTask } from "./writing-task";

export const metadata = { title: "Writing task" };

export default async function WritingTaskPage({ params, searchParams }: PageProps<"/writing/task/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const sp = await searchParams;
  const task = await getTask(id);
  if (!task || task.kind === "drill") notFound();
  const cfg = await readExamConfig();
  const sec = cfg.phase2.papers.find((p) => p.id === "paper1")?.sections.find((s) => s.kind === task.kind);
  const rubric = getEnglish().rubrics.find((r) => r.kind === task.kind)!;
  const subs = await db.select().from(schema.writingSubmissions)
    .where(and(eq(schema.writingSubmissions.userId, user.id), eq(schema.writingSubmissions.taskId, id)))
    .orderBy(desc(schema.writingSubmissions.createdAt));
  const draft = subs.find((s) => s.isDraft);
  const versions = subs.filter((s) => !s.isDraft).map((s) => ({ id: s.id, version: s.version, text: s.text, wordCount: s.wordCount, wpm: s.wpm, createdAt: s.createdAt.toISOString(), checks: s.checks, feedback: s.feedback, scores: s.scores, parentId: s.parentSubmissionId }));
  return (
    <WritingTask
      task={{ id: task.id, kind: task.kind as "essay" | "precis" | "comprehension", content: task.content }}
      minutes={sec?.suggestedMinutes ?? 20}
      wordTarget={task.kind === "essay" ? sec?.wordTarget : undefined}
      wordLimit={task.kind === "essay" ? sec?.wordLimit : undefined}
      rubric={rubric}
      draft={draft?.text ?? ""}
      versions={versions as never}
      initialView={typeof sp.view === "string" ? Number(sp.view) : null}
      pasteGuard={settingsOf(user).pasteGuard}
      aiEnabled={aiAvailable()}
    />
  );
}
