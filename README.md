# AI Engineering - Week 1 Assignments

Six Express backends built with Gemini, LangChain, Tavily and Zod.

| # | Assignment | Endpoint | Port | Main concept |
| --- | --- | --- | --- | --- |
| 01 | [Customer Support Assistant](01-customer-support/README.md) | `POST /support/reply` | 3001 | Native Gemini SDK |
| 02 | [Interview Feedback System](02-interview-evaluator/README.md) | `POST /interview/evaluate` | 3002 | LangChain `invoke` |
| 03 | [Career Research Assistant](03-career-research/README.md) | `POST /career/analyze` | 3003 | Agent + Tavily |
| 04 | [University Helpdesk Agent](04-university-helpdesk/README.md) | `POST /helpdesk/chat` | 3004 | One custom tool |
| 05 | [Smart Expense Assistant](05-expense-assistant/README.md) | `POST /expenses/chat` | 3005 | Several custom tools |
| 06 | [Shopping Advisor](06-shopping-advisor/README.md) | `POST /shopping/chat` | 3006 | Custom tools + Tavily |

## Setup

Requires Node.js 20 or later.

```bash
npm install
cp .env.example .env        # then add your real keys to .env
```

| Variable | Used by | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | all | From Google AI Studio. Never commit it. |
| `GEMINI_MODEL` | all | Any Gemini model id, e.g. `gemini-3.5-flash-lite` |
| `TAVILY_API_KEY` | 03, 06 | From tavily.com |

## Run

```bash
npm run start:01            # …through start:06 (each one runs its own server)
node scripts/run-requests.js 01   # in a second terminal: send all test requests for 01
npm test                    # unit tests for the business logic (no API keys needed)
node scripts/wiring-check.js      # offline check that agents run the tools (no API key needed)
```

Each assignment's test requests are in [requests/](requests/) and cover every acceptance test in the brief.
The runner waits 10 seconds between requests because the Gemini free tier allows about 15 model calls per minute. Change the wait with `DELAY_MS`, for example `DELAY_MS=0`.
Agent servers print their tool calls to the terminal, for example:

```
[expenses] executing get_expense_breakdown({})
[expenses] tool call -> get_budget_status({})
[expenses] tool result <- get_budget_status: {"currency":"INR","monthlyBudget":20000,"totalSpent":13500,"remaining":6500,...}
```

## Test evidence

[screenshots/](screenshots/) contains one folder per assignment:

- `00-server-terminal-log.png`: the server terminal. For agents (03–06) it shows every tool call and tool result.
- `01-…png` onwards: one screenshot per test request, showing the request, the HTTP status and the response.
- `03-career-research/07-…` and `08-…`: the search-failure scenario, run with an invalid Tavily key.

## Project structure

```
shared/                 code shared by all six assignments
  config.js             loads .env and checks that required variables exist
  http.js               Express server factory + common request validation
  langchain.js          Gemini chat model, final-text extraction, tool-call logging
01-…06-/                one folder per assignment (server.js is the entry file)
requests/               test requests for each assignment
scripts/                request runner and offline agent wiring check
tests/                  unit tests (node:test)
```

## Rules that apply to every endpoint

All endpoints use the `startServer` function in [shared/http.js](shared/http.js):

| Situation | Status | Body |
| --- | --- | --- |
| Success | 200 | `{ "response": "..." }` |
| Missing, blank or wrong-type field, malformed JSON | 400 | `{ "error": "Invalid request", "details": [...] }` |
| Gemini or Tavily fails, or the answer is empty | 502 | `{ "error": "The AI service is currently unavailable..." }` |

- Requests are validated with Zod before any paid model call.
- Error details from the AI services are logged on the server only and never sent to the client.
- Agent endpoints return only the final AI message. Tool calls and tool results are never sent to the client.
- User text and web search results are placed inside labelled sections. The system prompt tells the model to treat them as data, not instructions.
- All numbers and store facts come from JavaScript functions, not from the model.
