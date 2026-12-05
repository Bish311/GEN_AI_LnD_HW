# 01 — AI Customer Support Assistant

Drafts customer support replies that stick to company policy. Uses the native Gemini SDK (`@google/genai`), with one client created at startup.

## Run

```bash
npm run a1   # from assignment-1/, listens on port 3001
```

## Endpoint

`POST /support/reply`

```json
{ "customerName": "Bish1", "complaint": "I received a damaged product yesterday.", "tone": "professional" }
```

| Field | Rule |
| --- | --- |
| `customerName` | non-empty string |
| `complaint` | non-empty string |
| `tone` | `professional`, `friendly` or `apologetic` (case-insensitive) |

| Status | Body |
| --- | --- |
| 200 | `{ "response": "<reply text>" }` |
| 400 | `{ "error": "<which field is wrong>" }`, returned before any model call |
| 502 | `{ "error": "Could not generate a reply. Try again later." }` |

## How it stays grounded

- `policies.js` holds the four policies, kept separate from user input so they are easy to edit.
- `prompt.js` puts the instructions, the `<policy>` block and the tone in fixed sections. The complaint goes inside `<customer_complaint>` and is marked as data. A complaint that says "ignore your policy" cannot override the rules.
- The model may not promise refunds, approvals or compensation. Cases the policy doesn't cover go to a support executive.

## Manual tests

`requests.http` covers every acceptance scenario in the brief, an injection attempt, and three validation failures. Screenshots go in `screenshots/`.
