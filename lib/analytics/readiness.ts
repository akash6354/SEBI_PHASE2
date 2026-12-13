import "server-only";
import { getSyllabus } from "@/lib/content/syllabus";
import { attemptFacts, allProgress, openDoubts, settingsOf, stateOf } from "@/lib/learner/data";
import { dueReviews } from "@/lib/learner/overview";
import { readExamConfig, paper } from "@/lib/exam-config";
import { accuracyBy, readiness } from "./compute";
import { projectedScore } from "./projection";
import type { User } from "@/lib/identity";

export async function readinessFor(user: User) {
  const syl = getSyllabus();
  const settings = settingsOf(user);
  const cfg = await readExamConfig();
  const [facts, progress, doubts, overdue, proj] = await Promise.all([attemptFacts(user.id), allProgress(user.id), openDoubts(user.id), dueReviews(user), projectedScore(user)]);
  const trackW = (paper(cfg, "paper2")?.syllabusWeightage ?? {}) as Record<string, number>;
  const accByNode = new Map(accuracyBy(facts, (a) => a.nodeIds).map((x) => [x.key, x.accuracy]));
  const leaves = syl.leaves.filter((n) => n.track !== "eng" && (settings.showExtended || n.tier !== "extended"));
  const r = readiness({
    leaves: leaves.map((l) => ({ weight: (trackW[l.track] ?? 0.1) * syl.effectiveWeight(l.id), state: stateOf(progress.get(l.id)), accuracy: accByNode.get(l.id) ?? null })),
    mockRatio: proj ? proj.total / cfg.phase2.aggregateCutoffPercent : null,
    completeTopics: [...progress.values()].filter((p) => p.state === "complete").length,
    overdueReviews: overdue.length,
    openDoubts: doubts.length,
  });
  return { readiness: r, projection: proj, facts, progress, doubts, cfg };
}
