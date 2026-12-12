import { cn } from "@/lib/utils";
import { STATE_LABEL } from "@/lib/engine/state";
import type { TopicState } from "@/lib/engine/types";

export const STATE_CLASS: Record<TopicState, string> = {
  not_started: "bg-muted text-muted-foreground",
  learning: "bg-info/15 text-info",
  complete: "bg-ok/15 text-ok",
  weak: "bg-bad/15 text-bad",
};

export const STATE_DOT: Record<TopicState, string> = {
  not_started: "bg-muted-foreground/40",
  learning: "bg-info",
  complete: "bg-ok",
  weak: "bg-bad",
};

export function StateBadge({ state, reviewDue, suspect, className }: { state: TopicState; reviewDue?: boolean; suspect?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATE_CLASS[state])}>{STATE_LABEL[state]}</span>
      {reviewDue && <span className="rounded-full bg-warn/15 px-2 py-0.5 text-xs font-medium text-warn">Review due</span>}
      {suspect && <span className="rounded-full bg-warn/15 px-2 py-0.5 text-xs font-medium text-warn">Suspect</span>}
    </span>
  );
}
