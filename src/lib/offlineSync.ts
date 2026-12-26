import { supabase } from "@/integrations/supabase/client";
import {
  listPending,
  removePending,
  updatePending,
  notifySyncUpdate,
} from "@/lib/offlineDB";

let syncing = false;

export type SyncResult = {
  attempted: number;
  succeeded: number;
  duplicates: number;
  failed: number;
};

function isNetworkError(error: unknown): boolean {
  if (!error) return false;
  const msg =
    (error as { message?: string }).message ?? String(error);
  return /failed to fetch|network|load failed|timeout|offline/i.test(msg);
}

export async function syncPendingReadings(): Promise<SyncResult> {
  const result: SyncResult = {
    attempted: 0,
    succeeded: 0,
    duplicates: 0,
    failed: 0,
  };

  if (syncing) return result;
  if (typeof navigator !== "undefined" && !navigator.onLine) return result;

  syncing = true;
  try {
    const pending = await listPending();
    for (const entry of pending) {
      result.attempted++;

      // Mark as syncing
      await updatePending({ ...entry, status: "syncing" });

      try {
        const { error } = await supabase
          .from("utility_readings")
          .insert(entry.payload);

        if (error) {
          // Duplicate -> safe to drop (already on server)
          const isDuplicate =
            error.code === "23505" ||
            /duplicate|unique/i.test(error.message ?? "");
          if (isDuplicate) {
            await removePending(entry.localId);
            result.duplicates++;
            continue;
          }

          // Network error -> stop draining; will retry next time
          if (isNetworkError(error)) {
            await updatePending({
              ...entry,
              status: "pending",
              lastError: error.message,
              retries: entry.retries + 1,
            });
            result.failed++;
            break;
          }

          // Other error -> mark failed but keep in queue for visibility
          await updatePending({
            ...entry,
            status: "failed",
            lastError: error.message ?? "Unknown error",
            retries: entry.retries + 1,
          });
          result.failed++;
        } else {
          await removePending(entry.localId);
          result.succeeded++;
        }
      } catch (err) {
        if (isNetworkError(err)) {
          await updatePending({
            ...entry,
            status: "pending",
            lastError: (err as Error).message,
            retries: entry.retries + 1,
          });
          result.failed++;
          break;
        }
        await updatePending({
          ...entry,
          status: "failed",
          lastError: (err as Error).message ?? "Unknown error",
          retries: entry.retries + 1,
        });
        result.failed++;
      }
    }
  } finally {
    syncing = false;
    notifySyncUpdate();
  }

  return result;
}
