import { requireUser } from "@/lib/identity";
import { getEnglish } from "@/lib/writing/content";

export const metadata = { title: "Knowledge bank" };

export default async function KnowledgePage() {
  await requireUser();
  const cards = getEnglish().knowledge;
  const themes = [...new Set(cards.map((c) => c.theme))];
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-2xl font-semibold">Knowledge bank</h1>
      <p className="text-sm text-muted-foreground">Arguments, angles and examples for likely essay themes. Any specific figure carries its source; cards with an unsourced figure are marked “needs review” — don&apos;t quote those numbers in the exam.</p>
      {themes.map((t) => (
        <section key={t} className="space-y-2">
          <h2 className="font-semibold">{t}</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {cards.filter((c) => c.theme === t).map((c) => (
              <div key={c.id} className="rounded-xl border p-4 text-sm print:break-inside-avoid">
                <p className="font-medium">{c.title} {c.needsReview && <span className="ml-1 rounded-full bg-warn/15 px-2 text-xs text-warn">needs review</span>}</p>
                <p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">Arguments</p>
                <ul className="list-disc pl-5">{c.arguments.map((a) => <li key={a}>{a}</li>)}</ul>
                {c.angles.length > 0 && <><p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">Angles</p><ul className="list-disc pl-5">{c.angles.map((a) => <li key={a}>{a}</li>)}</ul></>}
                {c.examples.length > 0 && <><p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">Examples</p><ul className="list-disc pl-5">{c.examples.map((a) => <li key={a}>{a}</li>)}</ul></>}
                {c.figures.length > 0 && <><p className="mt-2 text-xs font-semibold uppercase text-muted-foreground">Figures</p><ul className="list-disc pl-5">{c.figures.map((f) => <li key={f.text}>{f.text} <span className="text-xs text-muted-foreground">{f.source ? `— ${f.source}` : "— no source (needs review)"}</span></li>)}</ul></>}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
