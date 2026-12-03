import { z } from "zod";
import { requiredText, startServer } from "../shared/http.js";
import { createChatModel, extractText } from "../shared/langchain.js";
import { buildEvaluationMessages } from "./prompt.js";

// One reusable LangChain chat model. Low temperature for more consistent grading.
const llm = createChatModel({ temperature: 0.2 });

const requestSchema = z.object({
  topic: requiredText("topic").max(100),
  difficulty: requiredText("difficulty").max(50),
  question: requiredText("question").max(1000),
  candidateAnswer: requiredText("candidateAnswer").max(4000),
  // Bonus: optional interviewer-provided reference answer.
  referenceAnswer: requiredText("referenceAnswer").max(4000).optional(),
});

async function evaluateAnswer(input) {
  const aiMessage = await llm.invoke(buildEvaluationMessages(input));
  return extractText(aiMessage);
}

startServer({
  name: "02 Interview Evaluator",
  path: "/interview/evaluate",
  port: Number(process.env.PORT) || 3002,
  schema: requestSchema,
  handler: evaluateAnswer,
});
