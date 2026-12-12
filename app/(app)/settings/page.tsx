import { requireUser } from "@/lib/identity";
import { SwitchUserButton, BackupPanel } from "./client";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">User</h2>
        <p className="text-sm text-muted-foreground">Signed in as <span className="font-mono text-foreground">{user.username}</span>. Type the same username on any device to continue there.</p>
        <SwitchUserButton />
      </section>
      <section className="space-y-2 rounded-xl border p-4">
        <h2 className="font-semibold">Backup</h2>
        <BackupPanel />
      </section>
    </div>
  );
}
