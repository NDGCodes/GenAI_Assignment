import { z } from "zod";
import { requiredText, startServer } from "../shared/http.js";
import { getFinalAgentText, logAgentTrace } from "../shared/langchain.js";
import { buildProfileMessage, careerAgent } from "./agent.js";

const requestSchema = z.object({
  targetRole: requiredText("targetRole").max(100),
  // An empty array is allowed and means "beginner".
  currentSkills: z.array(requiredText("currentSkills item").max(60), {
    error: "currentSkills must be an array of strings",
  }).max(50),
  experienceLevel: requiredText("experienceLevel").max(50),
  location: requiredText("location").max(100),
  // Bonus: roadmap length. Defaults to the required four weeks.
  weeksAvailable: z.number().int().min(1).max(24).default(4),
});

async function analyzeCareer(profile) {
  const result = await careerAgent.invoke({
    messages: [{ role: "user", content: buildProfileMessage(profile) }],
  });
  logAgentTrace("career", result);
  return getFinalAgentText(result);
}

startServer({
  name: "03 Career Research",
  path: "/career/analyze",
  port: Number(process.env.PORT) || 3003,
  schema: requestSchema,
  handler: analyzeCareer,
});
