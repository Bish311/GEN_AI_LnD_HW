# Assignment 1 — Week 1 AI Backends

Six Express backends from the week 1 brief, one folder each. They share one `package.json` and a small `shared/` module.

| # | Folder | Endpoint | Port | Concept |
| --- | --- | --- | --- | --- |
| 01 | [01-customer-support](01-customer-support/README.md) | `POST /support/reply` | 3001 | Native Gemini SDK |
| 02 | [02-interview-evaluator](02-interview-evaluator/README.md) | `POST /interview/evaluate` | 3002 | LangChain `invoke` |
| 03 | [03-career-research](03-career-research/README.md) | `POST /career/analyze` | 3003 | Agent + Tavily search |
| 04 | [04-university-helpdesk](04-university-helpdesk/README.md) | `POST /helpdesk/chat` | 3004 | One custom tool |
| 05 | [05-expense-assistant](05-expense-assistant/README.md) | `POST /expenses/chat` | 3005 | Four deterministic tools |
| 06 | [06-shopping-advisor](06-shopping-advisor/README.md) | `POST /shopping/chat` | 3006 | Custom tools + Tavily |

## Setup

Requires Node.js 22 or newer.

```bash
npm install
cp .env.example .env
```

Fill in `.env`:

| Variable | Needed by | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | all | From Google AI Studio |
| `GEMINI_MODEL` | all | Defaults to `gemini-4-hydrogen` |
| `GEMINI_THINKING_LEVEL` | all | Defaults to `low` |
| `TAVILY_API_KEY` | 03, 06 | From tavily.com |

## Run

```bash
npm run a1   # through a6
```

Each folder has a `requests.http` file. It works with the VS Code REST Client and the JetBrains HTTP client.

## Test

```bash
npm test
```

The tests replace Gemini and Tavily with in-process fakes, so they need no keys and make no network calls. They cover validation, error codes, prompt structure and every deterministic tool.

## Conventions

- `400`: invalid input. It is rejected before any model call.
- `502`: the model or search call failed, or the answer was empty.
- `200`: `{ "response": "<text>" }`. Agent internals are never returned.
- Agents print each tool call to the terminal as `[tool] <name> <args>`.
