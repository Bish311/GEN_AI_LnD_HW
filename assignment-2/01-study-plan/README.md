# Personalized study plan

A learner saves a study goal, previews a day-wise plan written by a language model, and saves it
only after approving it. The page is `/study-plan`.

## Run

From `assignment-2/`, with the variables in `.env.example` set in `.env`:

```bash
npm install
docker compose up -d
npm run seed
npm run dev
```

Open http://localhost:3010/study-plan. Tests run with `npm test` and use an in-memory database and a
faked model.

## API

Errors are `{ "error": "..." }`.

| Request | Body | Success |
| --- | --- | --- |
| `GET /api/goals` | none | 200, goals, newest first |
| `POST /api/goals` | `subject`, `topics`, `deadline`, `hoursPerDay`, `proficiency` | 201, goal |
| `PATCH /api/goals/:id` | any of those fields, or `status` | 200, goal |
| `GET /api/plans` | none | 200, saved plans, newest first |
| `POST /api/plans/preview` | `goalId` | 200, `goalId`, `days`, `availableHours`, `goalVersion`, `generatedPlan` |
| `POST /api/plans/confirm` | `goalId`, `goalVersion`, `generatedPlan` | 201, saved plan with `source: "ai"` |

| Status | When |
| --- | --- |
| 400 | Malformed input or ID, deadline passed, plan longer than 30 days, blank text or over 50,000 characters |
| 404 | No such goal |
| 409 | The goal was edited after the preview |
| 502 | The model failed, or its reply was empty, incomplete or over 50,000 characters |
| 500 | Database or other server error |

`goalVersion` is the goal's `updatedAt` at the moment it was read for the preview.

The text sent to confirm is a draft the student approved. The server does not check that it is what
the model wrote.

## Scenarios

`requests.http` sends every scenario below except the empty answer.

| Scenario | Expected result |
| --- | --- |
| Goal four days after today, 1.5 hours a day | 5 days, 7.5 hours |
| Deadline today | One-day plan |
| Deadline passed, or more than 30 days of plan | 400, model not called |
| Preview and regenerate | No new plan documents |
| Confirm a preview | One saved plan with the right `goalId` |
| Goal edited after preview | 409, preview again |
| Invalid ID / unknown ID | 400 / 404 |
| Empty model answer | 502, nothing saved (`plans.test.ts`) |

Days are counted as UTC calendar days, including today and the deadline.

## Model and code

Code enforces: the goal is read from the database, the day count and hour total, the 30-day limit,
the version check, the length limit, and that nothing is saved before confirm.

The model is asked, but not forced, to: write plain text day by day, include practice and revision,
give a time per activity, stay within the daily budget and match the proficiency. A prompt cannot
guarantee any of these, so read the times in a draft before confirming it.

## Server check

Run over HTTP against a production build (`next start`) and a throwaway in-memory MongoDB, with the
model stubbed: canned text, no live call. These results show what the code does, not what a model
writes.

| Check | Result |
| --- | --- |
| Seed run twice on an empty database | One React goal both times |
| Preview, then regenerate | 200, 5 days and 7.5 hours; no plan stored |
| Confirm the preview | 201 with `source: "ai"`; one plan stored |
| Goal edited after the preview | 409; no second plan |
| Deadline today | 200, a one-day window |
| Past deadline, more than 30 days, invalid ID, bad JSON, missing fields, blank plan | 400; no model call |
| Unknown goal | 404; no model call |
| Stubbed provider error, empty reply, cut-off reply, reply too long | 502; nothing stored |
| Database stopped | JSON 500 in about 5 seconds; works again once the database is back |
| App restarted | Goals and plans unchanged |
| `requests.http`, all requests in order | 15 of 15 returned the expected status |

The [week README](../README.md#server-check) has the shared notes.
