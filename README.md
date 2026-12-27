# Gen AI L&D — Assignments

Solutions for the AI Engineering course, one folder per week. Every project follows the same approach: **deterministic code owns the facts, and the language model owns the language.**

| Week | Folder | Built | Status |
| --- | --- | --- | --- |
| 1 | [assignment-1](assignment-1/README.md) | 6 Express backends: Gemini SDK, LangChain, Tavily, custom tools, multi-tool agents | Done: 88 tests, 54 live screenshots |
| 2 | [assignment-2](assignment-2/README.md) | Next.js study workspace: study plans, interview practice and project reviews, saved in MongoDB | Done: 240 tests, 12 live requests, 17 screenshots |
| 3 | [assignment-3](assignment-3/README.md) | Next.js coding tutor: no memory, memory in RAM, then memory in MongoDB | Done: 151 tests, 20 live requests, 11 screenshots |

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

## Week 2 at a glance

| | Assignment | Core idea |
| --- | --- | --- |
| 01 | [Study plan](assignment-2/01-study-plan/README.md) | A plan is a draft until you confirm it, and a draft for an edited goal is refused |
| 02 | [Interview preparation](assignment-2/02-interview-prep/README.md) | Questions follow the saved profile, and "mark me correct" does not change the feedback |
| 03 | [Project reviewer](assignment-2/03-project-reviewer/README.md) | The model drafts, a person edits and approves, and both texts are kept |

![A React study plan preview marked as a draft that is not saved](assignment-2/01-study-plan/screenshots/01-draft-preview.png)

## Week 3 at a glance

| | Assignment | Core idea |
| --- | --- | --- |
| 01 | [Memory tutor](assignment-3/01-memory-tutor/README.md) | The model remembers nothing: the app sends the earlier messages again |
| 02 | [Multi-chat](assignment-3/02-multi-chat/README.md) | Each chat has its own ID, and a late reply lands in the chat that asked |
| 03 | [Persistent history](assignment-3/03-persistent-history/README.md) | Conversations are stored in MongoDB and survive a server restart |

![A chat about event delegation that continues after switching to another chat and back](assignment-3/02-multi-chat/screenshots/06-chat-a-follow-up.png)

## Stack

**Week 1:** Node.js 22 · Express 5 · `@google/genai` · LangChain (`createAgent`, `@langchain/google`) · Tavily · Zod · `node:test`

**Weeks 2 and 3:** Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · shadcn/ui · LangChain with OpenRouter (`@langchain/openrouter`) · MongoDB 8 with Mongoose · Vitest

## Getting started

Week 1:

```bash
cd assignment-1
npm install
cp .env.example .env   # add GEMINI_API_KEY and TAVILY_API_KEY
npm test
npm run a1             # through a6
```

Weeks 2 and 3 each need Docker for MongoDB and an OpenRouter key. The tests need neither.

```bash
cd assignment-2        # or assignment-3
npm install
cp .env.example .env   # add OPENROUTER_API_KEY
npm test
docker compose up -d
npm run seed           # assignment-2 only
npm run dev            # http://localhost:3010, or 3020 for assignment-3
```

Secrets stay in `.env`, which git ignores. Only `.env.example` with placeholder values is committed.
