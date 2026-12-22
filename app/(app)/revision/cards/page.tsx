import { requireUser } from "@/lib/identity";
import { dueCardViews } from "@/lib/learner/cards";
import { getSyllabus } from "@/lib/content/syllabus";
import { CardReviewer } from "./card-reviewer";

export const metadata = { title: "Flashcards" };

export default async function CardsPage() {
  const user = await requireUser();
  const syl = getSyllabus();
  const cards = (await dueCardViews(user)).map((c) => ({ ...c, topic: syl.byId.get(c.topic)?.title ?? c.topic }));
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-2xl font-semibold">Flashcards</h1>
      <p className="text-sm text-muted-foreground">Cards come back just before you would forget them. New cards come from topics you have started, up to 20 a day. Press Space to show the answer.</p>
      <CardReviewer cards={cards} />
    </div>
  );
}
