"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function StartCodingMock() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        const r = await fetch("/api/coding", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "mock" }) });
        router.push(`/coding/mock/${(await r.json()).id}`);
      }}
    >
      {busy ? "Preparing…" : "Start coding mock"}
    </Button>
  );
}
