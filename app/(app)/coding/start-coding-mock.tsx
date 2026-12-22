"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { enterFullscreen } from "@/components/exam/exam-chrome";

export function StartCodingMock() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        enterFullscreen();
        const r = await fetch("/api/coding", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "mock" }) });
        router.replace(`/exam/coding/${(await r.json()).id}`);
      }}
    >
      {busy ? "Preparing…" : "Start a coding test"}
    </Button>
  );
}
