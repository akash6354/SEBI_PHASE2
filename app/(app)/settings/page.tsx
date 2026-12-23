import { requireUser } from "@/lib/identity";
import { settingsOf } from "@/lib/learner/data";
import { readExamConfig } from "@/lib/exam-config";
import { SwitchUserButton, BackupPanel, SettingsForm, ExamConfigEditor, ThemeSetting } from "./client";
import Link from "next/link";
import { aiAvailable, aiLabel } from "@/lib/ai";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const settings = settingsOf(user);
  const cfg = await readExamConfig();
  const hasKey = aiAvailable();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>

      <Section title="User">
        <p className="text-sm text-muted-foreground">Signed in as <span className="font-mono text-foreground">{user.username}</span>. Type the same username on any device to continue there — the session never expires.</p>
        <SwitchUserButton />
      </Section>

      <Section title="Study">
        <SettingsForm settings={settings} />
      </Section>

      <Section title="Appearance">
        <ThemeSetting />
      </Section>

      <Section title="AI features">
        <p className="text-sm">
          AI key: {hasKey ? <span className="text-ok">configured</span> : <span className="text-warn">not set</span>} · <span className="font-mono">{aiLabel()}</span>
        </p>
        <p className="text-sm text-muted-foreground">{hasKey ? "AI grading of writing, explain-back grading and the AI tutor are on." : "Everything works without it: writing uses the rubric checklist, model answer and deterministic checks; explain-back uses self-check against key points; the tutor is disabled. Set GROQ_API_KEY (free at console.groq.com) or ANTHROPIC_API_KEY in .env.local to enable AI."}</p>
      </Section>

      <Section title="Exam pattern">
        <p className="text-sm text-muted-foreground">Mocks, score projection, the daily plan, analytics and cutoff checks all read this. Verify it against the latest official SEBI notification. A pattern change is a config edit, never a code change.</p>
        <ExamConfigEditor json={JSON.stringify(cfg, null, 2)} />
      </Section>

      <Section title="Backup">
        <p className="text-sm text-muted-foreground">Download everything saved for this username (progress, attempts, doubts, notes, writing, plans, mocks) as JSON, or merge a previous export back in.</p>
        <BackupPanel />
      </Section>

      <p className="text-xs text-muted-foreground">Content admin: <Link href="/admin" className="underline">/admin</Link> (users, review queue, issue reports, content stats; sign in as the admin user).</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-xl border p-4">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}
