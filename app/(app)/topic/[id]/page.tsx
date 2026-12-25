import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/identity";
import { getSyllabus } from "@/lib/content/syllabus";
import { topicStatus } from "@/lib/learner/topic";
import { seenQuestionIds } from "@/lib/learner/data";
import { freshRemaining } from "@/lib/engine/select";
import { isReviewDue } from "@/lib/engine/state";
import { DIFFICULTIES, TYPE_LABEL } from "@/lib/content/schemas";
import { cellKey } from "@/lib/engine/coverage";
import { LessonView } from "@/components/lesson/lesson-view";
import { StateBadge } from "@/components/state-badge";
import { StartSessionButton } from "@/components/start-session-button";
import { cn } from "@/lib/utils";
import { ExplainBack } from "@/components/explain-back";
import { DownloadPack } from "@/components/download-pack";
import { CheckCircle2, Circle, AlertTriangle } from "lucide-react";

export async function generateMetadata({ params }: PageProps<"/topic/[id]">) {
  const { id } = await params;
  return { title: getSyllabus().byId.get(id)?.title ?? "Topic" };
}

const DIFF_LABEL: Record<string, string> = { easy: "Easy", medium: "Med", hard: "Hard", exam_plus: "Exam+" };

export default async function TopicPage({ params }: PageProps<"/topic/[id]">) {
  const { id } = await params;
  const user = await requireUser();
  const syl = getSyllabus();
  const node = syl.byId.get(id);
  if (!node) notFound();
  if (!node.isLeaf) {
    const kids = syl.children.get(id) ?? [];
    return (
      <div className="space-y-3">
        <h1 className="text-3xl">{node.title}</h1>
        <ul className="divide-y rounded-lg border bg-card">{kids.map((k) => <li key={k.id}><Link className="block px-4 py-2.5 hover:bg-muted/60" href={`/topic/${k.id}`}>{k.title}</Link></li>)}</ul>
      </div>
    );
  }

  const st = await topicStatus(user, id);
  const now = new Date();
  const reviewDue = isReviewDue(st.state, st.progress.dueAt, now);
  const seen = await seenQuestionIds(user.id, st.questions.map((q) => q.id));
  const groupOf = new Map(st.questions.map((q) => [q.id, q.groupId]));
  const fresh = freshRemaining(st.questions, { seen, seenGroups: new Set([...seen].map((x) => groupOf.get(x)!)), recentGroups: [] }, st.settings.preferredLanguages);
  const crumbs = syl.ancestors(id).slice(0, -1);
  const lp = st.progress.lessonProgress ?? { sectionsOpened: [], examplesStepped: [] };

  // Re-teaching: only the lesson sections mapped to the failing subconcepts / misconceptions (SPEC §6.7).
  const focus = st.state === "weak" ? st.progress.weakFocus : null;
  let focusSections: string[] | null = null;
  if (focus && st.lesson) {
    const lessonRefs = new Set(focus.misconceptions.map((m) => syl.misconceptions.get(m)?.lesson).filter((x): x is string => !!x && x.startsWith(`${id}#`)).map((x) => x.split("#")[1]));
    focusSections = st.lesson.sections
      .filter((s) => lessonRefs.has(s.id) || s.subconcepts.some((c) => focus.subconcepts.includes(c)) || s.kind === "traps")
      .map((s) => s.id);
  }
  const prereqWeak = node.prerequisites.filter((p) => syl.byId.get(p));
  // Track E topics are practised in the Writing Lab: drills and full tasks drive their state (D-040).
  const eng = st.english;
  const drillsHref = `/writing/drills?node=${id}`;
  const TASK_LABEL: Record<string, string> = { essay: "essay", precis: "précis", comprehension: "comprehension" };

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-6">
        <div>
          <p className="text-sm text-muted-foreground">
            {crumbs.map((c, i) => <span key={c.id}>{i > 0 && " › "}<Link href={c.isLeaf ? `/topic/${c.id}` : `/syllabus#${c.id}`} className="hover:underline">{c.title}</Link></span>)}
          </p>
          <h1 className="mt-1 text-3xl leading-tight">{node.title}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-muted-foreground">
            <StateBadge state={st.state} reviewDue={reviewDue} suspect={st.progress.suspect} />
            <span title="Share of its track's weight in the exam">{(syl.effectiveWeight(id) * 100).toFixed(1)}% of its track{node.tier !== "core" ? `, ${node.tier}` : ""}</span>
            {prereqWeak.length > 0 && <span>Builds on {prereqWeak.map((p, i) => <span key={p}>{i > 0 && ", "}<Link className="underline underline-offset-2 hover:text-foreground" href={`/topic/${p}`}>{syl.byId.get(p)!.title}</Link></span>)}</span>}
          </div>
        </div>

        {st.state === "weak" && (
          <div className="rounded-xl border border-bad/40 bg-bad/5 p-4">
            <p className="flex items-center gap-2 font-semibold text-bad"><AlertTriangle className="size-4" /> This topic is weak. Fix what is missing, then {eng ? "score well on a run of drills" : "pass the short gauntlet"}.</p>
            <ul className="mt-2 list-disc pl-5 text-sm">{(st.progress.weakReasons ?? []).map((r) => <li key={r}>{r}</li>)}</ul>
            {eng && (
              <p className="mt-2 text-sm">Re-read the lesson, then get ≥{Math.round(st.settings.weak.miniGauntletPass * 100)}% over your next {st.settings.weak.miniGauntletSize} choice drills for this topic.</p>
            )}
            {!eng && focus && (
              <p className="mt-2 text-sm">
                Focus: {focus.misconceptions.slice(0, 3).map((m) => syl.misconceptions.get(m)?.title ?? m).join(", ") || focus.subconcepts.slice(0, 3).join(", ")}.
                The lesson below shows only the sections for these. Then pass the mini-gauntlet (≥{Math.round(st.settings.weak.miniGauntletPass * 100)}% over {st.settings.weak.miniGauntletSize} questions).
              </p>
            )}
            {eng
              ? <Link href={drillsHref} className="mt-3 inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">Start the drills</Link>
              : <StartSessionButton mode="mini_gauntlet" nodeId={id} className="mt-3" back={`/topic/${id}`}>Start mini-gauntlet</StartSessionButton>}
          </div>
        )}

        {st.lesson ? (
          <LessonView lesson={st.lesson} opened={lp.sectionsOpened} stepped={lp.examplesStepped} focusSections={focusSections} />
        ) : (
          <div className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
            The lesson for this topic has not been written yet. You can still practise any verified questions below.
          </div>
        )}

        <div className="grid gap-6 pt-2 md:grid-cols-2">
        <ExplainBack nodeId={id} title={node.title} keyPoints={node.keyPoints} />

        <section>
          <h2 className="mb-2 text-xl font-semibold">Doubts in this topic <span className="font-sans text-base font-normal text-muted-foreground">{st.doubts.length}</span></h2>
          {st.doubts.length === 0 ? <p className="text-sm text-muted-foreground">No open doubts here.</p> : (
            <ul className="space-y-1 text-sm">
              {st.doubts.slice(0, 6).map((d) => (
                <li key={d.id}><Link href={`/doubts?open=${d.id}`} className="hover:underline">{d.misconceptionTag ? syl.misconceptions.get(d.misconceptionTag)?.title ?? d.misconceptionTag : d.kind === "skipped" ? "Skipped (I don't know)" : "Not sure"}</Link></li>
              ))}
            </ul>
          )}
          {st.doubts.length > 0 && <StartSessionButton mode="doubts" filters={{ nodeIds: [id] }} variant="outline" size="sm" className="mt-2" back={`/topic/${id}`}>Practise these doubts</StartSessionButton>}
        </section>
        </div>
      </div>

      <aside className="space-y-5 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto lg:pb-2">
        {eng ? (
        <div className="space-y-2 rounded-xl border p-4">
          <Link href={drillsHref} className="flex h-10 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            {reviewDue ? "Review due — do 10 drills" : st.state === "complete" ? "Practise more drills" : "Drills for this topic"}
          </Link>
          {st.questions.length > 0 && (
            <StartSessionButton mode="gauntlet" nodeId={id} variant="outline" className="w-full" back={`/topic/${id}`}>Practise questions ({st.questions.length})</StartSessionButton>
          )}
          {eng.taskKinds.map((k) => (
            <Link key={k} href={`/writing?tab=${k}`} className="flex h-9 w-full items-center justify-center rounded-md border px-4 text-sm hover:bg-muted">Write a full {TASK_LABEL[k] ?? k}</Link>
          ))}
          <p className="text-xs text-muted-foreground">{eng.closedAvailable} choice drills · {eng.drills.length} drill answers so far{eng.tasksAvailable ? ` · ${eng.tasks.length} task submissions` : ""}</p>
        </div>
        ) : (
        <div className="space-y-2 rounded-xl border p-4">
          <StartSessionButton mode="gauntlet" nodeId={id} className="w-full" size="lg" back={`/topic/${id}`}>
            {st.state === "complete" ? "Practise more" : "Practise this topic"}
          </StartSessionButton>
          {(reviewDue || st.state === "complete") && (
            <StartSessionButton mode="review" nodeId={id} variant={reviewDue ? "default" : "outline"} className="w-full" back={`/topic/${id}`}>
              {reviewDue ? "Review due — start review" : "Review now"}
            </StartSessionButton>
          )}
          {st.progress.suspect && <StartSessionButton mode="diagnostic" nodeId={id} variant="outline" className="w-full" back={`/topic/${id}`}>Diagnostic quiz (suspect)</StartSessionButton>}
          <p className="text-xs text-muted-foreground">{st.questions.length} questions, about {fresh} you have not seen</p>
          <DownloadPack node={id} />
        </div>
        )}

        <div className="rounded-xl border p-4">
          <p className="mb-2 flex items-baseline gap-2 text-sm font-semibold">To complete this topic<span className="ml-auto font-normal text-muted-foreground">{st.completion.criteria.filter((c) => c.met).length} of {st.completion.criteria.length}</span></p>
          <ul className="space-y-1.5 text-sm">
            {st.completion.criteria.map((c) => (
              <li key={c.id} className="flex gap-2">
                {c.met ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
                <span>{c.label}<span className="block text-xs text-muted-foreground">{c.detail}</span></span>
              </li>
            ))}
          </ul>
        </div>

        {!eng && (
        <details className="group rounded-xl border p-4">
          <summary className="cursor-pointer list-none text-sm font-semibold marker:hidden">Question types covered<span className="float-right text-muted-foreground group-open:rotate-180">⌄</span></summary>
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr><th className="pb-1 text-left font-normal text-muted-foreground">Type</th>{DIFFICULTIES.map((d) => <th key={d} className="pb-1 font-normal text-muted-foreground">{DIFF_LABEL[d]}</th>)}</tr>
              </thead>
              <tbody>
                {st.coverage.applicableTypes.map((t) => (
                  <tr key={t}>
                    <td className="pr-2 py-0.5">{TYPE_LABEL[t]}</td>
                    {DIFFICULTIES.map((d) => {
                      const c = st.coverage.byKey.get(cellKey(t, d))!;
                      const need = Math.min(st.settings.completion.minCorrectPerCell, c.availableGroups);
                      return (
                        <td key={d} className="p-0.5">
                          <div
                            title={c.availableGroups === 0 ? "No content yet" : `${c.correctGroups}/${need} correct · ${c.attempts} attempts · ${c.availableGroups} questions`}
                            className={cn(
                              "flex h-6 items-center justify-center rounded font-mono",
                              c.availableGroups === 0 ? "border border-dashed text-muted-foreground/50" : c.satisfied ? "bg-ok/25 text-ok" : c.correctGroups > 0 ? "bg-warn/20" : "bg-muted",
                            )}
                          >
                            {c.availableGroups === 0 ? "·" : `${Math.min(c.correctGroups, need)}/${need}`}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Each cell needs {st.settings.completion.minCorrectPerCell} correct answers to different questions. A dashed cell has no questions yet.</p>
        </details>
        )}

      </aside>
    </div>
  );
}
