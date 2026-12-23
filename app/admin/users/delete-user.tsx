"use client";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteUserAction, type DeleteState } from "./actions";

/** Delete with a typed confirmation: the button stays disabled until the username is typed exactly. */
export function DeleteUser({ id, username, compact = false }: { id: number; username: string; compact?: boolean }) {
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteUserAction, {});
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  if (!open) {
    return (
      <Button type="button" variant="destructive" size={compact ? "xs" : "sm"} onClick={() => setOpen(true)}>
        Delete{compact ? "" : " user and all data"}
      </Button>
    );
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <label className="sr-only" htmlFor={`confirm-${id}`}>Type {username} to confirm</label>
      <Input
        id={`confirm-${id}`}
        name="confirm"
        autoFocus
        autoComplete="off"
        placeholder={`type ${username}`}
        value={typed}
        onChange={(e) => setTyped(e.target.value)}
        className="h-7 w-40 text-xs"
      />
      <Button type="submit" variant="destructive" size="xs" disabled={pending || typed.trim().toLowerCase() !== username}>
        {pending ? "Deleting…" : "Delete for good"}
      </Button>
      <Button type="button" variant="ghost" size="xs" onClick={() => { setOpen(false); setTyped(""); }}>Cancel</Button>
      {state.error && <span role="alert" className="text-xs text-destructive">{state.error}</span>}
    </form>
  );
}
