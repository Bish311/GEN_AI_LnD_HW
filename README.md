# Gen AI L&D — Assignments

Backend solutions for the AI Engineering course, one folder per week. Every project follows the same approach: **deterministic code owns the facts, and the language model owns the language.**

| Week | Folder | Built | Status |
| --- | --- | --- | --- |
| 1 | [assignment-1](assignment-1/README.md) | 6 Express backends: Gemini SDK, LangChain, Tavily, custom tools, multi-tool agents | Done: 88 tests, 54 live screenshots |
| 2 | `assignment-2` | — | Not started |
| 3 | `assignment-3` | — | Not started |

![University helpdesk answering a question that needs two topics, with two tool calls](assignment-1/04-university-helpdesk/screenshots/05-two-topics.png)

## Week 1 at a glance

| | Assignment | Core idea |
| --- | --- | --- |
| 01 | Customer Support | Replies stay within written policy, and complaints cannot override it |
| 02 | Interview Evaluator | Fixed-format rubric grading that ignores "give me 10/10" |
| 03 | Career Research | Web-researched roadmaps; returns no answer without search evidence |
| 04 | University Helpdesk | Facts come from a custom tool, never from model memory |
| 05 | Expense Assistant | Every total is computed in JavaScript, and writes need explicit permission |
| 06 | Shopping Advisor | Store catalogue and web prices kept separate, with links |

## Stack

Node.js 22 · Express 5 · `@google/genai` · LangChain (`createAgent`, `@langchain/google`) · Tavily · Zod · `node:test`

## Getting started

```bash
cd assignment-1
npm install
cp .env.example .env   # add GEMINI_API_KEY and TAVILY_API_KEY
npm test
npm run a1             # through a6
```

Secrets stay in `.env`, which git ignores. Only `.env.example` with placeholder values is committed.
