"use client";
import { StatusMark, STATUS_INFO } from "./exam-chrome";

export type ExamFacts =
  | { kind: "mcq"; title: string; minutes: number; questions: number; marks: number; negative: number; section: string }
  | { kind: "paper1"; title: string; minutes: number; sections: { title: string; marks: number; suggestedMinutes?: number }[] };

/** General instructions shown before the exam and from the Instructions button. Wording is our own. */
export function InstructionsBody({ facts }: { facts: ExamFacts }) {
  return (
    <div className="space-y-4 text-sm leading-6">
      <section>
        <h3 className="mb-1 font-semibold">General instructions</h3>
        <ol className="list-decimal space-y-1 pl-5">
          <li>The total duration of <b>{facts.title}</b> is <b>{facts.minutes} minutes</b>.</li>
          {facts.kind === "mcq" ? (
            <>
              <li>There are <b>{facts.questions} questions</b> in one section ({facts.section}). Each correct answer earns <b>{facts.marks}</b> mark{facts.marks === 1 ? "" : "s"}; each wrong answer costs <b>{facts.negative}</b>. Unanswered questions score zero.</li>
              <li>The clock at the top right counts down the time left. When it reaches zero the test is submitted automatically; you do not need to press Submit.</li>
            </>
          ) : (
            <>
              <li>There are {facts.sections.length} sections: {facts.sections.map((s) => `${s.title} (${s.marks} marks${s.suggestedMinutes ? `, about ${s.suggestedMinutes} min` : ""})`).join(", ")}. Move between them with the tabs; your text in each section is kept.</li>
              <li>Answers are typed. Spell-check, auto-correct and pasting are switched off, as in the exam. When the clock reaches zero the paper is submitted automatically.</li>
            </>
          )}
        </ol>
      </section>
      {facts.kind === "mcq" && (
        <>
          <section>
            <h3 className="mb-2 font-semibold">The question palette</h3>
            <p className="mb-2">The panel on the right shows the status of every question with these symbols:</p>
            <ul className="space-y-2">
              {STATUS_INFO.map((s) => (
                <li key={s.key} className="flex items-center gap-3">
                  <StatusMark status={s.key} className="h-7 w-8 shrink-0 text-xs">{STATUS_INFO.indexOf(s) + 1}</StatusMark>
                  <span>{explain(s.key)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="mb-1 font-semibold">Answering a question</h3>
            <ol className="list-decimal space-y-1 pl-5">
              <li>Click an option to select it. Click <b>Clear Response</b> to remove your choice.</li>
              <li>Click <b>Save &amp; Next</b> to save the answer and move to the next question.</li>
              <li>Click <b>Mark for Review &amp; Next</b> to save the answer (if any), flag the question and move on. A marked question that has an answer is still evaluated.</li>
              <li><b>A choice is saved only through Save &amp; Next or Mark for Review &amp; Next.</b> Jumping to another question with the palette does not save the current choice.</li>
              <li>You can change a saved answer at any time before the test ends.</li>
            </ol>
          </section>
          <section>
            <h3 className="mb-1 font-semibold">Keyboard (optional)</h3>
            <p className="text-muted-foreground">1–4 select an option · Enter = Save &amp; Next · M = Mark for Review &amp; Next · C = Clear Response</p>
          </section>
        </>
      )}
    </div>
  );
}

function explain(k: string) {
  switch (k) {
    case "none": return "You have not visited the question yet.";
    case "not": return "You have visited the question but not answered it.";
    case "ans": return "You have answered the question.";
    case "mark": return "You have not answered the question but have marked it for review.";
    default: return "You have answered the question and marked it for review. It will be evaluated.";
  }
}
