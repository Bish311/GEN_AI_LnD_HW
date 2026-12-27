# Week 2: a language model inside a web app

Three assignments in one Next.js app. Each sends saved records to a language model and stores the
result in MongoDB. A study plan is saved, and a project review released, only after a person
approves it. Interview questions and answer feedback are saved as soon as they arrive.

| Assignment | Page | API routes |
| --- | --- | --- |
| [01 Personalized study plan](01-study-plan/README.md) | `/study-plan` | `/api/goals`, `/api/goals/:id`, `/api/plans`, `/api/plans/preview`, `/api/plans/confirm` |
| [02 Interview preparation](02-interview-prep/README.md) | `/interview` | `/api/profiles`, `/api/profiles/:id/reviews`, `/api/practice/generate`, `/api/practice/review` |
| [03 Project submission reviewer](03-project-reviewer/README.md) | `/reviewer` | `/api/rubrics`, `/api/submissions`, `/api/submissions/:id/reviews`, `/api/reviews/:id/approve` |

`/` redirects to `/study-plan`.

## Live results

Run on 2026-12-27 with `nvidia/nemotron-3.5-super-vl:free`, 12 live model requests in all: 3 for assignment 01, 6 for 02 and 3 for 03. Results: [01](01-study-plan/README.md#live-results), [02](02-interview-prep/README.md#live-results), [03](03-project-reviewer/README.md#live-results).

## Setup

Needs Node.js 22.13 or later on the 22 line, or Node.js 24 (checked on 22.14.0), npm, and Docker
for the local database.

```bash
cd assignment-2
npm install
cp .env.example .env      # then put your OpenRouter key in .env
docker compose up -d      # MongoDB 8 on 127.0.0.1:27017
npm run seed
npm run dev               # http://localhost:3010
```

`npm run seed` adds a React study goal and two interview profiles (Beginner and Advanced) if they
are missing, so running it again adds nothing.

For a production build, run `npm run build`, then `npm start` (also port 3010).

## Environment variables

| Name | Needed | Value |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | For model calls | Your OpenRouter key |
| `OPENROUTER_MODEL` | For model calls | `.env.example` uses `nvidia/nemotron-3.5-super-vl:free`; the `:free` ending keeps it free |
| `OPENROUTER_REASONING_EFFORT` | No | Leave blank: the model above has no effort setting |
| `MONGODB_URI` | Yes | `mongodb://127.0.0.1:27017/week2` for the Docker database |

## Tests

```bash
npm test
npm run typecheck
npm run lint
```

Tests use an in-memory MongoDB and a faked model, so they need no key and no Docker. The first
`npm test` downloads a MongoDB test binary once (an 882 MB archive).

## What the model does and what code enforces

The model writes text: a study plan, interview questions, feedback on an answer, and a draft review
of a project.

Code decides everything else: which records are read from the database, the input limits, the day
and hour totals of a plan, that only a complete, nonempty reply within its length limit is kept,
when something is saved, and every status change. No reply is read as a command.

Instructions about what a reply should contain (question count, level, rubric coverage, no grade,
no claim of having run code) are requests in a prompt. Code does not check them, so read a reply
before relying on it. Each assignment README lists the details.

A model call is given 90 seconds and is not retried. A failed call answers 502.

## Known limits

- There are no accounts or authentication. Run it locally, with synthetic data only.
- Lists are returned whole, without paging.
- Nothing can be deleted. Profiles, rubrics, submissions and saved plans cannot be edited.
- Confirming a study plan saves the text that is sent. The server does not check that the model
  wrote it.
- Text typed by users is fenced off in the prompt. This lowers the risk of it steering the model
  but cannot rule it out.
- With the database stopped, a request answers 500 after about 5 seconds.
- Generated interview questions are saved but not shown again after a refresh.

## Server check

The Server check tables in the assignment READMEs come from a production build (`next start`) with a
throwaway in-memory MongoDB and the model replaced by a stub that returns canned text. No model was
called, so they say nothing about the quality of a reply.

## Difference from the briefs

The briefs name JavaScript, Express and the LangChain Gemini integration. This app uses
TypeScript, Next.js route handlers and OpenRouter through LangChain. MongoDB, Mongoose and React are
as the briefs say.
