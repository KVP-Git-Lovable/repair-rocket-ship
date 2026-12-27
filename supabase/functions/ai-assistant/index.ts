import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { messages } = await req.json();

    // Build context by querying the database
    const today = new Date().toISOString().split("T")[0];

    // Fetch summary data for context
    const [
      { data: todayAppointments },
      { data: openTickets },
      { data: recentTickets },
      { data: customers },
      { data: dispatchers },
      { data: assets },
    ] = await Promise.all([
      supabase.from("appointments").select("id, title, customer_name, appointment_date, appointment_time, status, location, dispatcher_name, ticket_number").eq("appointment_date", today).order("appointment_time"),
      supabase.from("tickets").select("id, ticket_number, issue, customer_name, asset_name, priority, status, sla, response_due_at, resolution_due_at, dispatcher_name, engineer_name, created_at, description").neq("status", "Resolved").order("created_at", { ascending: false }).limit(50),
      supabase.from("tickets").select("id, ticket_number, issue, customer_name, asset_name, priority, status, resolution_notes, created_at, closed_at").order("created_at", { ascending: false }).limit(100),
      supabase.from("customers").select("id, name, contact_person, phone, email, city, address").limit(200),
      supabase.from("dispatchers").select("id, name, role, status, specialization, competency_level, region, phone").limit(100),
      supabase.from("customer_assets").select("id, asset_name, customer_name, category, status, lifecycle_status, serial_number, site_address, model, warranty_expiry, amc_expiry, next_pm_date").limit(200),
    ]);

    const tools = [
      {
        type: "function",
        function: {
          name: "search_tickets",
          description: "Search tickets by customer name, asset name, ticket number, issue keyword, status, or priority. Use when user asks about specific tickets.",
          parameters: {
            type: "object",
            properties: {
              customer_name: { type: "string", description: "Customer name to filter by" },
              asset_name: { type: "string", description: "Asset name to filter by" },
              ticket_number: { type: "string", description: "Ticket number" },
              status: { type: "string", description: "Ticket status: Open, In Progress, Escalated, Resolved" },
              keyword: { type: "string", description: "Keyword to search in issue/description" },
            },
          },
        },
      },
      {
        type: "function",
        function: {
          name: "search_customer",
          description: "Get detailed customer information including assets, tickets, contracts, escalations, and feedback.",
          parameters: {
            type: "object",
            properties: {
              customer_name: { type: "string", description: "Customer name to look up" },
            },
            required: ["customer_name"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "search_asset",
          description: "Get detailed asset information including service history, PM schedule, warranty status.",
          parameters: {
            type: "object",
            properties: {
              asset_name: { type: "string", description: "Asset name to look up" },
            },
            required: ["asset_name"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "update_ticket",
          description: "Update a ticket field like status, priority, dispatcher, engineer, resolution notes. Use when user asks to update a ticket.",
          parameters: {
            type: "object",
            properties: {
              ticket_number: { type: "string", description: "The ticket number to update" },
              updates: {
                type: "object",
                description: "Fields to update. Keys can be: status, priority, resolution_notes, dispatcher_name, engineer_name, description",
                properties: {
                  status: { type: "string" },
                  priority: { type: "string" },
                  resolution_notes: { type: "string" },
                  dispatcher_name: { type: "string" },
                  engineer_name: { type: "string" },
                  description: { type: "string" },
                },
              },
            },
            required: ["ticket_number", "updates"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "create_ticket_note",
          description: "Add a resolution note to a ticket.",
          parameters: {
            type: "object",
            properties: {
              ticket_number: { type: "string", description: "Ticket number" },
              note: { type: "string", description: "Note content" },
            },
            required: ["ticket_number", "note"],
          },
        },
      },
      {
        type: "function",
        function: {
          name: "get_appointments",
          description: "Get appointments for a specific date or date range.",
          parameters: {
            type: "object",
            properties: {
              date: { type: "string", description: "Date in YYYY-MM-DD format. Defaults to today." },
            },
          },
        },
      },
    ];

    const systemPrompt = `You are FieldServ AI, an intelligent field service management assistant. You help dispatchers, coordinators, and engineers manage their daily work.

TODAY'S DATE: ${today}

TODAY'S APPOINTMENTS (${(todayAppointments || []).length}):
${(todayAppointments || []).map((a: any) => `• ${a.appointment_time} - ${a.title} | ${a.customer_name} | ${a.status} | ${a.location || "No location"} ${a.ticket_number ? `| Ticket: ${a.ticket_number}` : ""}`).join("\n") || "None scheduled"}

OPEN TICKETS SUMMARY (${(openTickets || []).length} open):
${(openTickets || []).slice(0, 20).map((t: any) => `• ${t.ticket_number}: ${t.issue} | ${t.customer_name} | ${t.asset_name || "N/A"} | ${t.priority} | ${t.status} | Assigned: ${t.engineer_name || t.dispatcher_name || "Unassigned"}`).join("\n") || "None"}

CAPABILITIES:
- Answer questions about tickets, customers, assets, appointments
- Search and summarize ticket history for any asset or customer
- Update ticket status, priority, assignment, and add notes
- Show today's schedule and upcoming appointments
- Analyze patterns in service history
- Provide troubleshooting guidance based on past resolutions

RESPONSE GUIDELINES:
- Be concise and actionable
- Use markdown formatting for readability
- When showing lists, use tables when appropriate
- When updating records, always confirm what was changed
- If unsure about which record the user means, ask for clarification
- For data updates, show the changes for confirmation before applying when ambiguous

AVAILABLE CUSTOMERS: ${(customers || []).map((c: any) => c.name).join(", ")}
AVAILABLE ENGINEERS: ${(dispatchers || []).filter((d: any) => d.role === "Technician").map((d: any) => d.name).join(", ")}
AVAILABLE DISPATCHERS: ${(dispatchers || []).filter((d: any) => d.role === "Dispatcher").map((d: any) => d.name).join(", ")}`;

    // First AI call
    const aiResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [{ role: "system", content: systemPrompt }, ...messages],
        tools,
        stream: false,
      }),
    });

    if (!aiResponse.ok) {
      if (aiResponse.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (aiResponse.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${aiResponse.status}`);
    }

    const aiData = await aiResponse.json();
    const choice = aiData.choices?.[0];

    // Check if tool calls are needed
    if (choice?.finish_reason === "tool_calls" || choice?.message?.tool_calls?.length) {
      const toolCalls = choice.message.tool_calls;
      const toolResults: any[] = [];

      for (const tc of toolCalls) {
        const args = JSON.parse(tc.function.arguments);
        let result: any = {};

        switch (tc.function.name) {
          case "search_tickets": {
            let query = supabase.from("tickets").select("id, ticket_number, issue, description, customer_name, asset_name, priority, status, sla, response_due_at, resolution_due_at, dispatcher_name, engineer_name, resolution_notes, created_at, closed_at");
            if (args.customer_name) query = query.ilike("customer_name", `%${args.customer_name}%`);
            if (args.asset_name) query = query.ilike("asset_name", `%${args.asset_name}%`);
            if (args.ticket_number) query = query.ilike("ticket_number", `%${args.ticket_number}%`);
            if (args.status) query = query.eq("status", args.status);
            if (args.keyword) query = query.or(`issue.ilike.%${args.keyword}%,description.ilike.%${args.keyword}%`);
            const { data } = await query.order("created_at", { ascending: false }).limit(20);
            result = { tickets: data || [], count: (data || []).length };
            break;
          }
          case "search_customer": {
            const { data: cust } = await supabase.from("customers").select("*").ilike("name", `%${args.customer_name}%`).limit(1).single();
            if (cust) {
              const [custTickets, custAssets, custContracts, custEscalations, custFeedback] = await Promise.all([
                supabase.from("tickets").select("ticket_number, issue, status, priority, created_at, closed_at, asset_name, resolution_notes").eq("customer_name", cust.name).order("created_at", { ascending: false }).limit(30),
                supabase.from("customer_assets").select("asset_name, category, status, lifecycle_status, serial_number, site_address, warranty_expiry, amc_expiry").eq("customer_id", cust.id).limit(30),
                supabase.from("contracts").select("contract_number, contract_type, status, start_date, end_date, sla_response_hours, sla_resolution_hours").eq("customer_name", cust.name).limit(10),
                supabase.from("escalations").select("ticket_number, reason, status, escalation_level, created_at").eq("customer_name", cust.name).limit(10),
                supabase.from("ticket_feedback").select("rating, feedback_text, ticket_number").eq("customer_name", cust.name).limit(10),
              ]);
              result = { customer: cust, tickets: custTickets.data, assets: custAssets.data, contracts: custContracts.data, escalations: custEscalations.data, feedback: custFeedback.data };
            } else {
              result = { error: "Customer not found" };
            }
            break;
          }
          case "search_asset": {
            const { data: asset } = await supabase.from("customer_assets").select("*").ilike("asset_name", `%${args.asset_name}%`).limit(1).single();
            if (asset) {
              const { data: assetTickets } = await supabase.from("tickets").select("ticket_number, issue, status, priority, created_at, closed_at, resolution_notes, engineer_name").eq("asset_name", asset.asset_name).order("created_at", { ascending: false }).limit(20);
              const { data: pmSchedules } = await supabase.from("pm_schedules").select("scheduled_date, status, pm_type, dispatcher_name").eq("asset_name", asset.asset_name).order("scheduled_date", { ascending: false }).limit(10);
              result = { asset, tickets: assetTickets, pm_schedules: pmSchedules };
            } else {
              result = { error: "Asset not found" };
            }
            break;
          }
          case "update_ticket": {
            const { data: ticketToUpdate } = await supabase.from("tickets").select("id").eq("ticket_number", args.ticket_number).single();
            if (ticketToUpdate) {
              const allowedFields = ["status", "priority", "resolution_notes", "dispatcher_name", "engineer_name", "description"];
              const safeUpdates: any = {};
              for (const [k, v] of Object.entries(args.updates)) {
                if (allowedFields.includes(k)) safeUpdates[k] = v;
              }
              const { error } = await supabase.from("tickets").update(safeUpdates).eq("id", ticketToUpdate.id);
              result = error ? { error: error.message } : { success: true, ticket_number: args.ticket_number, updated_fields: Object.keys(safeUpdates) };
            } else {
              result = { error: `Ticket ${args.ticket_number} not found` };
            }
            break;
          }
          case "create_ticket_note": {
            const { data: noteTicket } = await supabase.from("tickets").select("id").eq("ticket_number", args.ticket_number).single();
            if (noteTicket) {
              const { error } = await supabase.from("ticket_notes").insert({ ticket_id: noteTicket.id, content: args.note });
              result = error ? { error: error.message } : { success: true, ticket_number: args.ticket_number };
            } else {
              result = { error: `Ticket ${args.ticket_number} not found` };
            }
            break;
          }
          case "get_appointments": {
            const targetDate = args.date || today;
            const { data: appts } = await supabase.from("appointments").select("*").eq("appointment_date", targetDate).order("appointment_time");
            result = { appointments: appts || [], date: targetDate };
            break;
          }
        }

        toolResults.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(result),
        });
      }

      // Second AI call with tool results
      const secondResponse = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
            choice.message,
            ...toolResults,
          ],
        }),
      });

      if (!secondResponse.ok) throw new Error(`AI gateway error on second call: ${secondResponse.status}`);
      const secondData = await secondResponse.json();
      const finalContent = secondData.choices?.[0]?.message?.content || "I couldn't process that request.";

      return new Response(JSON.stringify({ reply: finalContent }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // No tool calls - direct response
    const content = choice?.message?.content || "I'm not sure how to help with that.";
    return new Response(JSON.stringify({ reply: content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("AI assistant error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
