import OpenAI from "openai";
import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { apiError } from "@/lib/http";
import { explainSchema } from "@/lib/validation";

const EXPLAIN_INSTRUCTIONS =
  "Write at most two plain-language sentences. Use only the supplied facts. Do not add health, ingredient, price, or preparation claims.";

const fallback = (facts: {
  original: string;
  replacement: string;
  originalPrice: number;
  replacementPrice: number;
  nutritionGain: number;
  reasons: string[];
}) =>
  `${facts.replacement} replaces ${facts.original}, changing the price from $${facts.originalPrice.toFixed(2)} to $${facts.replacementPrice.toFixed(2)}. It improves the demo nutrition score by ${facts.nutritionGain} point${facts.nutritionGain === 1 ? "" : "s"} and ${facts.reasons.join(", ")}.`;

async function explainWithGemini(apiKey: string, facts: unknown): Promise<string> {
  const model = process.env.GEMINI_MODEL || "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: EXPLAIN_INSTRUCTIONS }]
      },
      contents: [
        {
          role: "user",
          parts: [{ text: JSON.stringify(facts) }]
        }
      ]
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini explain request failed (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!text) {
    throw new Error("Gemini returned an empty explanation.");
  }
  return text;
}

async function explainWithOpenAI(apiKey: string, facts: unknown): Promise<string> {
  const client = new OpenAI({ apiKey });
  const response = await client.responses.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    store: false,
    instructions: EXPLAIN_INSTRUCTIONS,
    input: JSON.stringify(facts)
  });

  return response.output_text.trim();
}

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const facts = explainSchema.parse(await request.json());

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    if (!geminiKey && !openAiKey) {
      return NextResponse.json({
        explanation: fallback(facts),
        factKeysUsed: ["originalPrice", "replacementPrice", "nutritionGain", "reasons"],
        source: "template"
      });
    }

    const explanation = geminiKey
      ? await explainWithGemini(geminiKey, facts)
      : await explainWithOpenAI(openAiKey!, facts);

    return NextResponse.json({
      explanation,
      factKeysUsed: ["originalPrice", "replacementPrice", "nutritionGain", "reasons"],
      source: "ai"
    });
  } catch (error) {
    return apiError(error);
  }
}
