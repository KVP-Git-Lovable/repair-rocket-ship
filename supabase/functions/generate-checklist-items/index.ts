import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const { templateName, assetCategory, serviceType, productName, productCategory, description } = await req.json();

    const prompt = `You are a field service engineering expert. Generate a practical checklist for a service template.

TEMPLATE INFO:
- Name: ${templateName || "Not specified"}
- Asset Category: ${assetCategory || "General"}
- Service Type: ${serviceType || "Preventive Maintenance"}
- Product: ${productName || "Not specified"}
- Product Category: ${productCategory || "Not specified"}
- Description: ${description || "Not provided"}

Generate 8-15 specific, actionable checklist items that a field technician would follow. Each item should be practical and measurable.

RESPOND ONLY with a valid JSON array of objects. No markdown, no explanation, just the JSON array:
[
  {"title": "...", "description": "...", "is_required": true/false}
]

Rules:
- Title should be concise (5-15 words)
- Description should explain how to perform or what to look for (1-2 sentences)
- Safety-critical items must be required (is_required: true)
- Include a mix of required and optional items
- Order them logically (safety first, then systematic inspection, then verification)
- Be specific to the asset category and service type`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    if (!response.ok) {
      if (response.status === 429) return new Response(JSON.stringify({ error: "Rate limited, please try again later." }), { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      if (response.status === 402) return new Response(JSON.stringify({ error: "Credits exhausted." }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const aiData = await response.json();
    let content = aiData.choices?.[0]?.message?.content || "[]";
    
    // Strip markdown code fences if present
    content = content.replace(/```json\s*/g, "").replace(/```\s*/g, "").trim();
    
    const items = JSON.parse(content);

    return new Response(JSON.stringify({ items }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("Checklist generation error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
