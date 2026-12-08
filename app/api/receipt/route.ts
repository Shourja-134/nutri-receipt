import OpenAI from "openai";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuth } from "@/lib/auth";
import { apiError } from "@/lib/http";

export const runtime = "nodejs";

const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const supportedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

const RECEIPT_INSTRUCTIONS =
  "Extract only grocery line items visibly present on this receipt. Never estimate. Use null for unclear price or quantity, and low confidence for uncertain lines.";

const draftSchema = z.object({
  draftItems: z
    .array(
      z.object({
        rawLabel: z.string().min(1).max(160),
        price: z.number().nonnegative().nullable(),
        quantity: z.number().positive().nullable(),
        confidence: z.enum(["high", "medium", "low"])
      })
    )
    .max(100)
});

const openAiSchema = {
  type: "object",
  additionalProperties: false,
  required: ["draftItems"],
  properties: {
    draftItems: {
      type: "array",
      maxItems: 100,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["rawLabel", "price", "quantity", "confidence"],
        properties: {
          rawLabel: { type: "string" },
          price: { type: ["number", "null"] },
          quantity: { type: ["number", "null"] },
          confidence: { type: "string", enum: ["high", "medium", "low"] }
        }
      }
    }
  }
};

const geminiSchema = {
  type: "OBJECT",
  required: ["draftItems"],
  properties: {
    draftItems: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        required: ["rawLabel", "price", "quantity", "confidence"],
        properties: {
          rawLabel: { type: "STRING" },
          price: { type: "NUMBER", nullable: true },
          quantity: { type: "NUMBER", nullable: true },
          confidence: { type: "STRING", enum: ["high", "medium", "low"] }
        }
      }
    }
  }
};

async function extractWithGemini(
  apiKey: string,
  mimeType: string,
  base64: string
): Promise<z.infer<typeof draftSchema>> {
  const model = process.env.GEMINI_VISION_MODEL || "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: RECEIPT_INSTRUCTIONS }]
      },
      contents: [
        {
          role: "user",
          parts: [
            { text: "Return the receipt lines." },
            { inlineData: { mimeType, data: base64 } }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: geminiSchema
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Gemini receipt request failed (${response.status}): ${errText}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const outputText = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  if (!outputText) {
    throw new SyntaxError("Empty Gemini receipt response");
  }

  return draftSchema.parse(JSON.parse(outputText));
}

async function extractWithOpenAI(
  apiKey: string,
  mimeType: string,
  base64: string
): Promise<z.infer<typeof draftSchema>> {
  const client = new OpenAI({ apiKey });
  const response = await client.responses.create({
    model: process.env.OPENAI_VISION_MODEL ?? "gpt-4o-mini",
    store: false,
    instructions: RECEIPT_INSTRUCTIONS,
    input: [
      {
        role: "user",
        content: [
          { type: "input_text", text: "Return the receipt lines." },
          { type: "input_image", image_url: `data:${mimeType};base64,${base64}`, detail: "high" }
        ]
      }
    ],
    text: { format: { type: "json_schema", name: "receipt_draft", strict: true, schema: openAiSchema } }
  });

  return draftSchema.parse(JSON.parse(response.output_text));
}

export async function POST(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (auth.errorResponse) return auth.errorResponse;

    const form = await request.formData();
    const image = form.get("image");

    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Attach a receipt image in the image field." }, { status: 400 });
    }

    if (!supportedTypes.has(image.type) || image.size > MAX_RECEIPT_BYTES) {
      return NextResponse.json(
        { error: "Use a JPEG, PNG, or WebP receipt image smaller than 5 MB." },
        { status: 400 }
      );
    }

    const geminiKey = process.env.GEMINI_API_KEY?.trim();
    const openAiKey = process.env.OPENAI_API_KEY?.trim();

    if (!geminiKey && !openAiKey) {
      return NextResponse.json(
        {
          error: "Receipt analysis is temporarily unavailable. Add items manually instead.",
          draftItems: [
            { rawLabel: "Sugary cereal", price: 5, quantity: 1, confidence: "medium" },
            { rawLabel: "Sparkling water", price: 2, quantity: 1, confidence: "medium" }
          ]
        },
        { status: 503 }
      );
    }

    const base64 = Buffer.from(await image.arrayBuffer()).toString("base64");
    const parsed = geminiKey
      ? await extractWithGemini(geminiKey, image.type, base64)
      : await extractWithOpenAI(openAiKey!, image.type, base64);

    return NextResponse.json(parsed);
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "We could not read this clearly. Add items manually instead." },
        { status: 422 }
      );
    }
    return apiError(error);
  }
}
