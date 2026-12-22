"use client";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { CodingWorkspace } from "@/app/(app)/coding/[id]/workspace";
import { ExamHeader, ExamButton, ExamModal, TimeLeft, useCountdown, useLeaveGuard, exitFullscreen } from "./exam-chrome";

type Problem = Parameters<typeof CodingWorkspace>[0]["problem"];

/** Coding test inside the exam hall: problem tabs, timer, finish; no app navigation. */
export function CodingHall({ id, examName, username, secondsLeft, defaultLang, problems, initialVerdicts }: {
  id: string; examName: string; username: string; secondsLeft: number; defaultLang: string;
  problems: Problem[]; initialVerdicts: Record<string, string>;
}) {
  const router = useRouter();
  const [active, setActive] = useState(problems[0]?.id ?? "");
  const [verdicts, setVerdicts] = useState(initialVerdicts);
  const [confirm, setConfirm] = useState(false);
  const [finishing, setFinishing] = useState(false);
  useLeaveGuard(!finishing);

  const finish = useCallback(async () => {
    setFinishing(true);
    await fetch("/api/coding", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "finish", mockId: id }) }).catch(() => {});
    exitFullscreen();
    router.replace(`/coding/mock/${id}`);
  }, [id, router]);
  const left = useCountdown(secondsLeft, finish);

  const onVerdict = useCallback((pid: string, v: string) => {
    setVerdicts((m) => (m[pid] === "Accepted" ? m : { ...m, [pid]: v }));
  }, []);
  const solved = problems.filter((p) => verdicts[p.id] === "Accepted").length;
  const current = problems.find((p) => p.id === active);

  return (
    <div className="flex min-h-dvh flex-col">
      <ExamHeader examName={examName} paperTitle="Coding test" username={username} />
      <div className="flex flex-wrap items-center gap-2 border-b bg-[var(--ex-bar)] px-4 py-2">
        <div role="tablist" aria-label="Problems" className="flex flex-wrap gap-1.5">
          {problems.map((p, i) => {
            const v = verdicts[p.id];
            return (
              <button
                key={p.id}
                role="tab"
                aria-selected={active === p.id}
                onClick={() => setActive(p.id)}
                className={cn(
                  "flex items-center gap-2 rounded-md border px-3 py-1.5 text-sm",
                  active === p.id ? "border-[var(--primary)] bg-card font-semibold" : "bg-card/60 hover:bg-card",
                )}
              >
                <span className={cn("st size-6 text-xs", v === "Accepted" ? "st-ans" : v ? "st-not" : "st-none")}>{i + 1}</span>
                <span className="hidden max-w-40 truncate sm:inline">{p.title}</span>
              </button>
            );
          })}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <span className="text-sm">Solved <b>{solved}</b> of {problems.length}</span>
          <TimeLeft left={left} />
          <ExamButton tone="submit" onClick={() => setConfirm(true)}>Finish test</ExamButton>
        </div>
      </div>

      <main className="flex-1 p-4">
        {current ? (
          <CodingWorkspace key={current.id} problem={current} mockId={id} defaultLang={defaultLang} exam onVerdict={onVerdict} />
        ) : (
          <p className="text-sm">No problems are available for this test yet.</p>
        )}
      </main>

      {confirm && (
        <ExamModal title="Finish the coding test?" onClose={() => setConfirm(false)}>
          <p className="text-sm">You have solved {solved} of {problems.length} problems. After you finish, further submissions do not count towards this test.</p>
          <div className="mt-4 flex justify-end gap-2">
            <ExamButton onClick={() => setConfirm(false)}>Keep working</ExamButton>
            <ExamButton tone="submit" disabled={finishing} onClick={finish}>{finishing ? "Finishing…" : "Finish test"}</ExamButton>
          </div>
        </ExamModal>
      )}
    </div>
  );
}
