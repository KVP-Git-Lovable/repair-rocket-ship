import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { GatewayError, streamResponse } from "npm:@lovable.dev/ai-gateway@0.4.1";
import { z } from "npm:zod@3";
import type {} from "../_shared/ai-gateway/models.d.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

// Only photos stored by this app may be analysed.
const photoPrefix = `${Deno.env.get("SUPABASE_URL")}/storage/v1/object/sign/vm-images/`;
const Body = z.object({
  planogramImageUrl: z.string().url(),
  submittedImageUrl: z.string().url(),
});

const INSTRUCTIONS = `You are a visual merchandising compliance analyser. Compare the reference planogram (first image) with the photo taken on site (second image): product placement, shelf layout, signage and promotional material.
Give matchPercentage from 0 to 100 (90-100 nearly identical, 60-89 minor deviations, 20-59 significant differences, 0-19 major non-compliance) and a reasoning of at most 100 words.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: auth } = await supabase.auth.getUser(token);
  if (!auth.user) return json({ error: "Please sign in" }, 401);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json({ error: "Both image links are required" }, 400);
  const { planogramImageUrl, submittedImageUrl } = parsed.data;
  if (!planogramImageUrl.startsWith(photoPrefix) || !submittedImageUrl.startsWith(photoPrefix)) {
    return json({ error: "Images must be uploaded to this app" }, 400);
  }

  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [
        {
          role: "user",
          content: [
            { type: "input_text", text: "Compare these two images and reply in JSON." },
            { type: "input_image", image_url: planogramImageUrl, detail: "auto" },
            { type: "input_image", image_url: submittedImageUrl, detail: "auto" },
          ],
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "compliance_analysis",
          strict: true,
          schema: {
            type: "object",
            properties: { matchPercentage: { type: "number" }, reasoning: { type: "string" } },
            required: ["matchPercentage", "reasoning"],
            additionalProperties: false,
          },
        },
      },
    });

    let text = "";
    let completed = false;
    for await (const event of stream) {
      if (event.type === "response.output_text.delta") text += event.delta;
      if (event.type === "response.completed") completed = true;
    }
    if (!completed) throw new Error("The analysis did not finish");

    const result = JSON.parse(text) as { matchPercentage: number; reasoning: string };
    const matchPercentage = Math.min(100, Math.max(0, Math.round(result.matchPercentage)));
    const reviewStatus =
      matchPercentage >= 90 ? "match" : matchPercentage >= 60 ? "average_match" : matchPercentage >= 20 ? "low_match" : "no_match";
    return json({ matchPercentage, reviewStatus, reasoning: result.reasoning });
  } catch (error) {
    console.error("Compliance analysis failed:", error);
    const status = error instanceof GatewayError ? error.httpStatus ?? 500 : 500;
    const message =
      status === 429 ? "Too many requests. Please try again shortly."
      : status === 402 ? "AI credits have run out."
      : "The photo could not be analysed.";
    return json({ error: message }, status);
  }
});
