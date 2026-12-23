"use client";
import { useActionState, useEffect, useRef } from "react";
import { startAction, type StartState } from "./actions";
import { ADMIN_USERNAME } from "@/lib/identity-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function StartForm({ admin = false }: { admin?: boolean }) {
  const [state, action, pending] = useActionState<StartState, FormData>(startAction, admin ? { username: ADMIN_USERNAME, needPassword: true } : {});
  const ref = useRef<HTMLInputElement>(null);

  const formRef = useRef<HTMLFormElement>(null);

  // If the cookie was lost but localStorage still knows the user, restore the session
  // silently: the session must never end on its own (SPEC §2). "Switch user" clears both.
  useEffect(() => {
    if (admin) return; // admin sign-in: never auto-submit a saved learner username
    try {
      const saved = localStorage.getItem("dryrun_username");
      if (saved && ref.current && !ref.current.value) {
        ref.current.value = saved;
        formRef.current?.requestSubmit();
      }
    } catch {}
  }, [admin]);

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
        // The form resets after each submit; keep the typed username when the server asks for a password.
        key={state.username ?? ""}
        defaultValue={state.username}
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
        autoFocus={!state.needPassword}
        className="h-11 text-base"
        aria-invalid={!!state.error && !state.needPassword}
      />
      {state.needPassword && (
        <>
          <label htmlFor="password" className="sr-only">Admin password</label>
          <Input id="password" name="password" type="password" placeholder="admin password" autoComplete="current-password" required autoFocus className="h-11 text-base" aria-invalid={!!state.error} />
        </>
      )}
      <Button type="submit" disabled={pending} className="h-11 text-base">
        {pending ? "Starting…" : state.needPassword ? "Open admin" : "Start"}
      </Button>
      {state.error && <p role="alert" className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
