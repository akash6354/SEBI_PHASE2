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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <h1 className="text-2xl font-semibold">Syllabus map</h1>
        <div className="flex gap-3 text-xs text-muted-foreground">
          {(["not_started", "learning", "complete", "weak"] as TopicState[]).map((s) => (
            <span key={s} className="flex items-center gap-1"><span className={cn("size-2.5 rounded-full", STATE_DOT[s])} />{s.replace("_", " ")}</span>
          ))}
        </div>
        {!settings.showExtended && <span className="text-xs text-muted-foreground">Extended (beyond-syllabus) topics are hidden — enable them in Settings.</span>}
      </div>

      {tracks.map((t) => {
        const root = syl.byId.get(t.id);
        if (!root) return null;
        const s = summary(t.id);
        const weight = trackWeight[t.id];
        return (
          <section key={t.id} id={t.id} className="rounded-xl border">
            <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
              <h2 className="font-semibold">{root.title}</h2>
              <span className="text-xs text-muted-foreground">
                {t.paper === "paper1" ? "Paper 1" : weight !== undefined ? `Paper 2 · ${Math.round(weight * 100)}% weight` : "Paper 2 · supporting"}
              </span>
              <div className="ml-auto flex h-2 w-40 overflow-hidden rounded-full bg-muted" title={`${s.complete} complete, ${s.weak} weak, ${s.learning} learning of ${s.total}`}>
                <div className="bg-ok" style={{ width: `${(s.complete / s.total) * 100}%` }} />
                <div className="bg-bad" style={{ width: `${(s.weak / s.total) * 100}%` }} />
                <div className="bg-info" style={{ width: `${(s.learning / s.total) * 100}%` }} />
              </div>
              <span className="text-xs text-muted-foreground">{s.complete}/{s.total}</span>
              <DownloadPack track={t.id} label="Offline pack" />
            </header>
            <div className="grid gap-x-6 gap-y-4 p-4 md:grid-cols-2">
              {(syl.children.get(t.id) ?? []).map((group) => (
                <div key={group.id} id={group.id}>
                  <h3 className="mb-1 text-sm font-semibold">{group.title}</h3>
                  <ul className="space-y-0.5">
                    {leavesUnder(group.id).map((leaf) => {
                      const p = progress.get(leaf.id);
                      const st = leafState(leaf.id);
                      const due = isReviewDue(st, p?.dueAt ?? null, now);
                      return (
                        <li key={leaf.id}>
                          <Link href={`/topic/${leaf.id}`} className="group flex items-center gap-2 rounded px-1 py-0.5 text-sm hover:bg-muted">
                            <span className={cn("size-2.5 shrink-0 rounded-full", STATE_DOT[st])} aria-label={st} />
                            <span className="truncate">{leaf.title}</span>
                            {due && <span className="rounded bg-warn/15 px-1 text-[10px] text-warn">review</span>}
                            {p?.suspect && <span className="rounded bg-warn/15 px-1 text-[10px] text-warn">suspect</span>}
                            {!getLesson(leaf.id) && <span className="ml-auto text-[10px] text-muted-foreground/60">no lesson yet</span>}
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
