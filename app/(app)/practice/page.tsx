import Link from "next/link";
import { requireUser } from "@/lib/identity";
import { getSyllabus, TRACKS } from "@/lib/content/syllabus";
import { settingsOf } from "@/lib/learner/data";
import { StartSessionButton } from "@/components/start-session-button";
import { CustomPracticeForm } from "./custom-form";

export const metadata = { title: "Practice" };

export default async function PracticeIndex() {
  const user = await requireUser();
  const syl = getSyllabus();
  const settings = settingsOf(user);
  const topics = syl.leaves
    .filter((n) => n.track !== "eng" && (settings.showExtended || n.tier !== "extended"))
    .map((n) => ({ id: n.id, title: n.title, track: n.track }));
  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl">Practice</h1>
        <p className="mt-1 text-muted-foreground">Quick sessions, or build your own set. To practise one topic, open it from the syllabus.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col rounded-lg bg-card p-5">
          <p className="text-lg font-semibold">My doubts</p>
          <p className="mt-1 flex-1 text-sm text-muted-foreground">New versions of the questions you missed or skipped.</p>
          <StartSessionButton mode="doubts" className="mt-4 w-full" back="/practice">Practise doubts</StartSessionButton>
        </div>
        <div className="flex flex-col rounded-lg bg-card p-5">
          <p className="text-lg font-semibold">Speed sprint</p>
          <p className="mt-1 flex-1 text-sm text-muted-foreground">10 questions against the exam pace.</p>
          <StartSessionButton mode="sprint" variant="secondary" className="mt-4 w-full" back="/practice">Start sprint</StartSessionButton>
        </div>
        <div className="flex flex-col rounded-lg bg-card p-5">
          <p className="text-lg font-semibold">Coding problems</p>
          <p className="mt-1 flex-1 text-sm text-muted-foreground">Write full programs judged against hidden tests.</p>
          <Link href="/coding" className="mt-4 inline-flex h-9 items-center justify-center rounded-md bg-secondary px-4 text-sm font-medium hover:bg-accent">Open problems</Link>
        </div>
      </div>
      <section className="rounded-lg bg-card p-5">
        <h2 className="mb-4 text-xl font-semibold">Build your own set</h2>
        <CustomPracticeForm tracks={TRACKS.filter((t) => t.id !== "eng" && (settings.showExtended || t.id !== "ext")).map((t) => ({ id: t.id, title: t.title }))} topics={topics} />
      </section>
    </div>
  );
}
