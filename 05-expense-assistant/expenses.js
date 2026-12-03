import { CURRENCY, MONTHLY_BUDGET, starterExpenses } from "./data.js";

/**
 * Deterministic business logic. All numbers come from JavaScript, never from the LLM.
 * Every function takes the expense list as a parameter, so it is easy to test.
 */

const normalize = (category) => category.trim().toLowerCase();
const sum = (items) => items.reduce((total, item) => total + item.amount, 0);

export function getTotalExpenses(expenses) {
  return { currency: CURRENCY, totalSpent: sum(expenses), numberOfExpenses: expenses.length };
}

export function getCategoryExpenses(expenses, category) {
  const wanted = normalize(category);
  const matches = expenses.filter((expense) => expense.category === wanted);

  if (matches.length === 0) {
    return {
      found: false,
      category: wanted,
      message: `No expenses are recorded for category "${wanted}".`,
      knownCategories: [...new Set(expenses.map((e) => e.category))],
    };
  }
  return { found: true, currency: CURRENCY, category: wanted, totalSpent: sum(matches), numberOfExpenses: matches.length };
}

/** Totals grouped by category, highest spending first. */
export function getExpenseBreakdown(expenses) {
  const totals = expenses.reduce((acc, { category, amount }) => {
    acc[category] = (acc[category] ?? 0) + amount;
    return acc;
  }, {});

  const totalSpent = sum(expenses);
  const categories = Object.entries(totals)
    .map(([category, amount]) => ({
      category,
      amount,
      shareOfTotalPercent: totalSpent ? Math.round((amount / totalSpent) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return { currency: CURRENCY, totalSpent, categories };
}

/** Budget status; optionally checks whether a proposed extra purchase fits. */
export function getBudgetStatus(expenses, proposedAmount, monthlyBudget = MONTHLY_BUDGET) {
  const totalSpent = sum(expenses);
  const remaining = monthlyBudget - totalSpent;
  const status = { currency: CURRENCY, monthlyBudget, totalSpent, remaining, isOverBudget: remaining < 0 };

  if (proposedAmount === undefined) return status;

  const remainingAfterPurchase = remaining - proposedAmount;
  return {
    ...status,
    proposedAmount,
    remainingAfterPurchase,
    fitsInBudget: remainingAfterPurchase >= 0,
    exceedsBudgetBy: Math.max(0, -remainingAfterPurchase),
  };
}

/**
 * In-memory store used by the API. Read-only tools never mutate it;
 * only addExpense (bonus) writes, and changes reset when the server restarts.
 */
export function createExpenseStore(initial = starterExpenses) {
  const expenses = initial.map((expense) => ({ ...expense }));

  return {
    list: () => expenses,
    addExpense(category, amount) {
      const expense = { id: expenses.length + 1, category: normalize(category), amount };
      expenses.push(expense);
      return expense;
    },
  };
}
