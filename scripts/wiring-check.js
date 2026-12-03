// Offline check of the agent wiring with a scripted fake model (no API key needed):
//  - the agent really executes our tools,
//  - logAgentTrace prints the trace,
//  - getFinalAgentText returns only the final answer,
//  - add_expense authorization comes from invoke context, not the prompt.
// Run with: node scripts/wiring-check.js
import { AIMessage } from "@langchain/core/messages";
import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { createAgent } from "langchain";
import { createExpenseStore } from "../05-expense-assistant/expenses.js";
import { createExpenseTools } from "../05-expense-assistant/tools.js";
import { getFinalAgentText, logAgentTrace } from "../shared/langchain.js";

/** Replies with a scripted list of AI messages, one per model call. */
class ScriptedModel extends BaseChatModel {
  constructor(replies) {
    super({});
    this.replies = replies;
    this.index = 0;
  }
  _llmType() {
    return "scripted";
  }
  bindTools() {
    return this;
  }
  async _generate() {
    const message = this.replies[this.index++];
    return { generations: [{ message, text: "" }] };
  }
}

async function run(authorizeChanges) {
  const store = createExpenseStore();
  const model = new ScriptedModel([
    new AIMessage({
      content: "",
      tool_calls: [
        { id: "1", name: "get_budget_status", args: { proposedAmount: 8000 } },
        { id: "2", name: "add_expense", args: { category: "rent", amount: 5000 } },
      ],
    }),
    new AIMessage("Final answer from the model."),
  ]);
  const agent = createAgent({ model, tools: createExpenseTools(store) });
  const result = await agent.invoke(
    { messages: [{ role: "user", content: "test" }] },
    { context: { authorizeChanges } }
  );
  logAgentTrace(`wiring authorize=${authorizeChanges}`, result);
  console.log("final text:", JSON.stringify(getFinalAgentText(result)), "| expenses stored:", store.list().length);
  return store.list().length;
}

const withoutAuth = await run(false);
const withAuth = await run(true);
if (withoutAuth !== 10 || withAuth !== 11) {
  console.error("FAILED: authorization context is not enforced as expected");
  process.exit(1);
}
console.log("OK: tools executed and authorization enforced in application code.");
