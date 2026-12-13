import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { loadLessons } from "@/lib/content/lessons";
import { getSyllabus } from "@/lib/content/syllabus";
import { dueCards } from "@/lib/learner/overview";
import { CheatSheetView } from "@/components/lesson/cheat-sheet-view";
import { PrintButton } from "@/components/print-button";

export const metadata = { title: "Revision" };

export default async function RevisionPage({ searchParams }: PageProps<"/revision">) {
  const user = await requireUser();
  const sp = await searchParams;
  const syl = getSyllabus();
  const lessons = loadLessons().lessons.filter((l) => l.sections.some((s) => s.kind === "cheat-sheet"));
  const due = await dueCards(user);
  const only = typeof sp.node === "string" ? sp.node : null;
  const shown = only ? lessons.filter((l) => l.nodeId === only) : lessons;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 no-print">
        <h1 className="text-2xl font-semibold">Revision</h1>
        <div className="ml-auto flex flex-wrap gap-2 text-sm">
          <Link href="/revision/cards" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Flashcards {due.length ? `(${due.length} due)` : ""}</Link>
          <Link href="/revision/complexity" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Complexity table</Link>
          <Link href="/revision/traps" className="rounded-lg border px-3 py-1.5 hover:bg-muted">Language traps</Link>
          <Link href="/revision/mistakes" className="rounded-lg border px-3 py-1.5 hover:bg-muted">My mistakes this week</Link>
          <PrintButton />
        </div>
      </div>
      <h2 className="text-lg font-semibold">Cheat sheets ({lessons.length})</h2>
      {shown.length === 0 && <p className="text-muted-foreground">Cheat sheets appear as lessons are written.</p>}
      {shown.map((l) => (
        <section key={l.nodeId} className="rounded-xl border p-4 print:break-inside-avoid">
          <h3 className="mb-1 font-semibold"><Link href={`/topic/${l.nodeId}`} className="hover:underline">{syl.byId.get(l.nodeId)?.title ?? l.title}</Link></h3>
          <CheatSheetView lesson={l} />
        </section>
      ))}
    </div>
  );
}
