import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { getSyllabus } from "@/lib/content/syllabus";
import { loadLessons } from "@/lib/content/lessons";
import { CheatSheetView } from "@/components/lesson/cheat-sheet-view";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Language traps" };

/** Traps compendium: every misconception the app tracks, grouped by the topic that teaches the fix, plus lesson trap lists. */
export default async function TrapsPage() {
  await requireUser();
  const syl = getSyllabus();
  const groups = new Map<string, { id: string; title: string; belief: string; lesson: string | null }[]>();
  for (const m of syl.misconceptions.values()) {
    const k = m.owner ?? "general";
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }
  const lessons = loadLessons().lessons.filter((l) => l.sections.some((s) => s.kind === "traps"));
  return (
    <div className="space-y-5">
      <div className="flex items-center"><h1 className="text-2xl font-semibold">Language traps compendium</h1><span className="ml-auto"><PrintButton /></span></div>
      <div className="grid gap-3 md:grid-cols-2">
        {[...groups.entries()].sort((a, b) => (syl.byId.get(a[0])?.recommendedOrder ?? 999) - (syl.byId.get(b[0])?.recommendedOrder ?? 999)).map(([owner, ms]) => (
          <section key={owner} className="rounded-xl border p-4 text-sm print:break-inside-avoid">
            <h2 className="mb-1 font-semibold">{owner === "general" ? "General" : <Link className="hover:underline" href={`/topic/${owner}`}>{syl.byId.get(owner)?.title ?? owner}</Link>}</h2>
            <ul className="space-y-1">{ms.map((m) => <li key={m.id}><b>{m.title}</b> — <span className="text-muted-foreground">{m.belief}</span></li>)}</ul>
          </section>
        ))}
      </div>
      {lessons.map((l) => (
        <section key={l.nodeId} className="rounded-xl border p-4 print:break-inside-avoid">
          <h2 className="mb-1 font-semibold">Traps: {syl.byId.get(l.nodeId)?.title}</h2>
          <CheatSheetView lesson={l} kinds={["traps"]} />
        </section>
      ))}
    </div>
  );
}
