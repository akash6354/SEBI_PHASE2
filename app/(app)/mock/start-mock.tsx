"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function StartMockButton({ kind, children, variant = "default" }: { kind: "paper2" | "weekly"; children: React.ReactNode; variant?: "default" | "outline" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button variant={variant} disabled={busy} onClick={async () => {
      setBusy(true);
      const r = await fetch("/api/mocks", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind }) });
      const { id } = await r.json();
      router.push(`/mock/${id}`);
    }}>{busy ? "Preparing…" : children}</Button>
  );
}
