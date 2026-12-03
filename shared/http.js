import express from "express";
import { z } from "zod";

/** A non-empty string after trimming whitespace. */
export const requiredText = (field) =>
  z
    .string({ error: (issue) => (issue.input === undefined ? `${field} is required` : `${field} must be a string`) })
    .trim()
    .min(1, `${field} must not be empty`);

/** Request body schema for the agent assignments: { "prompt": "..." } */
export const promptBodySchema = z.object({
  prompt: requiredText("prompt").max(2000, "prompt must be at most 2000 characters"),
});

/**
 * Creates and starts an Express server with a single POST endpoint.
 *
 * Every assignment shares the same HTTP behaviour:
 *   - invalid JSON or a body that fails `schema` -> 400
 *   - handler throws or returns empty text       -> 502
 *   - success                                     -> 200 { response: "..." }
 *
 * @param {object} options
 * @param {string} options.name     Human-readable name used in logs.
 * @param {string} options.path     Route path, e.g. "/support/reply".
 * @param {number} options.port     Port to listen on.
 * @param {z.ZodType} options.schema Zod schema for the request body.
 * @param {(input: any) => Promise<string>} options.handler Produces the response text.
 */
export function startServer({ name, path, port, schema, handler }) {
  const app = express();
  app.use(express.json({ limit: "20kb" }));

  app.post(path, async (req, res) => {
    const parsed = schema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.issues.map(formatIssue),
      });
    }

    try {
      const text = await handler(parsed.data);
      if (typeof text !== "string" || !text.trim()) {
        console.error(`[${name}] Upstream returned an empty answer`);
        return res.status(502).json({ error: "The AI service returned an empty answer. Please try again." });
      }
      return res.status(200).json({ response: text.trim() });
    } catch (error) {
      // Log details on the server only; never leak them to the client.
      console.error(`[${name}] Upstream failure:`, error?.message ?? error);
      return res.status(502).json({ error: "The AI service is currently unavailable. Please try again later." });
    }
  });

  // Malformed JSON bodies are rejected by express.json() before reaching the route.
  app.use((err, _req, res, _next) => {
    if (err?.type === "entity.parse.failed" || err?.type === "entity.too.large") {
      return res.status(400).json({ error: "Request body must be valid JSON (max 20kb)" });
    }
    console.error(`[${name}] Unexpected error:`, err?.message ?? err);
    return res.status(500).json({ error: "Internal server error" });
  });

  app.use((_req, res) => res.status(404).json({ error: `Not found. Use POST ${path}` }));

  return app.listen(port, () => {
    console.log(`${name} listening on http://localhost:${port}${path}`);
  });
}

function formatIssue(issue) {
  const field = issue.path.length ? issue.path.join(".") : "body";
  return `${field}: ${issue.message}`;
}
