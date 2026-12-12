"use client";
import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import type { CustomFilters } from "@/lib/learner/session";

export function StartSessionButton({
  mode, nodeId, filters, ids, target, children, variant = "default", size = "default", className, back,
}: {
  mode: string;
  nodeId?: string;
  filters?: CustomFilters;
  ids?: string[];
  target?: number;
  children: ReactNode;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive";
  size?: "default" | "sm" | "lg";
  className?: string;
  back?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant={variant}
      size={size}
      className={className}
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          const r = await fetch("/api/sessions", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mode, nodeId, filters, ids, target }) });
          const { id } = await r.json();
          router.push(`/practice/${id}${back ? `?back=${encodeURIComponent(back)}` : ""}`);
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Starting…" : children}
    </Button>
  );
}
