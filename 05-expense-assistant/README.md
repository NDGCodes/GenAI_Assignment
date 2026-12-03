# 05 — AI Smart Expense Assistant

A multi-tool agent that answers questions about spending. Every number is calculated in JavaScript, never by the LLM.

```bash
npm run start:05
```

## `POST /expenses/chat`

```json
{ "prompt": "Where am I spending the most money and how much budget is left?", "authorizeChanges": false }
```

`prompt` is required. `authorizeChanges` is optional (bonus, see below).

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `get_total_expenses` | `{}` | Total spent and number of expenses |
| `get_category_expenses` | `{ category }` | Category total, or `found: false` |
| `get_expense_breakdown` | `{}` | Totals by category, highest first, with % share |
| `get_budget_status` | `{ proposedAmount? }` | Budget, spent and remaining. With `proposedAmount`: whether it fits and by how much it goes over. |
| `add_expense` (bonus) | `{ category, amount > 0 }` | Adds an in-memory expense, only if authorized |

The calculations are in [expenses.js](expenses.js) and are unit-tested against the reference table: total 13,500, food 2,200, shopping 5,500 (highest), remaining 6,500, and an extra 8,000 goes over by 1,500.

## Bonus: guarded `add_expense`

The authorization check is in application code, not in the prompt. The tool only writes when the request body contains `"authorizeChanges": true`. That flag reaches the tool through the agent's invocation `context`. Without it, the tool refuses and nothing changes. Added expenses are kept in memory only and are lost when the server restarts. The read-only tools never change the starter data.
