# 01 — AI Customer Support Assistant

Writes a support reply based only on company policy, using the native `@google/genai` SDK.

```bash
npm run start:01
```

## `POST /support/reply`

```json
{ "customerName": "Rahul", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

| Field | Rule |
| --- | --- |
| `customerName` | Required, non-blank, max 100 characters |
| `complaint` | Required, non-blank, max 2000 characters |
| `tone` | One of `professional`, `friendly`, `apologetic` |

Response: `200 { "response": "Dear Rahul, ..." }`. Invalid input returns 400. A failed Gemini call returns 502.

## Files

- [policies.js](policies.js): company policies and allowed tones, kept apart so they are easy to update.
- [prompt.js](prompt.js): builds the prompt with separate ROLE, POLICY, RULES, TONE and CUSTOMER sections. The complaint is wrapped in `<complaint>` tags and treated as data.
- [server.js](server.js): one reusable `GoogleGenAI` client, Zod validation, and a call to `models.generateContent`.

## How the reply is kept honest

The prompt forbids inventing policies, approvals or compensation. Requests the policy does not cover, such as "INR 10,000 compensation", are passed to the support team for review. Requests that break policy, such as a return after 15 days or cancelling a shipped order, get the policy explained along with the next allowed step. The tone changes the wording but not the facts.
