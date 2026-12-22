"use client";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { UserRound, X } from "lucide-react";

export type Status = "none" | "not" | "ans" | "mark" | "ansmark";

export const STATUS_INFO: { key: Status; label: string; note?: string }[] = [
  { key: "ans", label: "Answered" },
  { key: "not", label: "Not Answered" },
  { key: "none", label: "Not Visited" },
  { key: "mark", label: "Marked for Review" },
  { key: "ansmark", label: "Answered & Marked for Review", note: "will be considered for evaluation" },
];

/** Top band: exam name on the left, candidate on the right. No app navigation. */
export function ExamHeader({ examName, paperTitle, username }: { examName: string; paperTitle: string; username: string }) {
  return (
    <header className="flex items-center gap-3 bg-[var(--ex-head)] px-4 py-2 text-[var(--ex-head-fg)] shadow-sm">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold sm:text-base">{examName}</p>
        <p className="truncate text-xs opacity-80">{paperTitle}</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <span className="hidden text-right text-xs leading-tight sm:block">
          <span className="block opacity-75">Candidate</span>
          <span className="font-mono font-semibold">{username}</span>
        </span>
        <span className="grid size-9 place-items-center rounded-md bg-white/15" aria-hidden><UserRound className="size-5" /></span>
      </div>
    </header>
  );
}

/** Seconds counter from the server-computed value; calls onExpire once when it reaches zero. */
export function useCountdown(seconds: number, onExpire: () => void) {
  const [left, setLeft] = useState(seconds);
  const expire = useRef(onExpire);
  useEffect(() => { expire.current = onExpire; }, [onExpire]);
  useEffect(() => {
    const end = Date.now() + seconds * 1000;
    let fired = false;
    const tick = () => {
      const l = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0 && !fired) { fired = true; expire.current(); }
    };
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [seconds]);
  return left;
}

export function fmtClock(s: number) {
  const x = Math.max(0, Math.floor(s));
  return `${String(Math.floor(x / 3600)).padStart(2, "0")}:${String(Math.floor((x % 3600) / 60)).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`;
}

export function TimeLeft({ left }: { left: number }) {
  const low = left <= 300;
  return (
    <div className={cn("flex items-center gap-2 rounded-md border px-3 py-1 text-sm", low ? "border-[var(--st-not)] bg-[var(--st-not)]/10 text-[var(--st-not)]" : "bg-card")} aria-live={low ? "polite" : "off"}>
      <span className="text-xs text-muted-foreground">Time Left</span>
      <span className="font-mono text-base font-semibold tabular-nums">{fmtClock(left)}</span>
    </div>
  );
}

export function StatusMark({ status, children, className }: { status: Status; children?: React.ReactNode; className?: string }) {
  return <span className={cn("st", `st-${status}`, className)}>{children}</span>;
}

export function Legend({ counts }: { counts: Record<Status, number> }) {
  return (
    <ul className="grid grid-cols-2 gap-x-2 gap-y-2 text-xs">
      {STATUS_INFO.map((s) => (
        <li key={s.key} className={cn("flex items-center gap-2", s.key === "ansmark" && "col-span-2")}>
          <StatusMark status={s.key} className="h-7 w-8 shrink-0 text-xs">{counts[s.key]}</StatusMark>
          <span className="leading-tight">{s.label}{s.note && <span className="block text-[10px] text-muted-foreground">({s.note})</span>}</span>
        </li>
      ))}
    </ul>
  );
}

/** A dialog rendered inside the exam hall so it keeps the exam's light theme. */
export function ExamModal({ title, onClose, children, wide }: { title: string; onClose?: () => void; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && onClose) onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-3" role="dialog" aria-modal="true" aria-label={title}>
      <div ref={ref} tabIndex={-1} className={cn("flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-lg bg-card shadow-xl outline-none", wide ? "max-w-4xl" : "max-w-xl")}>
        <div className="flex items-center gap-2 bg-[var(--ex-head)] px-4 py-2 text-[var(--ex-head-fg)]">
          <p className="font-semibold">{title}</p>
          {onClose && <button onClick={onClose} className="ml-auto rounded p-1 hover:bg-white/15" aria-label="Close"><X className="size-4" /></button>}
        </div>
        <div className="overflow-auto p-4">{children}</div>
      </div>
    </div>
  );
}

export function ExamButton({ tone = "plain", className, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "plain" | "primary" | "submit" }) {
  return (
    <button
      {...p}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1 rounded-md border px-3 text-sm font-medium transition-colors disabled:opacity-50",
        tone === "plain" && "bg-card hover:bg-muted",
        tone === "primary" && "border-transparent bg-primary text-primary-foreground hover:brightness-110",
        tone === "submit" && "border-transparent bg-[var(--st-ans)] text-white hover:brightness-110",
        className,
      )}
    />
  );
}

export function enterFullscreen() {
  try { void document.documentElement.requestFullscreen?.(); } catch {}
}
export function exitFullscreen() {
  try { if (document.fullscreenElement) void document.exitFullscreen(); } catch {}
}

/** Warn before closing or reloading the tab while an attempt is running (no lock-down, just a guard against accidents). */
export function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [active]);
}
