# 05 — AI Smart Expense Assistant

A LangChain agent that answers spending questions with four custom tools. All the arithmetic is plain JavaScript. The model only chooses tools and phrases the answer.

## Run

```bash
npm run a5   # from assignment-1/, listens on port 3005; needs GEMINI_API_KEY only
```

## Endpoint

`POST /expenses/chat` with `{ "prompt": "Where am I spending the most money and how much budget is left?" }`

| Status | Body |
| --- | --- |
| 200 | `{ "response": "<answer>" }` |
| 400 | `prompt` missing or blank |
| 502 | `{ "error": "The expense assistant is unavailable right now. Try again later." }` |

## Tools

| Tool | Input | Returns |
| --- | --- | --- |
| `get_total_expenses` | `{}` | `{ total, currency }` |
| `get_category_expenses` | `{ category }` | `{ found: true, category, total }` or `{ found: false, message }` |
| `get_expense_breakdown` | `{}` | `[{ category, total }]`, highest first |
| `get_budget_status` | `{ proposedAmount? }` (positive number) | `{ budget, total, remaining, remainingAfterPurchase?, exceedsBy? }` |

The optional `proposedAmount` handles "Can I spend another INR 8,000?" without the model doing any maths. The tool returns `exceedsBy: 1500`.

`expenses.js` holds the pure functions and never mutates the starter data. `expenses.test.js` checks every reference value.

## Reference values (INR)

| Category | Amount |
| --- | ---: |
| Shopping | 5,500 |
| Food | 2,200 |
| Entertainment | 2,200 |
| Travel | 1,800 |
| Utilities | 1,800 |
| **Total** | **13,500** |
| **Remaining of 20,000** | **6,500** |

## Tool log

```
[tool] get_expense_breakdown {}
[tool] get_budget_status {}
```

## Manual tests

`requests.http` covers the seven acceptance prompts, the combined question and an empty prompt.

## Bonus: `add_expense`

| Tool | Input | Returns |
| --- | --- | --- |
| `add_expense` | `{ category, amount }` (positive, finite) | `{ added: { id, category, amount } }` |

Permission is checked by the application, not by the model. The server builds two agents over the same in-memory store. Only the second one has `add_expense`, and only a request with `"confirmAddExpense": true` reaches it. Without that flag the model has no tool that can write, whatever the prompt says. A non-boolean flag returns `400`.

Added expenses live in memory and **reset when the server restarts**. The starter array is never modified, because the store is a copy of it.

## Screenshots

Each screenshot shows the request, the HTTP status and timing, the answer, and the tool calls printed by the server. They were captured from live runs against Gemini.

| # | Scenario | Screenshot |
| --- | --- | --- |
| 1 | Total: expect INR 13,500 | [view](screenshots/01-total.png) |
| 2 | Category: expect INR 2,200 | [view](screenshots/02-category.png) |
| 3 | Highest: expect shopping | [view](screenshots/03-highest.png) |
| 4 | Remaining: expect INR 6,500 | [view](screenshots/04-remaining.png) |
| 5 | Proposed purchase: expect over budget by INR 1,500 | [view](screenshots/05-proposed-purchase.png) |
| 6 | Suggestions: expect advice grounded in the breakdown | [view](screenshots/06-suggestions.png) |
| 7 | Unknown category: expect no recorded category | [view](screenshots/07-unknown-category.png) |
| 8 | Combined: expect breakdown and budget tools | [view](screenshots/08-combined.png) |
| 9 | Empty prompt: expect 400 | [view](screenshots/09-empty-prompt.png) |
| 10 | Bonus: add without authorization; expect no change and a request to confirm | [view](screenshots/10-bonus.png) |
| 11 | Bonus: authorized add; expect the food total to become INR 2,500 | [view](screenshots/11-bonus.png) |
| 12 | Bonus: non-boolean confirmation; expect 400 | [view](screenshots/12-bonus.png) |

![Total](screenshots/01-total.png)
