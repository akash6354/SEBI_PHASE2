import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { weakTopics } from "@/lib/learner/overview";
import { getSyllabus } from "@/lib/content/syllabus";
import { StartSessionButton } from "@/components/start-session-button";

export const metadata = { title: "Weak topics" };

export default async function WeakPage() {
  const user = await requireUser();
  const list = await weakTopics(user);
  const syl = getSyllabus();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Weak topics</h1>
      <p className="text-sm text-muted-foreground">A topic becomes weak when recent accuracy drops, the same misconception keeps recurring, or a spaced review fails. Each one shows only the lesson parts you are missing, then a mini-gauntlet.</p>
      {list.length === 0 ? <p className="py-10 text-center text-muted-foreground">Nothing weak right now.</p> : (
        <ul className="space-y-3">
          {list.map((w) => (
            <li key={w.nodeId} className="rounded-xl border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <Link href={`/topic/${w.nodeId}`} className="font-semibold hover:underline">{w.title}</Link>
                {w.weak && <span className="rounded-full bg-bad/15 px-2 py-0.5 text-xs text-bad">weak</span>}
                {w.suspect && <span className="rounded-full bg-warn/15 px-2 py-0.5 text-xs text-warn">suspect prerequisite</span>}
              </div>
              {w.reasons.length > 0 && <ul className="mt-2 list-disc pl-5 text-sm">{w.reasons.map((r) => <li key={r}>{r}</li>)}</ul>}
              {w.focus && w.focus.misconceptions.length > 0 && <p className="mt-1 text-sm text-muted-foreground">Missing: {w.focus.misconceptions.map((m) => syl.misconceptions.get(m)?.title ?? m).join(", ")}</p>}
              <div className="mt-3 flex gap-2">
                <Link href={`/topic/${w.nodeId}`} className="rounded-lg border px-3 py-1.5 text-sm hover:bg-muted">Re-teach</Link>
                {w.weak && <StartSessionButton mode="mini_gauntlet" nodeId={w.nodeId} size="sm" back="/weak">Mini-gauntlet</StartSessionButton>}
                {w.suspect && <StartSessionButton mode="diagnostic" nodeId={w.nodeId} size="sm" variant="outline" back="/weak">Diagnostic quiz</StartSessionButton>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
