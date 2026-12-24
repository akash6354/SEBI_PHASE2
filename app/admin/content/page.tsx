import { requireAdmin } from "@/lib/identity";
import Link from "next/link";
import { getSyllabus } from "@/lib/content/syllabus";
import { contentStats } from "@/lib/content/stats";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ContentStatsPage({ searchParams }: PageProps<"/admin/content">) {
  await requireAdmin();
  const sp = await searchParams;
  const all = sp.all === "1";
  const s = await contentStats(getSyllabus());
  const nodes = all ? s.nodes : s.nodes.filter((n) => n.banked || n.lesson || n.templates || n.flashcards || n.pendingTheory);
  const T = s.targets, t = s.totals, p1 = s.paper1;
  const Bar = ({ label, have, want }: { label: string; have: number; want: number }) => (
    <div className="text-sm">
      <div className="flex justify-between"><span>{label}</span><span className="font-mono text-xs">{have.toLocaleString()} / {want.toLocaleString()}</span></div>
      <div className="mt-1 h-1.5 overflow-hidden rounded bg-muted"><div className={cn("h-full", have >= want ? "bg-ok" : "bg-primary")} style={{ width: `${Math.min(100, (have / want) * 100)}%` }} /></div>
    </div>
  );
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Content stats</h1>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-xl border p-4">
          <p className="font-semibold">Paper 2</p>
          <Bar label="Paper 2 leaves meeting Definition of Done" have={t.leavesDone} want={t.paper2Leaves} />
          <Bar label="Track E leaves meeting Definition of Done" have={t.trackEDone} want={t.trackELeaves} />
          <Bar label="Lessons complete" have={t.lessons} want={s.nodes.length} />
          <Bar label="Verified banked questions" have={t.banked} want={T.bankedPerLeaf * T.paper2Leaves} />
          <Bar label="Templates" have={t.templates} want={T.templatesPerLeaf * T.paper2Leaves} />
          <Bar label="Verified pool instances" have={t.pool} want={T.pool} />
          <Bar label="Coding problems" have={t.codingProblems} want={T.codingProblems} />
          <Bar label="Flashcards" have={t.flashcards} want={T.flashcardsPerLeaf * t.paper2Leaves} />
          <p className="text-xs text-muted-foreground">{t.pendingTheory} theory questions awaiting blind passes.</p>
        </div>
        <div className="space-y-3 rounded-xl border p-4">
          <p className="font-semibold">Paper 1</p>
          <Bar label="Essay topics" have={p1.essayTopics} want={T.essayTopics} />
          <Bar label="Model essays" have={p1.modelEssays} want={T.modelEssays} />
          <Bar label="Précis passages" have={p1.precis} want={T.precis} />
          <Bar label="Comprehension passages" have={p1.comprehension} want={T.comprehension} />
          <Bar label="Drill items" have={p1.drills} want={T.drills} />
          <Bar label="Knowledge cards" have={p1.knowledgeCards} want={T.knowledgeCards} />
          <Bar label="Calibration answers" have={p1.calibration} want={T.calibrationPerTask * 3} />
        </div>
      </div>
      <div className="rounded-xl border p-4">
        <p className="mb-2 font-semibold">Fill next (biggest gaps × weightage)</p>
        <ol className="list-decimal space-y-0.5 pl-5 text-sm">{s.nextUp.map((n) => <li key={n.id}><Link className="hover:underline" href={`/topic/${n.id}`}>{n.title}</Link> <span className="text-muted-foreground">— {n.gaps.slice(0, 3).join("; ")}</span></li>)}</ol>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <div className="flex items-center justify-between px-4 py-2"><p className="font-semibold">Per node</p><Link className="text-xs underline" href={all ? "/admin/content" : "/admin/content?all=1"}>{all ? "only nodes with content" : `show all ${s.nodes.length}`}</Link></div>
        <table className="w-full text-xs">
          <thead className="bg-muted/50"><tr>{["node", "lesson", "examples", "banked", "theory pending", "empty cells", "templates", "pool", "flashcards", "gaps"].map((h) => <th key={h} className="px-2 py-1 text-left font-medium">{h}</th>)}</tr></thead>
          <tbody>
            {nodes.map((n) => (
              <tr key={n.id} className="border-t">
                <td className="px-2 py-1"><Link href={`/topic/${n.id}`} className="hover:underline">{n.id}</Link></td>
                <td className="px-2">{n.lesson ? "✓" : n.lessonMissing.includes("all") ? "—" : "part"}</td>
                <td className="px-2">{n.workedExamples}</td>
                <td className={cn("px-2", n.banked >= T.bankedPerLeaf ? "text-ok" : "")}>{n.banked}</td>
                <td className="px-2">{n.pendingTheory}</td>
                <td className={cn("px-2", n.emptyCells ? "text-warn" : "text-ok")}>{n.emptyCells}</td>
                <td className="px-2">{n.templates}</td>
                <td className="px-2">{n.poolInstances}</td>
                <td className="px-2">{n.flashcards}</td>
                <td className="px-2 text-muted-foreground">{n.gaps.join("; ") || "✓"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
