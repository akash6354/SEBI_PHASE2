"use client";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { switchUserAction } from "./actions";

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

export function BackupPanel() {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" render={<a href="/api/me/export" download />}>Export my data</Button>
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
