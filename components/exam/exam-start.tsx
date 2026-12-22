"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ExamButton, ExamHeader, enterFullscreen } from "./exam-chrome";
import { InstructionsBody, type ExamFacts } from "./instructions";

/** The instructions screen before an attempt: read, tick the declaration, then begin (opens full screen). */
export function ExamStart({ kind, examName, paperTitle, username, facts }: {
  kind: "paper2" | "weekly" | "paper1"; examName: string; paperTitle: string; username: string; facts: ExamFacts;
}) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const begin = async () => {
    setBusy(true); setErr(null);
    enterFullscreen();
    try {
      const r = kind === "paper1"
        ? await fetch("/api/mocks/paper1", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "create" }) })
        : await fetch("/api/mocks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) });
      if (!r.ok) throw new Error(String(r.status));
      const { id } = (await r.json()) as { id: string };
      router.replace(`/exam/${id}`);
    } catch {
      setBusy(false);
      setErr("Could not start the test. Check that the server is running, then try again.");
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <ExamHeader examName={examName} paperTitle={paperTitle} username={username} />
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <main className="flex min-w-0 flex-1 flex-col">
          <div className="border-b bg-[var(--ex-bar)] px-5 py-2 font-semibold">Instructions</div>
          <div className="flex-1 overflow-auto px-5 py-4"><InstructionsBody facts={facts} /></div>
          <div className="space-y-3 border-t bg-card px-5 py-3">
            <label className="flex items-center gap-2 text-sm">
              Choose your default language:
              <select className="rounded border bg-card px-2 py-1" defaultValue="en" aria-label="Default language"><option value="en">English</option></select>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1 size-4 accent-[var(--primary)]" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>I have read and understood the instructions. I will not use any notes, devices or help during this practice test, and I will treat it as the real exam.</span>
            </label>
            {err && <p className="text-sm text-[var(--st-not)]">{err}</p>}
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/mock" className="text-sm text-muted-foreground hover:underline">Back to mocks</Link>
              <ExamButton tone="primary" className="ml-auto h-10 px-6" disabled={!agreed || busy} onClick={begin}>{busy ? "Preparing your test…" : "I am ready to begin"}</ExamButton>
            </div>
          </div>
        </main>
        <aside className="hidden w-72 border-l bg-card p-4 md:block">
          <div className="grid place-items-center gap-2 text-center">
            <span className="grid size-24 place-items-center rounded-md bg-muted text-muted-foreground" aria-hidden>
              <svg viewBox="0 0 24 24" className="size-16" fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z" /></svg>
            </span>
            <p className="font-mono font-semibold">{username}</p>
            <p className="text-xs text-muted-foreground">{paperTitle}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
