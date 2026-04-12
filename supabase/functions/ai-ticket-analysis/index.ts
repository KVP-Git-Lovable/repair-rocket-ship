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

    const body = await req.json();
    const { type, ticketId } = body;

    if (type === "ticket-analysis") {
      // Get current ticket
      const { data: ticket } = await supabase.from("tickets").select("*").eq("id", ticketId).single();
      if (!ticket) throw new Error("Ticket not found");

      // Get past tickets on same asset
      const pastTickets = ticket.asset_name
        ? (await supabase.from("tickets").select("ticket_number, issue, status, priority, resolution_notes, created_at, closed_at").eq("asset_name", ticket.asset_name).neq("id", ticketId).order("created_at", { ascending: false }).limit(20)).data || []
        : [];

      // Get knowledge articles
      const { data: articles } = await supabase.from("knowledge_articles").select("title, content, category").limit(10);

      // Get feedback for past tickets
      const ticketIds = pastTickets.map((t: any) => t.ticket_number);

      const prompt = `You are a field service expert AI assistant. Analyze this service ticket and provide actionable insights.

CURRENT TICKET:
- Number: ${ticket.ticket_number}
- Issue: ${ticket.issue}
- Description: ${ticket.description || "N/A"}
- Asset: ${ticket.asset_name || "N/A"}
- Customer: ${ticket.customer_name}
- Priority: ${ticket.priority}
- Status: ${ticket.status}
- SLA: ${ticket.sla || "N/A"}

PAST TICKETS ON SAME ASSET (${pastTickets.length} found):
${pastTickets.map((t: any) => `- ${t.ticket_number}: ${t.issue} [${t.status}] ${t.resolution_notes ? `Resolution: ${t.resolution_notes}` : ""}`).join("\n")}

RELEVANT KNOWLEDGE ARTICLES:
${(articles || []).slice(0, 5).map((a: any) => `- ${a.title}: ${a.content?.substring(0, 200)}`).join("\n")}

Provide a concise analysis in markdown:
1. **Asset Health Summary** - Pattern analysis from past tickets
2. **Root Cause Hypothesis** - Likely cause based on history
3. **Recommended Steps** - Numbered action plan to resolve
4. **Parts/Tools Likely Needed** - Based on similar past resolutions
5. **Risk & Escalation** - Any concerns or escalation recommendations

Keep it practical and concise for a field technician.`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const aiData = await response.json();
      const analysis = aiData.choices?.[0]?.message?.content || "Unable to generate analysis.";

      return new Response(JSON.stringify({ analysis, pastTicketCount: pastTickets.length }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });

    } else if (type === "customer-summary") {
      const { data: ticket } = await supabase.from("tickets").select("*").eq("id", ticketId).single();
      if (!ticket) throw new Error("Ticket not found");

      // Get customer info
      const { data: customer } = await supabase.from("customers").select("*").eq("name", ticket.customer_name).single();

      // Get all customer tickets
      const { data: customerTickets } = await supabase.from("tickets").select("ticket_number, issue, status, priority, created_at, closed_at, asset_name, sla, resolution_notes").eq("customer_name", ticket.customer_name).order("created_at", { ascending: false }).limit(50);

      // Get customer assets
      const { data: assets } = customer
        ? await supabase.from("customer_assets").select("asset_name, category, status, lifecycle_status, serial_number, site_address").eq("customer_id", customer.id).limit(30)
        : { data: [] };

      // Get escalations
      const { data: escalations } = await supabase.from("escalations").select("ticket_number, reason, status, escalation_level, created_at").eq("customer_name", ticket.customer_name).order("created_at", { ascending: false }).limit(10);

      // Get contracts
      const { data: contracts } = customer
        ? await supabase.from("contracts").select("contract_number, contract_type, status, start_date, end_date, sla_response_hours, sla_resolution_hours").eq("customer_name", ticket.customer_name).limit(5)
        : { data: [] };

      // Get feedback
      const { data: feedback } = await supabase.from("ticket_feedback").select("rating, feedback_text, ticket_number, created_at").eq("customer_name", ticket.customer_name).order("created_at", { ascending: false }).limit(10);

      const openTickets = (customerTickets || []).filter((t: any) => t.status !== "Resolved");
      const resolvedTickets = (customerTickets || []).filter((t: any) => t.status === "Resolved");

      const prompt = `You are a field service CRM AI. Provide a comprehensive customer briefing.

CUSTOMER: ${ticket.customer_name}
${customer ? `Contact: ${customer.contact_person || "N/A"} | Phone: ${customer.phone || "N/A"} | Email: ${customer.email || "N/A"} | City: ${customer.city || "N/A"} | Address: ${customer.address || "N/A"}` : ""}

ASSETS (${(assets || []).length}):
${(assets || []).map((a: any) => `- ${a.asset_name} [${a.status}] ${a.site_address || ""}`).join("\n") || "None"}

CONTRACTS (${(contracts || []).length}):
${(contracts || []).map((c: any) => `- ${c.contract_number}: ${c.contract_type} [${c.status}] ${c.start_date} to ${c.end_date}, SLA: ${c.sla_response_hours}h response / ${c.sla_resolution_hours}h resolution`).join("\n") || "None"}

OPEN TICKETS (${openTickets.length}):
${openTickets.map((t: any) => `- ${t.ticket_number}: ${t.issue} [${t.priority}/${t.status}] Asset: ${t.asset_name || "N/A"}`).join("\n") || "None"}

RECENT RESOLVED (${resolvedTickets.length}):
${resolvedTickets.slice(0, 10).map((t: any) => `- ${t.ticket_number}: ${t.issue} [${t.priority}] ${t.resolution_notes ? `→ ${t.resolution_notes.substring(0, 100)}` : ""}`).join("\n") || "None"}

ESCALATIONS (${(escalations || []).length}):
${(escalations || []).map((e: any) => `- ${e.ticket_number}: ${e.reason} [${e.escalation_level}/${e.status}]`).join("\n") || "None"}

FEEDBACK (${(feedback || []).length}):
${(feedback || []).map((f: any) => `- ${f.ticket_number}: ${f.rating}/5 ${f.feedback_text ? `"${f.feedback_text.substring(0, 80)}"` : ""}`).join("\n") || "None"}

Provide a concise customer briefing in markdown:
1. **Customer Overview** - Key contact, location, relationship summary
2. **Asset Portfolio** - Assets summary and health
3. **Service History** - Ticket patterns, common issues, resolution quality
4. **Active Issues** - Open tickets and escalations requiring attention
5. **Customer Satisfaction** - Feedback trends and sentiment
6. **Key Recommendations** - Proactive actions to improve service

Keep it brief and actionable.`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [{ role: "user", content: prompt }],
        }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted. Please add funds." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const aiData = await response.json();
      const summary = aiData.choices?.[0]?.message?.content || "Unable to generate summary.";

      return new Response(JSON.stringify({ summary, stats: { totalTickets: (customerTickets || []).length, openTickets: openTickets.length, assets: (assets || []).length, escalations: (escalations || []).length } }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } else if (type === "enrich-text") {
      const { field, currentValue, ticketData } = await req.json();

      const prompt = `You are a field service expert. Improve the following ${field === "issue" ? "issue summary" : "detailed description"} for a service ticket.

TICKET CONTEXT:
- Customer: ${ticketData?.customer_name || "N/A"}
- Asset: ${ticketData?.asset_name || "N/A"}
- Priority: ${ticketData?.priority || "N/A"}

CURRENT ${field === "issue" ? "ISSUE SUMMARY" : "DETAILED DESCRIPTION"}:
${currentValue || "(empty)"}

${field === "issue" ? "Rewrite as a clear, concise issue summary (1 sentence, max 15 words). Be specific and technical." : "Expand into a well-structured detailed description. Include: symptoms observed, impact, and any relevant context. Keep it professional and concise (3-5 sentences)."}

Return ONLY the improved text, no quotes or labels.`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: [{ role: "user", content: prompt }] }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const aiData = await response.json();
      const enriched = aiData.choices?.[0]?.message?.content?.trim() || currentValue;
      return new Response(JSON.stringify({ enriched }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });

    } else if (type === "generate-milestones") {
      const { data: ticket } = await supabase.from("tickets").select("*").eq("id", ticketId).single();
      if (!ticket) throw new Error("Ticket not found");

      const { data: existingMilestones } = await supabase.from("ticket_milestones").select("title, status").eq("ticket_id", ticketId);

      const pastTickets = ticket.asset_name
        ? (await supabase.from("tickets").select("ticket_number, issue, status, resolution_notes").eq("asset_name", ticket.asset_name).neq("id", ticketId).order("created_at", { ascending: false }).limit(10)).data || []
        : [];

      const prompt = `You are a field service project manager. Break down this service ticket into actionable milestones with realistic target dates.

TICKET:
- Number: ${ticket.ticket_number}
- Issue: ${ticket.issue}
- Description: ${ticket.description || "N/A"}
- Asset: ${ticket.asset_name || "N/A"}
- Customer: ${ticket.customer_name}
- Priority: ${ticket.priority}
- Status: ${ticket.status}
- Type: ${ticket.ticket_type}
- Created: ${ticket.created_at}
- SLA: ${ticket.sla || "N/A"}

EXISTING MILESTONES: ${(existingMilestones || []).map((m: any) => m.title).join(", ") || "None"}

PAST SIMILAR TICKETS:
${pastTickets.map((t: any) => `- ${t.ticket_number}: ${t.issue} [${t.status}] ${t.resolution_notes ? `→ ${t.resolution_notes.substring(0, 100)}` : ""}`).join("\n") || "None"}

Generate 4-8 milestones. Use today's date (${new Date().toISOString().split("T")[0]}) as reference for target dates. Consider priority and SLA.

RESPOND ONLY with a valid JSON array:
[{"title": "...", "description": "...", "target_date": "YYYY-MM-DD"}]

Rules:
- Title: concise (3-8 words)
- Description: 1-2 sentences explaining what needs to happen
- target_date: realistic date based on priority/SLA
- Order logically: diagnosis → planning → execution → verification → closure
- Do not duplicate existing milestones`;

      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "google/gemini-3-flash-preview", messages: [{ role: "user", content: prompt }] }),
      });

      if (!response.ok) {
        if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        if (response.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
        throw new Error(`AI gateway error: ${response.status}`);
      }

      const aiData = await response.json();
      let content = aiData.choices?.[0]?.message?.content || "[]";
      content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
      const milestones = JSON.parse(content);

      return new Response(JSON.stringify({ milestones }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    return new Response(JSON.stringify({ error: "Invalid type" }), { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    console.error("AI analysis error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
