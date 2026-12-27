import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { mergeParts } from "@/lib/dispatch";
import { recommendedParts } from "@/lib/remoteFix";

/** Engineers, skills, territories, work types and bag stock: what dispatching decides from. */
export function useDispatchSetup(enabled = true) {
  return useQuery({
    queryKey: ["dispatch", "setup"],
    enabled,
    queryFn: async () => {
      const [engineers, skills, territories, members, workTypes, bag, triage] = await Promise.all([
        supabase.from("dispatchers").select("id, name, role, skills, competency_score, competency_level").order("name"),
        supabase.from("engineer_skills").select("dispatcher_id, skill_name"),
        supabase.from("service_territories").select("*").order("name"),
        supabase.from("territory_members").select("*"),
        supabase.from("work_types").select("*, work_type_parts(quantity, spare_part_id, spare_parts(name, sku))").order("name"),
        supabase.from("bag_inventory").select("dispatcher_id, part_name, sku, quantity"),
        supabase.from("escalations").select("ticket_id, recommended_parts, tickets!inner(status)").eq("triage_outcome", "Needs site visit").neq("tickets.status", "Resolved").order("updated_at", { ascending: false }),
      ]);
      const failed = [engineers, skills, territories, members, workTypes, bag, triage].find((r) => r.error);
      if (failed?.error) throw failed.error;
      return {
        engineers: engineers.data!,
        skills: skills.data!,
        territories: territories.data!,
        members: members.data!,
        workTypes: workTypes.data!,
        bag: bag.data!,
        triage: triage.data!,
      };
    },
  });
}

export type DispatchSetup = NonNullable<ReturnType<typeof useDispatchSetup>["data"]>;
export type WorkType = DispatchSetup["workTypes"][number];

export const partNeeds = (workType?: WorkType | null) =>
  (workType?.work_type_parts ?? []).map((p) => ({
    name: p.spare_parts?.name ?? "",
    sku: p.spare_parts?.sku ?? null,
    quantity: p.quantity,
  }));

/** What a ticket's visit should carry, including the latest remote fix's recommendation. */
export const jobParts = (setup: DispatchSetup | undefined, workType: WorkType | null | undefined, ticketId: string | null | undefined) =>
  mergeParts(partNeeds(workType), recommendedParts(setup?.triage.find((t) => t.ticket_id === ticketId)?.recommended_parts));

/** Visits and availability for one day. */
export function useDispatchDay(date: string, enabled = true) {
  return useQuery({
    queryKey: ["dispatch", "day", date],
    enabled: enabled && !!date,
    queryFn: async () => {
      const [visits, absences] = await Promise.all([
        supabase.from("appointments").select("*, appointment_crew(engineer_id)").eq("appointment_date", date).order("appointment_time"),
        supabase.from("engineer_availability").select("dispatcher_id, date, status").eq("date", date),
      ]);
      if (visits.error) throw visits.error;
      if (absences.error) throw absences.error;
      return { visits: visits.data, absences: absences.data };
    },
  });
}

export type BoardVisit = NonNullable<ReturnType<typeof useDispatchDay>["data"]>["visits"][number];

export type Booking = {
  ticketId: string | null;
  appointmentId: string | null;
  engineerIds: string[]; // lead first
  date: string;
  time: string;
  duration: string;
};

/** Books or moves a visit; the database updates the visit, crew and ticket together. */
export function useBookVisit(onDone?: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (booking: Booking) => {
      const { error } = await supabase.rpc("dispatch_job", {
        // Either id may be empty: a new visit has no appointment, a standalone visit no ticket
        _ticket_id: booking.ticketId as string,
        _appointment_id: booking.appointmentId as string,
        _engineer_ids: booking.engineerIds,
        _date: booking.date,
        _time: booking.time,
        _duration: booking.duration,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      for (const key of ["dispatch", "appointments", "tickets", "ticket", "ticket-appointments", "ticket-appointments-count"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      toast.success("Visit booked");
      onDone?.();
    },
    onError: (e) => toast.error(e.message),
  });
}
