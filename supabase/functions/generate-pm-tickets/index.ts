import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    // Find PM schedules that are 14 days away and don't have a ticket yet
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 14);
    const targetDateStr = targetDate.toISOString().split("T")[0];

    const { data: pmSchedules, error: pmError } = await supabase
      .from("pm_schedules")
      .select("*")
      .eq("scheduled_date", targetDateStr)
      .eq("status", "Scheduled")
      .is("ticket_id", null);

    if (pmError) throw pmError;

    if (!pmSchedules || pmSchedules.length === 0) {
      return new Response(JSON.stringify({ message: "No PM schedules to create tickets for", created: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get current ticket count for numbering
    const { count } = await supabase.from("tickets").select("*", { count: "exact", head: true });
    let ticketIndex = (count || 0) + 1001;
    const createdTickets: string[] = [];

    for (const pm of pmSchedules) {
      const ticketNumber = `TKT-${String(ticketIndex).padStart(4, "0")}`;
      ticketIndex++;

      const { data: ticket, error: ticketError } = await supabase
        .from("tickets")
        .insert({
          ticket_number: ticketNumber,
          customer_name: pm.customer_name,
          issue: `Preventive Maintenance - ${pm.asset_name}`,
          description: `Scheduled ${pm.pm_type} preventive maintenance for ${pm.asset_name} at ${pm.site_address || "N/A"}. ${pm.notes || ""}`.trim(),
          priority: "Medium",
          status: "Open",
          ticket_type: "Preventive Maintenance",
          source: "System",
          sla: "24h",
          asset_name: pm.asset_name,
          location_address: pm.site_address,
          customer_id: pm.customer_id,
          dispatcher_name: pm.dispatcher_name || "Unassigned",
          dispatcher_id: pm.dispatcher_id,
          scheduled_date: pm.scheduled_date,
        })
        .select("id")
        .single();

      if (ticketError) {
        console.error(`Failed to create ticket for PM ${pm.id}:`, ticketError);
        continue;
      }

      // Link the ticket back to the PM schedule
      await supabase
        .from("pm_schedules")
        .update({ ticket_id: ticket.id })
        .eq("id", pm.id);

      createdTickets.push(ticketNumber);
    }

    return new Response(
      JSON.stringify({ message: `Created ${createdTickets.length} PM tickets`, tickets: createdTickets }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
