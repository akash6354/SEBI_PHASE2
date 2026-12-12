"use client";
import { useActionState, useEffect, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { switchUserAction, saveSettingsAction, saveExamConfigAction } from "./actions";
import type { UserSettings } from "@/lib/settings";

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

export function ThemeSetting() {
  const [dark, setDark] = useState(true);
  useEffect(() => setDark(document.documentElement.classList.contains("dark")), []);
  const set = (d: boolean) => {
    document.documentElement.classList.toggle("dark", d);
    try { localStorage.setItem("dryrun_theme", d ? "dark" : "light"); } catch {}
    setDark(d);
  };
  return (
    <div className="flex gap-2">
      <Button variant={dark ? "default" : "outline"} onClick={() => set(true)}>Dark</Button>
      <Button variant={!dark ? "default" : "outline"} onClick={() => set(false)}>Light</Button>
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
