import type { PartNeed } from "@/lib/dispatch";

export const isWebLink = (value?: string | null) => /^https?:\/\/\S+$/i.test((value ?? "").trim());

/** A video call still waiting for its outcome. */
export const openRemoteCall = (call: { triage_outcome: string | null; video_call_completed: boolean | null; status: string }) =>
  !call.triage_outcome && !call.video_call_completed && call.status !== "Resolved" && call.status !== "Closed";

/** The parts saved with a remote fix outcome. */
export function recommendedParts(value: unknown): PartNeed[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((p) => p && typeof p.name === "string")
    .map((p) => ({ name: p.name, sku: p.sku ?? null, quantity: Number(p.quantity) || 1 }));
}
