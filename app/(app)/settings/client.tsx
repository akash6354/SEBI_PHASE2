"use client";
import { useActionState, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { switchUserAction, saveSettingsAction, saveExamConfigAction } from "./actions";
import type { UserSettings } from "@/lib/settings";
import { THEMES, THEME_INFO, saveTheme, type Theme } from "@/lib/theme";
import { useTheme } from "@/components/theme-toggle";

export function SwitchUserButton() {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() => {
        try { localStorage.removeItem("dryrun_username"); } catch {}
        start(() => switchUserAction());
      }}
    >
      Switch user
    </Button>
  );
}

const LANGS = [["c", "C"], ["cpp", "C++"], ["java", "Java"], ["python", "Python"]] as const;

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-wrap items-center gap-2 text-sm">
      <span className="w-56 shrink-0">{label}{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
      {children}
    </label>
  );
}
const inputCls = "w-28 rounded-md border bg-background px-2 py-1";

export function SettingsForm({ settings }: { settings: UserSettings & { timeZone: string } }) {
  const [state, action, pending] = useActionState(saveSettingsAction, {});
  const s = settings;
  return (
    <form action={action} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="mb-1 text-sm font-medium">Preferred languages</legend>
        <div className="flex gap-3">
          {LANGS.map(([v, l]) => (
            <label key={v} className="flex items-center gap-1 text-sm"><input type="checkbox" name="lang" value={v} defaultChecked={s.preferredLanguages.includes(v)} /> {l}</label>
          ))}
        </div>
      </fieldset>
      <Field label="Exam date"><input type="date" name="examDate" defaultValue={s.examDate ?? ""} className="rounded-md border bg-background px-2 py-1" /></Field>
      <Field label="Daily study minutes"><input type="number" name="dailyMinutes" defaultValue={s.dailyMinutes} className={inputCls} /></Field>
      <Field label="Time zone" hint="Used for streaks and “2 different days”"><input name="timeZone" defaultValue={s.timeZone} className="w-48 rounded-md border bg-background px-2 py-1" /></Field>
      <Field label="Show extended (beyond-syllabus) topics"><input type="checkbox" name="showExtended" defaultChecked={s.showExtended} /></Field>
      <Field label="Strict weak mode" hint="Any single wrong answer marks a complete topic weak"><input type="checkbox" name="strictWeakMode" defaultChecked={s.strictWeakMode} /></Field>
      <Field label="Block paste in the writing editor"><input type="checkbox" name="pasteGuard" defaultChecked={s.pasteGuard} /></Field>

      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">Completion rule</summary>
        <div className="mt-3 space-y-2">
          <Field label="Require lesson sections + examples"><input type="checkbox" name="c.requireLesson" defaultChecked={s.completion.requireLesson} /></Field>
          <Field label="Correct answers per cell"><input type="number" name="c.minCorrectPerCell" defaultValue={s.completion.minCorrectPerCell} className={inputCls} /></Field>
          <Field label="Accuracy window (gauntlet answers)"><input type="number" name="c.accuracyWindow" defaultValue={s.completion.accuracyWindow} className={inputCls} /></Field>
          <Field label="Accuracy threshold (%)"><input type="number" name="c.accuracyThreshold" defaultValue={Math.round(s.completion.accuracyThreshold * 100)} className={inputCls} /></Field>
          <Field label="≥1 hard correct per type"><input type="checkbox" name="c.requireHardPerType" defaultChecked={s.completion.requireHardPerType} /></Field>
          <Field label="Missed misconceptions fixed"><input type="checkbox" name="c.requireMisconceptionsFixed" defaultChecked={s.completion.requireMisconceptionsFixed} /></Field>
        </div>
      </details>
      <details className="rounded-lg border p-3">
        <summary className="cursor-pointer text-sm font-medium">Weak triggers and re-teaching</summary>
        <div className="mt-3 space-y-2">
          <Field label="Rolling window (attempts)"><input type="number" name="w.rollingWindow" defaultValue={s.weak.rollingWindow} className={inputCls} /></Field>
          <Field label="Weak below accuracy (%)"><input type="number" name="w.rollingThreshold" defaultValue={Math.round(s.weak.rollingThreshold * 100)} className={inputCls} /></Field>
          <Field label="Same-misconception doubts"><input type="number" name="w.misconceptionCount" defaultValue={s.weak.misconceptionCount} className={inputCls} /></Field>
          <Field label="…within days"><input type="number" name="w.misconceptionDays" defaultValue={s.weak.misconceptionDays} className={inputCls} /></Field>
          <Field label="Review pass mark (%)"><input type="number" name="w.reviewPassThreshold" defaultValue={Math.round(s.weak.reviewPassThreshold * 100)} className={inputCls} /></Field>
          <Field label="Mini-gauntlet size"><input type="number" name="w.miniGauntletSize" defaultValue={s.weak.miniGauntletSize} className={inputCls} /></Field>
          <Field label="Mini-gauntlet pass mark (%)"><input type="number" name="w.miniGauntletPass" defaultValue={Math.round(s.weak.miniGauntletPass * 100)} className={inputCls} /></Field>
        </div>
      </details>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
        {state.ok && <span className="text-sm text-ok">Saved</span>}
        {state.error && <span className="text-sm text-bad">{state.error}</span>}
      </div>
    </form>
  );
}

