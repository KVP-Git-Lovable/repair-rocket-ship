import { useQuery } from "@tanstack/react-query";
import { useAppSetting } from "@/hooks/useAppSetting";
import { supabase } from "@/integrations/supabase/client";

/** The company's field service choices, set by an admin in Settings. The database enforces them. */
export function useFieldRules() {
  const [closure, saveClosure] = useAppSetting("closure_rules", { allow_unsigned: true });
  const [visit, saveVisit] = useAppSetting("visit_rules", { require_remote_fix: false });
  return {
    allowUnsigned: closure.allow_unsigned,
    requireRemoteFix: visit.require_remote_fix,
    setAllowUnsigned: (allow: boolean) => saveClosure({ allow_unsigned: allow }),
    setRequireRemoteFix: (required: boolean) => saveVisit({ require_remote_fix: required }),
  };
}

/** True when a visit for this ticket cannot be booked until a remote fix has been tried. */
export function useRemoteFixPending(ticketId: string | null | undefined) {
  const { data } = useQuery({
    queryKey: ["dispatch", "remote-fix-pending", ticketId],
    enabled: !!ticketId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("remote_fix_pending", { _ticket_id: ticketId! });
      if (error) throw error;
      return data;
    },
  });
  return !!ticketId && data === true;
}
