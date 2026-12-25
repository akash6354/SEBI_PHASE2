/** Year plan phases and the daily practice set (SPEC §10). Pure. */

export type Phase = "learn" | "strengthen" | "exam";
export type YearPlan = {
  start: string; exam: string; totalDays: number; daysLeft: number;
  phases: { phase: Phase; from: string; to: string; days: number }[];
  current: Phase;
};

const DAY = 86_400_000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function yearPlan(params: { start: Date; exam: Date; today: Date; split: { learn: number; strengthen: number; exam: number } }): YearPlan {
  const { start, exam, today, split } = params;
  const total = Math.max(1, Math.round((exam.getTime() - start.getTime()) / DAY));
  const sum = split.learn + split.strengthen + split.exam;
  const lDays = Math.round((total * split.learn) / sum);
  const sDays = Math.round((total * split.strengthen) / sum);
  const at = (n: number) => new Date(start.getTime() + n * DAY);
  const phases = [
    { phase: "learn" as const, from: iso(start), to: iso(at(lDays)), days: lDays },
    { phase: "strengthen" as const, from: iso(at(lDays)), to: iso(at(lDays + sDays)), days: sDays },
    { phase: "exam" as const, from: iso(at(lDays + sDays)), to: iso(exam), days: total - lDays - sDays },
  ];
  const elapsed = Math.floor((today.getTime() - start.getTime()) / DAY);
  const current: Phase = elapsed < lDays ? "learn" : elapsed < lDays + sDays ? "strengthen" : "exam";
  return { start: iso(start), exam: iso(exam), totalDays: total, daysLeft: Math.max(0, Math.ceil((exam.getTime() - today.getTime()) / DAY)), phases, current };
}

/** "On track / behind by N topics": topics expected complete by now if learning is spread evenly over the learn phase. */
export function planProgress(plan: YearPlan, today: Date, totalTopics: number, completeTopics: number) {
  const learn = plan.phases[0];
  const elapsed = Math.max(0, (today.getTime() - new Date(learn.from).getTime()) / DAY);
  const expected = Math.min(totalTopics, Math.round((elapsed / Math.max(1, learn.days)) * totalTopics));
  const diff = completeTopics - expected;
  return { expected, complete: completeTopics, diff, status: diff >= 0 ? ("on track" as const) : ("behind" as const) };
}

export type PlanItem = {
  id: string;
  kind: "review" | "cards" | "doubts" | "weak" | "learn" | "english" | "grammar" | "sprint" | "mock" | "weekly";
  title: string;
  minutes: number;
  href?: string;
  session?: { mode: string; nodeId?: string };
};

export type PlanInputs = {
  date: string; // YYYY-MM-DD
  minutes: number;
  phase: Phase;
  dayOfWeek: number;
  weeklyTestDay: number;
  dueReviews: { nodeId: string; title: string }[];
  dueCards: number;
  doubtsDue: number;
  weak: { nodeId: string; title: string }[];
  next: { nodeId: string; title: string; track: string }[]; // recommended order
  trackWeight: Record<string, number>;
  englishRotation: number; // e.g. days since epoch
  grammarErrors: boolean;
};

/**
 * Builds the day's set in priority order, fitted to the time budget (SPEC §10.2):
 * reviews → doubts → weak re-teaching → new learning (split by weightage) → one English task + grammar drill → a sprint.
 * Exam phase adds a full mock twice a week; the weekly test lands on its configured day.
 */
export function dailyPlan(p: PlanInputs): PlanItem[] {
  const items: PlanItem[] = [];
  let left = p.minutes;
  const add = (it: PlanItem, required = false) => {
    if (!required && it.minutes > left) return false;
    items.push(it);
    left -= it.minutes;
    return true;
  };
  for (const r of p.dueReviews.slice(0, 4)) {
    // A Track E review is 10 drills on the topic (D-040); Paper 2 reviews are question sessions.
    const english = r.nodeId.startsWith("eng.");
    add({ id: `review:${r.nodeId}`, kind: "review", title: `Review: ${r.title}`, minutes: 15, ...(english ? { href: `/writing/drills?node=${r.nodeId}` } : { session: { mode: "review", nodeId: r.nodeId } }) }, items.length === 0);
  }
  if (p.dueCards) add({ id: "cards", kind: "cards", title: `${p.dueCards} flashcards / doubt cards due`, minutes: Math.min(20, 2 + Math.ceil(p.dueCards / 2)), href: "/revision/cards" });
  if (p.doubtsDue) add({ id: "doubts", kind: "doubts", title: `Retest ${p.doubtsDue} doubts with fresh variants`, minutes: Math.min(25, 5 + p.doubtsDue * 2), session: { mode: "doubts" } });
  for (const w of p.weak.slice(0, 2)) add({ id: `weak:${w.nodeId}`, kind: "weak", title: `Fix weak topic: ${w.title}`, minutes: 25, href: `/topic/${w.nodeId}` });

  if (p.phase === "exam" && (p.dayOfWeek === 3 || p.dayOfWeek === 6)) add({ id: "mock", kind: "mock", title: "Full Paper 2 mock + analysis", minutes: 150, href: "/mock" });
  if (p.dayOfWeek === p.weeklyTestDay) add({ id: "weekly", kind: "weekly", title: "Weekly test", minutes: 60, href: "/mock" });

  // English runs in parallel in every phase.
  const tasks = ["essay", "precis", "comprehension"] as const;
  const eng = tasks[p.englishRotation % 3];
  const englishMinutes = eng === "essay" ? 30 : 25;
  const reserve = englishMinutes + 10 + (p.phase === "learn" ? 0 : 10);

  // New learning, split by syllabus weightage; less of it outside the learn phase.
  const learnBudget = Math.max(0, left - reserve) * (p.phase === "learn" ? 1 : p.phase === "strengthen" ? 0.5 : 0.25);
  const perTopic = 30;
  const slots = Math.floor(learnBudget / perTopic);
  if (slots > 0) {
    const byTrack = new Map<string, typeof p.next>();
    for (const n of p.next) byTrack.set(n.track, [...(byTrack.get(n.track) ?? []), n]);
    const picked: typeof p.next = [];
    const share = new Map([...byTrack.keys()].map((t) => [t, 0]));
    while (picked.length < slots && [...byTrack.values()].some((xs) => xs.length)) {
      // Next topic from the track furthest below its weight share.
      let best: string | null = null, bestGap = -Infinity;
      for (const [t, xs] of byTrack) {
        if (!xs.length) continue;
        const gap = (p.trackWeight[t] ?? 0.1) - (share.get(t)! / Math.max(1, picked.length));
        if (gap > bestGap) { bestGap = gap; best = t; }
      }
      const n = byTrack.get(best!)!.shift()!;
      picked.push(n);
      share.set(best!, share.get(best!)! + 1);
    }
    for (const n of picked) add({ id: `learn:${n.nodeId}`, kind: "learn", title: `Learn: ${n.title}`, minutes: perTopic, href: `/topic/${n.nodeId}` });
  }

  add({ id: `english:${eng}`, kind: "english", title: `Writing: one ${eng === "precis" ? "précis" : eng}`, minutes: englishMinutes, href: `/writing?tab=${eng}` }, true);
  add({ id: "grammar", kind: "grammar", title: p.grammarErrors ? "Grammar drill from your own errors" : "Grammar drills", minutes: 10, href: p.grammarErrors ? "/writing/errors" : "/writing/drills" });
  add({ id: "sprint", kind: "sprint", title: "Speed sprint (10 questions)", minutes: 10, session: { mode: "sprint" } });
  return items;
}
