import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { config } from "../shared/config.js";
import { requiredText, startServer } from "../shared/http.js";
import { ALLOWED_TONES } from "./policies.js";
import { buildSupportPrompt } from "./prompt.js";

// One reusable client, created once at startup (not per request).
const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });
const model = config.geminiModel;

const requestSchema = z.object({
  customerName: requiredText("customerName").max(100),
  complaint: requiredText("complaint").max(2000),
  tone: z.enum(ALLOWED_TONES, { error: `tone must be one of: ${ALLOWED_TONES.join(", ")}` }),
});

async function draftSupportReply(input) {
  const result = await ai.models.generateContent({
    model,
    contents: buildSupportPrompt(input),
    config: { temperature: 0.3 },
  });
  return result.text ?? "";
}

startServer({
  name: "01 Customer Support",
  path: "/support/reply",
  port: Number(process.env.PORT) || 3001,
  schema: requestSchema,
  handler: draftSupportReply,
});
