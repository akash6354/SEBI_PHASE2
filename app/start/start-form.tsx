"use client";
import { useActionState, useEffect, useRef } from "react";
import { startAction, type StartState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function StartForm() {
  const [state, action, pending] = useActionState<StartState, FormData>(startAction, {});
  const ref = useRef<HTMLInputElement>(null);

  const formRef = useRef<HTMLFormElement>(null);

  // If the cookie was lost but localStorage still knows the user, restore the session
  // silently: the session must never end on its own (SPEC §2). "Switch user" clears both.
  useEffect(() => {
    try {
      const saved = localStorage.getItem("dryrun_username");
      if (saved && ref.current && !ref.current.value) {
        ref.current.value = saved;
        formRef.current?.requestSubmit();
      }
    } catch {}
  }, []);

  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={() => {
        try { localStorage.setItem("dryrun_username", (ref.current?.value ?? "").trim().toLowerCase()); } catch {}
      }}
      className="flex w-full max-w-xs flex-col gap-3"
    >
      <label htmlFor="username" className="sr-only">Username</label>
      <Input
        ref={ref}
        id="username"
        name="username"
        placeholder="username"
        autoComplete="username"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        minLength={3}
        maxLength={32}
        autoFocus
        className="h-11 text-base"
        aria-invalid={!!state.error}
      />
      <Button type="submit" disabled={pending} className="h-11 text-base">
        {pending ? "Starting…" : "Start"}
      </Button>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
