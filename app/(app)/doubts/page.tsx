import Link from "next/link";
import { count, and, desc, eq, inArray } from "drizzle-orm";
import { SERVABLE } from "@/lib/learner/data";
import { requireUser } from "@/lib/identity";
import { db, schema } from "@/lib/db";
import { getSyllabus, TRACKS } from "@/lib/content/syllabus";
import { DOUBT_REASONS } from "@/lib/engine/doubts";
import { StartSessionButton } from "@/components/start-session-button";
import { DoubtEditor } from "./doubt-editor";
import { cn } from "@/lib/utils";
import { ExplanationText } from "@/components/explanation-text";
import { Markdown } from "@/components/markdown";

export const metadata = { title: "Doubts" };

const AGES: Record<string, number> = { "7d": 7, "30d": 30, "90d": 90 };

export default async function DoubtsPage({ searchParams }: PageProps<"/doubts">) {
  const user = await requireUser();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const f = { status: get("status") || "open", topic: get("topic"), track: get("track"), reason: get("reason"), misconception: get("misconception"), age: get("age"), open: get("open") };
  const syl = getSyllabus();

  // The doubt list and the open count are independent: fetch them together.
  const [rows, [{ openCount }]] = await Promise.all([db
    .select({ d: schema.doubts, q: { stem: schema.questions.stem, code: schema.questions.code, options: schema.questions.options, language: schema.questions.language, type: schema.questions.type, explanation: schema.questions.explanation } })
    .from(schema.doubts)
    .innerJoin(schema.questions, eq(schema.doubts.questionId, schema.questions.id))
    .where(and(eq(schema.doubts.userId, user.id), SERVABLE, f.status !== "all" ? eq(schema.doubts.status, f.status) : undefined, f.topic ? eq(schema.doubts.nodeId, f.topic) : undefined))
    .orderBy(desc(schema.doubts.createdAt))
    .limit(500),
  db.select({ openCount: count() }).from(schema.doubts).where(and(eq(schema.doubts.userId, user.id), eq(schema.doubts.status, "open"))),
  ]);

  const now = Date.now();
  const filtered = rows.filter(({ d }) =>
    (!f.track || syl.trackOf(d.nodeId) === f.track) &&
    (!f.reason || d.userReason === f.reason) &&
    (!f.misconception || d.misconceptionTag === f.misconception) &&
    (!f.age || now - d.createdAt.getTime() <= (AGES[f.age] ?? 9999) * 86_400_000),
  );
  const misconceptions = [...new Set(rows.map((r) => r.d.misconceptionTag).filter((x): x is string => !!x))];
  const topics = [...new Set(rows.map((r) => r.d.nodeId))];
  const cardsDue = await db.select({ id: schema.cards.id }).from(schema.cards).where(and(eq(schema.cards.userId, user.id), eq(schema.cards.cardType, "doubt"), inArray(schema.cards.refId, rows.map((r) => String(r.d.id)).concat(["-"]))));

  const link = (patch: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ ...f, open: "", ...patch }).filter(([, v]) => v));
    return `/doubts?${p.toString()}`;
  };
  const Chip = ({ k, v, label }: { k: string; v: string; label: string }) => (
    <Link href={link({ [k]: (f as Record<string, string>)[k] === v ? "" : v })} className={cn("rounded-full px-3 py-1 text-xs", (f as Record<string, string>)[k] === v ? "bg-primary/20 text-brand" : "bg-secondary text-muted-foreground hover:text-foreground")}>{label}</Link>
  );

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end gap-3">
        <div>
          <h1 className="text-3xl">Doubts</h1>
          <p className="mt-1 text-muted-foreground">{openCount} open. Every question you got wrong, skipped or guessed lands here. A doubt closes after you answer two new versions of it correctly on two different days.</p>
        </div>
        {openCount > 0 && <StartSessionButton mode="doubts" className="ml-auto" back="/doubts">Practise doubts</StartSessionButton>}
      </header>

      <div className="flex flex-wrap items-center gap-1.5">
        {[["open", "Open"], ["resolved", "Resolved"], ["all", "All"]].map(([v, l]) => <Chip key={v} k="status" v={v} label={l} />)}
      </div>
      <details className="rounded-lg bg-card px-4 py-3" open={!!(f.track || f.topic || f.reason || f.misconception || f.age)}>
        <summary className="cursor-pointer text-sm text-muted-foreground hover:text-foreground">Filter by track, topic, reason or date</summary>
        <div className="mt-3 space-y-2">
        <div className="flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted-foreground">Track</span>{TRACKS.map((t) => <Chip key={t.id} k="track" v={t.id} label={t.title} />)}</div>
        {topics.length > 0 && <div className="flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted-foreground">Topic</span>{topics.map((t) => <Chip key={t} k="topic" v={t} label={syl.byId.get(t)?.title ?? t} />)}</div>}
        <div className="flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted-foreground">Reason</span>{DOUBT_REASONS.map((r) => <Chip key={r} k="reason" v={r} label={r} />)}</div>
        {misconceptions.length > 0 && <div className="flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted-foreground">Misconception</span>{misconceptions.map((m) => <Chip key={m} k="misconception" v={m} label={syl.misconceptions.get(m)?.title ?? m} />)}</div>}
        <div className="flex flex-wrap gap-1"><span className="mr-1 text-xs text-muted-foreground">Age</span>{Object.keys(AGES).map((a) => <Chip key={a} k="age" v={a} label={`last ${a}`} />)}</div>
        </div>
      </details>

      {filtered.length === 0 ? (
        <p className="rounded-lg bg-card py-10 text-center text-muted-foreground">No doubts here. Wrong, skipped and guessed answers appear automatically.</p>
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg bg-card">
          {filtered.map(({ d, q }) => {
            const chosen = q.options.find((o) => o.id === d.chosenOption);
            const correct = q.options.find((o) => o.isCorrect);
            const m = d.misconceptionTag ? syl.misconceptions.get(d.misconceptionTag) : undefined;
            const steps = (d.resolveProgress ?? []).length;
            return (
              <li key={d.id}>
                <details open={f.open === String(d.id)}>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2 px-4 py-3 text-sm">
                    <span className={cn("w-20 shrink-0 text-xs font-medium", d.status === "open" ? "text-medium" : "text-ok")}>{d.status === "open" ? `${steps} of 2 done` : "Resolved"}</span>
                    <span className="font-medium">{syl.byId.get(d.nodeId)?.title ?? d.nodeId}</span>
                    <span className="text-muted-foreground">{m ? m.title : d.kind === "skipped" ? "I didn't know" : d.kind === "not_sure" ? "Not sure" : "Wrong"}</span>
                    {d.userReason && <span className="rounded-full border px-2 py-0.5 text-xs">{d.userReason}</span>}
                    <span className="ml-auto text-xs text-muted-foreground">{d.createdAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  </summary>
                  <div className="space-y-3 border-t px-4 py-3 text-sm">
                    <p className="whitespace-pre-wrap">{q.stem}</p>
                    {q.code && <pre className="max-h-72 overflow-auto rounded-lg border bg-code-bg p-3 font-mono text-xs">{q.code}</pre>}
                    <div className="grid gap-2 sm:grid-cols-2">
                      <p><span className="text-muted-foreground">Your answer: </span><span className="font-mono">{chosen?.text ?? (d.kind === "skipped" ? "I don't know" : "—")}</span></p>
                      <p><span className="text-muted-foreground">Correct: </span><span className="font-mono text-ok">{correct?.text}</span></p>
                    </div>
                    {chosen?.whyWrong && <p className="rounded bg-bad/5 p-2">{chosen.whyWrong}</p>}
                    {m && <p className="text-xs">Misconception: <b>{m.title}</b> — {m.belief} {m.lesson && <Link className="text-brand underline" href={`/topic/${m.lesson.split("#")[0]}`}>Re-read the lesson</Link>}</p>}
                    <ExplanationText className="text-muted-foreground" text={q.explanation} />
                    <DoubtEditor id={d.id} reason={d.userReason} notes={d.notes} />
                    {d.aiThread.length > 0 && <details><summary className="cursor-pointer text-xs text-muted-foreground">AI tutor conversation ({d.aiThread.length})</summary>{d.aiThread.map((t, i) => <div key={i} className="mt-2 text-xs"><b>{t.role}:</b>{t.role === "assistant" ? <Markdown className="mt-1 text-xs" text={t.content} /> : <p className="whitespace-pre-wrap">{t.content}</p>}</div>)}</details>}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {cardsDue.length > 0 && <p className="text-xs text-muted-foreground">{cardsDue.length} resolved doubts come back in flashcard review so they stay fixed.</p>}
    </div>
  );
}
