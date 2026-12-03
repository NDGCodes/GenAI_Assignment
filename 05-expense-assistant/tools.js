import { tool } from "langchain";
import { z } from "zod";
import {
  getBudgetStatus,
  getCategoryExpenses,
  getExpenseBreakdown,
  getTotalExpenses,
} from "./expenses.js";

const log = (name, input) => console.log(`[expenses] executing ${name}(${JSON.stringify(input)})`);
const positiveAmount = z.number().positive().finite().max(10_000_000);

/** Creates the agent tools bound to one expense store. */
export function createExpenseTools(store) {
  const getTotal = tool(
    (input) => {
      log("get_total_expenses", input);
      return JSON.stringify(getTotalExpenses(store.list()));
    },
    {
      name: "get_total_expenses",
      description: "Returns the total amount spent this month (INR) across all categories.",
      schema: z.object({}),
    }
  );

  const getCategory = tool(
    (input) => {
      log("get_category_expenses", input);
      return JSON.stringify(getCategoryExpenses(store.list(), input.category));
    },
    {
      name: "get_category_expenses",
      description: "Returns the total spent (INR) in ONE category, or found=false if the category has no records.",
      schema: z.object({
        category: z.string().min(1).describe("Expense category, e.g. food, travel, shopping, entertainment, utilities"),
      }),
    }
  );

  const getBreakdown = tool(
    (input) => {
      log("get_expense_breakdown", input);
      return JSON.stringify(getExpenseBreakdown(store.list()));
    },
    {
      name: "get_expense_breakdown",
      description:
        "Returns spending grouped by category, sorted from highest to lowest, with each category's share of the total. " +
        "Use for 'highest category', comparisons and saving suggestions.",
      schema: z.object({}),
    }
  );

  const getBudget = tool(
    (input) => {
      log("get_budget_status", input);
      return JSON.stringify(getBudgetStatus(store.list(), input.proposedAmount));
    },
    {
      name: "get_budget_status",
      description:
        "Returns the monthly budget, total spent and remaining balance (INR). " +
        "Pass proposedAmount to check whether an extra purchase fits and by how much it would exceed the budget.",
      schema: z.object({
        proposedAmount: positiveAmount.optional().describe("Optional amount (INR) the user is thinking of spending"),
      }),
    }
  );

  // Bonus: the only tool that modifies data. Authorization is enforced HERE in
  // application code (from the request's `authorizeChanges` flag), not by the prompt.
  const addExpense = tool(
    (input, runtime) => {
      log("add_expense", input);
      if (runtime?.context?.authorizeChanges !== true) {
        return JSON.stringify({
          added: false,
          reason: "Not authorized. The request must include \"authorizeChanges\": true to modify expenses.",
        });
      }
      const expense = store.addExpense(input.category, input.amount);
      return JSON.stringify({ added: true, expense, note: "Stored in memory only; resets when the server restarts." });
    },
    {
      name: "add_expense",
      description: "Records a new expense. Only use when the user explicitly asks to add/record an expense.",
      schema: z.object({
        category: z.string().min(1).describe("Expense category"),
        amount: positiveAmount.describe("Positive amount in INR"),
      }),
    }
  );

  return [getTotal, getCategory, getBreakdown, getBudget, addExpense];
}