export function ExamConfigEditor({ json }: { json: string }) {
  const [state, action, pending] = useActionState(saveExamConfigAction, {});
  return (
    <form action={action} className="space-y-2">
      <Textarea name="json" defaultValue={json} rows={16} className="font-mono text-xs" spellCheck={false} />
      <div className="flex items-center gap-2">
        <Button type="submit" disabled={pending}>Save exam config</Button>
        <Button type="submit" name="reset" value="1" variant="outline" disabled={pending}>Reset to file defaults</Button>
        {state.ok && <span className="text-sm text-ok">Saved</span>}
        {state.error && <span className="text-sm text-bad">{state.error}</span>}
      </div>
    </form>
  );
}

/** What each theme's preview tile looks like (a miniature of the page, independent of the active theme). */
const PREVIEW: Record<Theme, { page: string; sheet: string; ink: string; accent: string; font: string; pattern?: string; size?: string }> = {
  dark: { page: "#1a1a1a", sheet: "#282828", ink: "#eff1f6", accent: "#ffa116", font: "var(--font-geist-sans)" },
  light: { page: "#f7f8fa", sheet: "#ffffff", ink: "#262626", accent: "#ffa116", font: "var(--font-geist-sans)" },
  notebook: {
    page: "#fbf7ea", sheet: "#fffdf6", ink: "#1f2a44", accent: "#1f4fbf", font: "var(--font-kalam)",
    pattern: "linear-gradient(90deg, transparent 13px, rgba(214,69,65,.55) 13px 14px, transparent 14px), repeating-linear-gradient(to bottom, transparent 0 11px, rgba(72,112,196,.25) 11px 12px)",
  },
  graph: {
    page: "#f3f7f1", sheet: "#ffffff", ink: "#2b3236", accent: "#0f6b5c", font: "var(--font-architects)",
    pattern: "linear-gradient(rgba(15,107,92,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(15,107,92,.14) 1px, transparent 1px)", size: "8px 8px",
  },
  typewriter: { page: "#efe5cf", sheet: "#f9f3e3", ink: "#2a2623", accent: "#a32a22", font: "var(--font-special-elite)", pattern: "radial-gradient(ellipse at center, transparent 50%, rgba(110,80,30,.18) 100%)" },
  blueprint: {
    page: "#123a6b", sheet: "#174679", ink: "#e9f1ff", accent: "#ffd166", font: "var(--font-architects)",
    pattern: "linear-gradient(rgba(255,255,255,.16) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.16) 1px, transparent 1px)", size: "8px 8px",
  },
  chalkboard: { page: "#22382f", sheet: "#2a4237", ink: "#f2f0e6", accent: "#f6d55c", font: "var(--font-caveat)", pattern: "radial-gradient(ellipse at 30% 20%, rgba(255,255,255,.08), transparent 60%)" },
  kraft: { page: "#c9a77c", sheet: "#fff3a8", ink: "#3b2a18", accent: "#d2542b", font: "var(--font-patrick-hand)", pattern: "radial-gradient(rgba(80,50,20,.12) 1px, transparent 1px)", size: "5px 5px" },
  aurora: {
    page: "#070b1f", sheet: "rgba(255,255,255,.1)", ink: "#eef2ff", accent: "#5eead4", font: "var(--font-space-grotesk)",
    pattern: "radial-gradient(ellipse at 20% 30%, rgba(45,212,191,.55), transparent 55%), radial-gradient(ellipse at 80% 20%, rgba(168,85,247,.5), transparent 50%), radial-gradient(ellipse at 60% 90%, rgba(59,130,246,.45), transparent 55%)",
  },
  terminal: { page: "#040904", sheet: "#071207", ink: "#4dff88", accent: "#4dff88", font: "var(--font-vt323)", pattern: "repeating-linear-gradient(to bottom, rgba(77,255,136,.06) 0 1px, transparent 1px 3px)" },
  comic: { page: "#ffd93b", sheet: "#ffffff", ink: "#111111", accent: "#ff2e4d", font: "var(--font-bangers)", pattern: "radial-gradient(rgba(255,46,77,.35) 1.4px, transparent 1.6px)", size: "7px 7px" },
  parchment: { page: "#e7d3a6", sheet: "#f3e6c4", ink: "#3d2814", accent: "#8b1e1e", font: "var(--font-im-fell)", pattern: "radial-gradient(ellipse at center, transparent 45%, rgba(92,52,18,.45) 100%)" },
};

