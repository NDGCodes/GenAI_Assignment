# 04 — AI University Helpdesk Agent

An agent with one custom tool, `get_university_information`, that answers from fictional university data. It does not use Tavily.

```bash
npm run start:04
```

## `POST /helpdesk/chat`

```json
{ "prompt": "What happens if my attendance is 70%?" }
```

Response: `200 { "response": "The university requires at least 75% attendance..." }`

## Files

| File | Purpose |
| --- | --- |
| [data.js](data.js) | Starter data (unchanged) |
| [lookup.js](lookup.js) | Plain JavaScript lookup. It ignores case and extra spaces, and accepts variants such as "exam" for examination. Unknown topics return `found: false` with the list of available topics. |
| [tools.js](tools.js) | Wraps the lookup with `tool()` and a Zod schema (`{ topic: string }`). Logs every call. |
| [server.js](server.js) | Creates the agent. The system prompt lists only the topic **names**, not the policies, so the agent has to call the tool. |

Questions about two topics, such as "When are exams and fees due?", lead to two tool calls. The prompt forbids inventing consequences or guarantees: a CGPA above 9 means "eligible to apply", not a guaranteed scholarship. If you change `data.js`, the answers change without any retraining.

Terminal log example:

```
[helpdesk] executing get_university_information({ topic: "examination" })
[helpdesk] executing get_university_information({ topic: "fees" })
```
