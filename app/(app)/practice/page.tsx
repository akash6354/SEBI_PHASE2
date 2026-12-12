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
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Practice</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Learn path</p>
          <p className="mb-3 text-sm text-muted-foreground">Topics in recommended order (never locked).</p>
          <Link href="/syllabus" className="text-sm text-primary underline">Open the syllabus map</Link>
        </div>
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Practice my doubts</p>
          <p className="mb-3 text-sm text-muted-foreground">Fresh variants of everything you missed.</p>
          <StartSessionButton mode="doubts" size="sm" back="/practice">Start</StartSessionButton>
        </div>
        <div className="rounded-xl border p-4">
          <p className="font-semibold">Speed sprint</p>
          <p className="mb-3 text-sm text-muted-foreground">10 questions against a target pace.</p>
          <StartSessionButton mode="sprint" size="sm" back="/practice">Sprint</StartSessionButton>
        </div>
      </div>
      <div className="rounded-xl border p-4">
        <p className="mb-3 font-semibold">Custom practice</p>
        <CustomPracticeForm tracks={TRACKS.filter((t) => t.id !== "eng" && (settings.showExtended || t.id !== "ext")).map((t) => ({ id: t.id, title: t.title }))} topics={topics} />
      </div>
    </div>
  );
}
