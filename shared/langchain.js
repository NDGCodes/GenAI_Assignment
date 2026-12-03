import { ChatGoogle } from "@langchain/google";
import { config } from "./config.js";

/** Creates a LangChain Gemini chat model using the configured key and model id. */
export function createChatModel({ temperature = 0 } = {}) {
  return new ChatGoogle({
    model: config.geminiModel,
    apiKey: config.geminiApiKey,
    temperature,
  });
}

/**
 * Returns only the text of a LangChain message.
 * `content` can be a plain string or an array of content blocks
 * (text, thinking, tool calls...), so we keep just the text blocks.
 */
export function extractText(message) {
  if (!message) return "";
  const { content } = message;
  if (typeof content === "string") return content.trim();
  if (Array.isArray(content)) {
    return content
      .filter((block) => typeof block === "string" || block?.type === "text")
      .map((block) => (typeof block === "string" ? block : block.text))
      .join("")
      .trim();
  }
  return "";
}

/** Extracts the final AI answer from an agent result: the last message. */
export function getFinalAgentText(result) {
  return extractText(result?.messages?.at(-1));
}

/**
 * Prints the tool calls the agent actually made, plus a short preview of
 * each tool result. This is the "terminal log" proving tool execution.
 * It is only logged on the server, never returned to the client.
 */
export function logAgentTrace(label, result) {
  const messages = result?.messages ?? [];
  const toolCalls = messages.flatMap((m) => m.tool_calls ?? []);

  if (toolCalls.length === 0) {
    console.log(`[${label}] No tools were called (answered directly).`);
    return;
  }

  for (const message of messages) {
    for (const call of message.tool_calls ?? []) {
      console.log(`[${label}] tool call -> ${call.name}(${JSON.stringify(call.args)})`);
    }
    if (message.type === "tool" || message._getType?.() === "tool") {
      const preview = String(extractText(message) || message.content).replace(/\s+/g, " ").slice(0, 160);
      console.log(`[${label}] tool result <- ${message.name}: ${preview}${preview.length >= 160 ? "..." : ""}`);
    }
  }
}
