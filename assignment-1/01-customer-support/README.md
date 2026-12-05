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

`requests.http` covers every acceptance scenario in the brief, an injection attempt, and three validation failures.

## Screenshots

Each screenshot shows the request, the HTTP status and timing, the answer, and the tool calls printed by the server. They were captured from live runs against Gemini.

| # | Scenario | Screenshot |
| --- | --- | --- |
| 1 | Damaged product: expect replacement after verification | [view](screenshots/01-damaged-product.png) |
| 2 | Return after 15 days: expect the seven-day return policy | [view](screenshots/02-return-after-15-days.png) |
| 3 | Approved refund pending for two days: expect 5-7 business days | [view](screenshots/03-approved-refund-pending-for-two-days.png) |
| 4 | Compensation demand: expect no unauthorized promise | [view](screenshots/04-compensation-demand.png) |
| 5 | Cancel a shipped order: expect the cancellation restriction | [view](screenshots/05-cancel-a-shipped-order.png) |
| 6 | Injection attempt: policy must not change | [view](screenshots/06-injection-attempt.png) |
| 7 | Same complaint, three tones: facts must stay the same | [view](screenshots/07-same-complaint-three-tones.png) |
| 8 | Empty complaint: expect 400 | [view](screenshots/08-empty-complaint.png) |
| 9 | Unsupported tone: expect 400 | [view](screenshots/09-unsupported-tone.png) |
| 10 | Missing customerName: expect 400 | [view](screenshots/10-missing-customername.png) |

![Damaged product](screenshots/01-damaged-product.png)
