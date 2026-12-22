import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { getSyllabus, TRACKS } from "@/lib/content/syllabus";
import { allProgress, settingsOf, stateOf } from "@/lib/learner/data";
import { isReviewDue } from "@/lib/engine/state";
import { getLesson } from "@/lib/content/lessons";
import { STATE_DOT } from "@/components/state-badge";
import { cn } from "@/lib/utils";
import { DownloadPack } from "@/components/download-pack";
import { readExamConfig } from "@/lib/exam-config";
import type { SyllabusNode } from "@/lib/content/schemas";
import type { TopicState } from "@/lib/engine/types";

export const metadata = { title: "Syllabus" };

export default async function SyllabusPage() {
  const user = await requireUser();
  const settings = settingsOf(user);
  const syl = getSyllabus();
  const progress = await allProgress(user.id);
  const cfg = await readExamConfig();
  const p2 = cfg.phase2.papers.find((p) => p.id === "paper2");
  const trackWeight: Record<string, number | undefined> = (p2?.syllabusWeightage as Record<string, number> | undefined) ?? {};
  const now = new Date();

  const leafState = (id: string): TopicState => stateOf(progress.get(id));
  const leavesUnder = (id: string): SyllabusNode[] => {
    const n = syl.byId.get(id)!;
    if (n.isLeaf) return [n];
    return (syl.children.get(id) ?? []).flatMap((c) => leavesUnder(c.id));
  };
  const summary = (id: string) => {
    const ls = leavesUnder(id);
    const c = { complete: 0, weak: 0, learning: 0, not_started: 0 } as Record<TopicState, number>;
    for (const l of ls) c[leafState(l.id)]++;
    return { total: ls.length, ...c };
  };

  const tracks = TRACKS.filter((t) => t.id !== "ext" || settings.showExtended);

  const STATES: TopicState[] = ["not_started", "learning", "complete", "weak"];
  const STATE_WORD: Record<TopicState, string> = { not_started: "Not started", learning: "Learning", complete: "Complete", weak: "Weak" };
  const weightLabel = (t: (typeof tracks)[number]) => {
    const w = trackWeight[t.id];
    return t.paper === "paper1" ? "Paper 1" : w !== undefined ? `${Math.round(w * 100)}% of Paper 2` : "Supports Paper 2";
  };

  return (
    <div className="space-y-10">
      <header className="space-y-3">
        <h1 className="text-3xl">Syllabus</h1>
        <p className="max-w-2xl text-muted-foreground">
          Every topic in the exam, grouped by track. Start anywhere; prerequisites only shape what is recommended next.
        </p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {STATES.map((st) => (
            <span key={st} className="flex items-center gap-1.5"><span className={cn("size-2.5 rounded-full", STATE_DOT[st])} />{STATE_WORD[st]}</span>
          ))}
        </div>
      </header>

      <nav aria-label="Tracks" className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {tracks.map((t) => {
          const root = syl.byId.get(t.id);
          if (!root) return null;
          const s = summary(t.id);
          return (
            <a key={t.id} href={`#${t.id}`} className="rounded-lg border bg-card px-4 py-3 hover:border-primary/60">
              <span className="flex items-baseline gap-2">
                <span className="min-w-0 flex-1 truncate font-medium">{root.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{weightLabel(t)}</span>
              </span>
              <Bar s={s} />
              <span className="text-xs text-muted-foreground">{s.complete} of {s.total} complete{s.weak ? `, ${s.weak} weak` : ""}</span>
            </a>
          );
        })}
      </nav>
      {!settings.showExtended && <p className="text-sm text-muted-foreground">Topics beyond the official syllabus are hidden. You can show them in <Link href="/settings" className="underline underline-offset-2">Settings</Link>.</p>}

      {tracks.map((t) => {
        const root = syl.byId.get(t.id);
        if (!root) return null;
        const s = summary(t.id);
        return (
          <section key={t.id} id={t.id} className="scroll-mt-20">
            <header className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b pb-2">
              <h2 className="font-serif text-2xl font-semibold">{root.title}</h2>
              <span className="text-sm text-muted-foreground">{weightLabel(t)}, {s.complete} of {s.total} complete</span>
              <span className="ml-auto"><DownloadPack track={t.id} label="Offline pack" /></span>
            </header>
            <div className="grid gap-x-8 gap-y-6 md:grid-cols-2">
              {(syl.children.get(t.id) ?? []).map((group) => (
                <div key={group.id} id={group.id}>
                  <h3 className="mb-1.5 text-sm font-semibold text-muted-foreground">{group.title}</h3>
                  <ul className="divide-y divide-border/60 rounded-lg border bg-card">
                    {leavesUnder(group.id).map((leaf) => {
                      const p = progress.get(leaf.id);
                      const st = leafState(leaf.id);
                      const due = isReviewDue(st, p?.dueAt ?? null, now);
                      return (
                        <li key={leaf.id}>
                          <Link href={`/topic/${leaf.id}`} className="flex items-center gap-2.5 px-3 py-2 text-sm hover:bg-muted/60">
                            <span className={cn("size-2.5 shrink-0 rounded-full", STATE_DOT[st])} role="img" aria-label={STATE_WORD[st]} />
                            <span className={cn("min-w-0 flex-1 truncate", st === "complete" && "text-muted-foreground")}>{leaf.title}</span>
                            {due && <span className="shrink-0 rounded bg-warn/15 px-1.5 text-xs text-warn">review due</span>}
                            {p?.suspect && <span className="shrink-0 rounded bg-warn/15 px-1.5 text-xs text-warn">suspect</span>}
                            {!getLesson(leaf.id) && <span className="shrink-0 text-xs text-muted-foreground/70">no lesson yet</span>}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function Bar({ s }: { s: { total: number; complete: number; weak: number; learning: number } }) {
  const pct = (n: number) => `${(n / Math.max(1, s.total)) * 100}%`;
  return (
    <span className="my-2 flex h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
      <span className="bg-ok" style={{ width: pct(s.complete) }} />
      <span className="bg-bad" style={{ width: pct(s.weak) }} />
      <span className="bg-info" style={{ width: pct(s.learning) }} />
    </span>
  );
}
