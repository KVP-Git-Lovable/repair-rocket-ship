import { useEffect, useState } from "react";
import { Pause } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolutionState, type SlaKind, type SlaTicket, type SlaState } from "@/lib/sla";

/** The current time, refreshed so countdowns stay live. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

const styles: Record<SlaKind, string> = {
  breached: "status-critical",
  missed: "status-critical",
  "due-soon": "status-progress",
  "on-track": "status-open",
  met: "status-resolved",
  none: "text-muted-foreground",
};

export function SlaPill({ state, prefix, className }: { state: SlaState; prefix?: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium", state.kind !== "none" && "status-badge", styles[state.kind], className)}
      title={state.paused ? "Paused: outside the contract's working hours" : undefined}
    >
      {state.paused && <Pause size={10} aria-label="Paused" />}
      {prefix}{state.label}
    </span>
  );
}

export default function SlaBadge({ ticket, className }: { ticket: SlaTicket; className?: string }) {
  const now = useNow();
  return <SlaPill state={resolutionState(ticket, now)} className={className} />;
}
