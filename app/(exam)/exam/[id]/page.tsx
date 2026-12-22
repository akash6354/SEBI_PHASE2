import { notFound, redirect } from "next/navigation";
import { inArray } from "drizzle-orm";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { readExamConfig } from "@/lib/exam-config";
import { getMock, mockQuestions, type MockAnswer } from "@/lib/mocks/paper2";
import { examFacts, secondsSince } from "@/lib/mocks/exam-facts";
import { McqHall } from "@/components/exam/mcq-hall";
import { Paper1Hall } from "@/components/exam/paper1-hall";

export const metadata = { title: "Exam in progress" };

/** A running attempt. Finished attempts go to their result page (which has the normal app navigation). */
export default async function ExamPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const m = await getMock(user, id);
  if (!m) notFound();
  if (m.submittedAt) redirect(m.kind === "paper1" ? `/mock/paper1?id=${id}` : `/mock/${id}`);
  const cfg = await readExamConfig();
  const elapsed = secondsSince(m.startedAt);

  if (m.kind === "paper1") {
    const snap = m.configSnapshot as { durationMinutes: number; sections: { kind: string; title: string; marks: number; suggestedMinutes?: number; wordTarget?: number; wordLimit?: number }[] };
    const tasks = await db.select().from(schema.writingTasks).where(inArray(schema.writingTasks.id, m.questionIds));
    const byId = new Map(tasks.map((t) => [t.id, t]));
    const ordered = m.questionIds.map((q) => byId.get(q)).filter((t) => t !== undefined);
    const { paperTitle, facts } = examFacts(cfg, "paper1");
    return (
      <Paper1Hall id={id} examName={cfg.examName} paperTitle={paperTitle} username={user.username}
        secondsLeft={Math.max(0, Math.round(snap.durationMinutes * 60 - elapsed))} sections={snap.sections}
        tasks={ordered.map((t) => ({ id: t.id, kind: t.kind, content: t.content as Record<string, unknown> }))} facts={facts} />
    );
  }

  const snap = m.configSnapshot as { durationMinutes: number; marksPerQuestion: number; negativeMarking: number; kind: string };
  const kind = snap.kind === "weekly" ? "weekly" : "paper2";
  const qs = await mockQuestions(id, m.questionIds, false);
  const { paperTitle, section, facts } = examFacts(cfg, kind);
  const shown = facts.kind === "mcq" ? { ...facts, minutes: snap.durationMinutes, questions: qs.length, marks: snap.marksPerQuestion, negative: snap.negativeMarking } : facts;
  return (
    <McqHall id={id} examName={cfg.examName} paperTitle={paperTitle} section={section} username={user.username}
      questions={qs} answers={(m.answers ?? {}) as Record<string, MockAnswer>}
      secondsLeft={Math.max(0, Math.round(snap.durationMinutes * 60 - elapsed))} marks={snap.marksPerQuestion} negative={snap.negativeMarking} facts={shown} />
  );
}
