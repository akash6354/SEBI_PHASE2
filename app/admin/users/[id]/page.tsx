import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/identity";
import { getUserDetail } from "@/lib/admin/users";
import { DeleteUser } from "../delete-user";

export const dynamic = "force-dynamic";
export const metadata = { title: "User · Admin" };

const pct = (c: number, n: number) => (n ? `${Math.round((c / n) * 100)}%` : "—");
const when = (d: Date | null) => (d ? d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2 rounded-xl border bg-card p-4">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const d = await getUserDetail(Number((await params).id));
  if (!d) notFound();
  const u = d.summary;
  const stats: [string, string | number][] = [
    ["Questions answered", u.attempts.toLocaleString("en-IN")], ["Accuracy", pct(u.correct, u.attempts)], ["Topics started", u.topicsStarted],
    ["Topics complete", u.topicsComplete], ["Weak topics", u.topicsWeak], ["Open doubts", u.openDoubts], ["Review cards", u.cards],
    ["Writing submissions", u.writing], ["Mocks submitted", u.mocks], ["Coding submissions", u.coding],
  ];
  const maxDay = Math.max(1, ...d.byDay.map((x) => x.n));
  return (
    <div className="space-y-4">
      <Link href="/admin" className="text-sm text-muted-foreground hover:underline">← All users</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">{u.username}</h1>
          <p className="text-sm text-muted-foreground">Joined {when(u.createdAt)} · last active {when(u.lastActive)}</p>
        </div>
        <DeleteUser id={u.id} username={u.username} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-xl border bg-card p-3">
            <div className="text-xs text-muted-foreground">{k}</div>
            <div className="text-lg font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Last 30 days">
          {d.byDay.length === 0 ? <p className="text-sm text-muted-foreground">No answers in the last 30 days.</p> : (
            <ul className="space-y-1 text-xs">
              {d.byDay.map((x) => (
                <li key={x.day} className="flex items-center gap-2">
                  <span className="w-20 tabular-nums text-muted-foreground">{x.day}</span>
                  <span className="h-2 rounded-full bg-primary" style={{ width: `${(x.n / maxDay) * 60}%` }} />
                  <span className="tabular-nums">{x.n} · {pct(x.correct, x.n)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Answers by mode">
          {d.byMode.length === 0 ? <p className="text-sm text-muted-foreground">No answers yet.</p> : (
            <table className="w-full text-sm">
              <tbody>
                {d.byMode.map((m) => (
                  <tr key={m.mode} className="border-b last:border-0"><td className="py-1">{m.mode}</td><td className="py-1 text-right tabular-nums">{m.n}</td><td className="py-1 text-right tabular-nums text-muted-foreground">{pct(m.correct, m.n)}</td></tr>
                ))}
              </tbody>
            </table>
          )}
        </Section>
      </div>

      <Section title={`Topics (${d.topics.length})`}>
        {d.topics.length === 0 ? <p className="text-sm text-muted-foreground">No topics started.</p> : (
          <div className="max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1 font-medium">Topic</th><th className="py-1 font-medium">State</th><th className="py-1 text-right font-medium">Accuracy</th><th className="py-1 text-right font-medium">Updated</th></tr></thead>
              <tbody>
                {d.topics.map((t) => (
                  <tr key={t.nodeId} className="border-t">
                    <td className="py-1">{t.title}</td>
                    <td className={`py-1 ${t.state === "weak" ? "text-bad" : t.state === "complete" ? "text-ok" : ""}`}>{t.state.replace("_", " ")}</td>
                    <td className="py-1 text-right tabular-nums">{t.accuracy == null ? "—" : `${Math.round(t.accuracy * 100)}%`}</td>
                    <td className="py-1 text-right text-xs text-muted-foreground">{t.updatedAt.toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Recent answers">
          {d.recentAttempts.length === 0 ? <p className="text-sm text-muted-foreground">None yet.</p> : (
            <ul className="space-y-1 text-xs">
              {d.recentAttempts.map((a, i) => (
                <li key={i} className="flex gap-2">
                  <span className={a.skipped ? "text-muted-foreground" : a.isCorrect ? "text-ok" : "text-bad"}>{a.skipped ? "skipped" : a.isCorrect ? "right" : "wrong"}</span>
                  <span className="font-mono">{a.questionId}</span>
                  <span className="text-muted-foreground">{a.mode} · {Math.round(a.timeMs / 1000)}s · {when(a.createdAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
        <Section title="Mocks">
          {d.mocks.length === 0 ? <p className="text-sm text-muted-foreground">No mocks yet.</p> : (
            <ul className="space-y-1 text-xs">
              {d.mocks.map((m) => {
                const s = m.score as { total?: number; max?: number; percent?: number } | null;
                return (
                  <li key={m.id} className="flex flex-wrap gap-2">
                    <span className="font-medium">{m.kind}</span>
                    <span className="text-muted-foreground">{when(m.startedAt)}</span>
                    <span>{m.submittedAt ? (s && typeof s.total === "number" ? `${s.total}${typeof s.max === "number" ? ` / ${s.max}` : ""}` : "submitted") : "not submitted"}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
        <Section title="Writing">
          {d.writing.length === 0 ? <p className="text-sm text-muted-foreground">No writing yet.</p> : (
            <ul className="space-y-1 text-xs">
              {d.writing.map((w, i) => <li key={i}><span className="font-mono">{w.taskId}</span> <span className="text-muted-foreground">{when(w.createdAt)}</span>{w.total != null && <> · {w.total}</>}</li>)}
            </ul>
          )}
        </Section>
        <Section title="Coding">
          {d.coding.length === 0 ? <p className="text-sm text-muted-foreground">No coding submissions yet.</p> : (
            <ul className="space-y-1 text-xs">
              {d.coding.map((c, i) => <li key={i}><span className="font-mono">{c.problemId}</span> · {c.language} · <span className={c.verdict === "accepted" ? "text-ok" : "text-bad"}>{c.verdict}</span> <span className="text-muted-foreground">{when(c.createdAt)}</span></li>)}
            </ul>
          )}
        </Section>
      </div>

      <Section title="Settings">
        <pre className="max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(d.settings, null, 2)}</pre>
      </Section>
    </div>
  );
}