export function ThemeSetting() {
  const theme = useTheme();
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => {
        const p = PREVIEW[t];
        const on = theme === t;
        return (
          <button
            key={t}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => saveTheme(t)}
            className={`group flex flex-col overflow-hidden rounded-lg border text-left transition-shadow focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none ${on ? "border-primary ring-2 ring-primary" : "hover:border-foreground/30"}`}
          >
            <span aria-hidden className="relative block h-20 p-2.5" style={{ backgroundColor: p.page, backgroundImage: p.pattern, backgroundSize: p.size }}>
              <span className="block rounded-sm px-2 py-1.5 shadow-sm" style={{ background: p.sheet, color: p.ink }}>
                <span className="block text-[13px] leading-tight" style={{ fontFamily: p.font }}>Stack basics</span>
                <span className="mt-1 block h-1 w-3/4 rounded-full opacity-30" style={{ background: p.ink }} />
                <span className="mt-1.5 inline-block rounded-sm px-1.5 text-[9px] leading-4 text-white" style={{ background: p.accent }}>Start</span>
              </span>
            </span>
            <span className="block border-t px-2.5 py-2">
              <span className="block text-sm font-medium">{THEME_INFO[t].label}</span>
              <span className="block text-xs text-muted-foreground">{THEME_INFO[t].description}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function BackupPanel() {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href="/api/me/export" download className="inline-flex h-8 items-center rounded-lg border px-2.5 text-sm hover:bg-muted">Export my data</a>
      <label className="inline-flex">
        <span className="sr-only">Import a DryRun export</span>
        <input
          type="file"
          accept="application/json"
          className="text-sm file:mr-2 file:rounded-md file:border file:bg-muted file:px-2 file:py-1"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setMsg("Importing…");
            const res = await fetch("/api/me/import", { method: "POST", headers: { "content-type": "application/json" }, body: await f.text() });
            const j = await res.json();
            setMsg(j.ok ? `Imported: ${Object.entries(j.counts).map(([k, v]) => `${k} ${v}`).join(", ")}` : `Import failed: ${j.error}`);
          }}
        />
      </label>
      {msg && <p className="w-full text-sm text-muted-foreground" role="status">{msg}</p>}
    </div>
  );
}
