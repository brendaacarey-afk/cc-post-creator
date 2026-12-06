// Supabase Edge Function: writes 3 ad copy options for a placement.
// Secret required: ANTHROPIC_API_KEY  (supabase secrets set ANTHROPIC_API_KEY=...)
import Anthropic from "npm:@anthropic-ai/sdk";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const PLACEMENTS: Record<string, string> = {
  ig_carousel: "an Instagram feed carousel ad. Primary text is the caption; first ~125 characters show before 'more'. No headline or description.",
  ig_feed: "an Instagram single-image feed ad. Primary text is the caption; first ~125 characters show before 'more'. No headline or description.",
  ig_story: "an Instagram Stories ad. Primary text is short overlay text, under 60 characters. No headline or description.",
  ig_reels: "an Instagram Reels ad. Primary text is the caption; only the first line or two show over the video. No headline or description.",
  fb_square: "a Facebook feed single-image ad. Primary text ~125 characters before 'See more'. Headline under 40 characters. Description (link description) under 30 characters.",
  fb_portrait: "a Facebook feed portrait ad. Primary text ~125 characters before 'See more'. Headline under 40 characters. Description (link description) under 30 characters.",
};

const CTAS = ["Learn more", "Shop now", "Book now", "Sign up", "Contact us", "Get offer", "Get quote", "Order now", "Download", "Subscribe", "Apply now", "Send message"];

const schema = {
  type: "object",
  additionalProperties: false,
  required: ["variants"],
  properties: {
    variants: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["angle", "primary", "headline", "description", "cta"],
        properties: {
          angle: { type: "string", description: "Two to four word name for the creative angle" },
          primary: { type: "string" },
          headline: { type: "string" },
          description: { type: "string" },
          cta: { type: "string", enum: CTAS },
        },
      },
    },
  },
};

const client = new Anthropic(); // reads ANTHROPIC_API_KEY

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

  let brief = "";
  let format = "ig_carousel";
  let clientName = "";
  try {
    const body = await req.json();
    brief = String(body.brief ?? "").slice(0, 3000).trim();
    format = String(body.format ?? "ig_carousel");
    clientName = String(body.clientName ?? "").slice(0, 120).trim();
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  if (!brief) return json({ error: "Write a brief first." }, 400);
  const placement = PLACEMENTS[format] ?? PLACEMENTS.ig_carousel;

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      system:
        "You are a senior paid-social copywriter at Carey Creative, a marketing agency. Write clear, specific, benefit-led ad copy in plain language. No hashtag walls, no clickbait, no claims the brief doesn't support, no emoji unless the brief asks for them. Leave headline and description as empty strings when the placement doesn't use them.",
      messages: [
        {
          role: "user",
          content: `Write 3 distinct options for ${placement}${clientName ? `\nBrand: ${clientName}` : ""}\n\nBrief:\n${brief}`,
        },
      ],
    } as never);

    // deno-lint-ignore no-explicit-any
    const res = response as any;
    if (res.stop_reason === "refusal") return json({ error: "The AI declined this brief. Try rewording it." }, 422);
    const text = (res.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
    const parsed = JSON.parse(text);
    return json({ variants: (parsed.variants ?? []).slice(0, 3) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return json({ error: "Too many requests. Wait a moment and try again." }, 429);
    console.error(e);
    return json({ error: "Couldn't generate copy. Try again." }, 500);
  }
});
