import Link from "next/link";
import { requireAdmin } from "@/lib/identity";
import { listUserSummaries } from "@/lib/admin/users";
import { DeleteUser } from "./users/delete-user";

export const dynamic = "force-dynamic";
export const metadata = { title: "Users · Admin" };

const pct = (c: number, n: number) => (n ? `${Math.round((c / n) * 100)}%` : "—");
const ago = (s: number | null) => {
  if (s == null) return "never";
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} d ago`;
};

export default async function UsersPage({ searchParams }: PageProps<"/admin">) {
  await requireAdmin();
  const users = await listUserSummaries();
  const deleted = (await searchParams).deleted;
  const active7 = users.filter((u) => u.idleSeconds != null && u.idleSeconds < 7 * 86400).length;
  const totalAttempts = users.reduce((s, u) => s + u.attempts, 0);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Users <span className="text-base font-normal text-muted-foreground">({users.length})</span></h1>
      {typeof deleted === "string" && <p role="status" className="rounded-lg border border-ok/40 bg-ok/10 px-3 py-2 text-sm">Deleted <b>{deleted}</b> and all of their data.</p>}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Users", users.length], ["Active in the last 7 days", active7], ["Questions answered", totalAttempts.toLocaleString("en-IN")], ["Mocks submitted", users.reduce((s, u) => s + u.mocks, 0)]].map(([k, v]) => (
          <div key={String(k)} className="rounded-xl border bg-card p-3">
            <div className="text-xs text-muted-foreground">{k}</div>
            <div className="text-xl font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>
      <p className="text-sm text-muted-foreground">
        Deleting a user removes their attempts, topic progress, cards, doubts, sessions, writing, mocks, plans and coding submissions. If that
        username is typed again later, it starts as a new, empty account.
      </p>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left text-xs text-muted-foreground">
            <tr>
              {["User", "Joined", "Last active", "Answered", "Accuracy", "Topics (done / weak)", "Doubts", "Writing", "Mocks", "Coding", ""].map((h) => (
                <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t align-middle">
                <td className="px-3 py-2"><Link href={`/admin/users/${u.id}`} className="font-medium underline-offset-2 hover:underline">{u.username}</Link></td>
                <td className="px-3 py-2 whitespace-nowrap text-muted-foreground">{u.createdAt.toLocaleDateString("en-IN")}</td>
                <td className="px-3 py-2 whitespace-nowrap">{ago(u.idleSeconds)}</td>
                <td className="px-3 py-2 tabular-nums">{u.attempts.toLocaleString("en-IN")}</td>
                <td className="px-3 py-2 tabular-nums">{pct(u.correct, u.attempts)}</td>
                <td className="px-3 py-2 tabular-nums">{u.topicsStarted} <span className="text-muted-foreground">({u.topicsComplete} / {u.topicsWeak})</span></td>
                <td className="px-3 py-2 tabular-nums">{u.openDoubts}</td>
                <td className="px-3 py-2 tabular-nums">{u.writing}</td>
                <td className="px-3 py-2 tabular-nums">{u.mocks}</td>
                <td className="px-3 py-2 tabular-nums">{u.coding}</td>
                <td className="px-3 py-2"><DeleteUser id={u.id} username={u.username} compact /></td>
              </tr>
            ))}
            {users.length === 0 && <tr><td colSpan={11} className="px-3 py-6 text-center text-muted-foreground">No users yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
