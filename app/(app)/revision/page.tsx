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
      <div className="space-y-4 no-print">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <h1 className="text-3xl">Revision</h1>
            <p className="mt-1 text-muted-foreground">Short, repeatable material for the days between lessons and the last weeks before the exam.</p>
          </div>
          <span className="ml-auto"><PrintButton /></span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/revision/cards", title: "Flashcards", note: due.length ? `${due.length} due today` : "Nothing due today", hot: due.length > 0 },
            { href: "/revision/complexity", title: "Complexity table", note: "Time and space of every structure and algorithm" },
            { href: "/revision/traps", title: "Language traps", note: "C, C++, Java and Python behaviours that catch people" },
            { href: "/revision/mistakes", title: "My mistakes this week", note: "What you got wrong, grouped by cause" },
          ].map((t) => (
            <Link key={t.href} href={t.href} className={"rounded-lg border bg-card px-4 py-3 hover:border-primary/60" + (t.hot ? " border-primary/50" : "")}>
              <span className="block font-medium">{t.title}</span>
              <span className={"block text-sm " + (t.hot ? "text-primary" : "text-muted-foreground")}>{t.note}</span>
            </Link>
          ))}
        </div>
      </div>
      <h2 className="font-serif text-2xl font-semibold">Cheat sheets <span className="font-sans text-base font-normal text-muted-foreground">{lessons.length}</span></h2>
      {shown.length === 0 && <p className="text-muted-foreground">Cheat sheets appear as lessons are written.</p>}
      {shown.map((l) => (
        <section key={l.nodeId} className="rounded-xl border bg-card p-5 print:break-inside-avoid">
          <h3 className="mb-2 font-serif text-lg font-semibold"><Link href={`/topic/${l.nodeId}`} className="hover:underline">{syl.byId.get(l.nodeId)?.title ?? l.title}</Link></h3>
          <CheatSheetView lesson={l} />
        </section>
      ))}
    </div>
  );
}
