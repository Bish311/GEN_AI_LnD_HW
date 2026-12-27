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

## Live results

Run on 2026-12-27 against `nvidia/nemotron-3.5-super-vl:free`: 3 of the week's 12 live model requests. A test script created and edited the goals over HTTP, and clicked "Preview plan" and "Confirm and save" on the real page. Quotes are copied from the responses. Pass or fail is judged against the brief's acceptance tests. Numbers in brackets point to the screenshots below.

| Scenario | Input | What the response showed | Result |
| --- | --- | --- | --- |
| Goal four days after today, 1.5 hours a day | React: Hooks, Routing, Redux; Beginner; due 2026-12-31 | 5 days and 7.5 hours (counted by code). The plan has "Day 1" to "Day 5", with lines such as "Activity 2: Code along - build a simple counter component using useState (35 minutes)" and a last day on "Integration and full revision" (1) | Pass |
| Preview again before confirming | The same goal, in a second browser tab | A different draft, such as "Activity 2 (40 minutes): Practice building a global counter using Redux Toolkit". The list of saved plans was still empty | Pass |
| Confirm a preview | The second draft | 201 with `source: "ai"` and the React goal's `goalId`. One plan saved (2) | Pass |
| Goal edited after preview | Hours a day changed to 2, then the first tab's old draft confirmed | 409, "Goal changed. Preview again." (3) | Pass |
| Deadline today | React recap: Hooks; due 2026-12-27 | 1 day. Five tasks and "Total: 90 minutes" (4) | Pass, but the model wrote the whole plan twice |

Confirming and editing call no model. Not run live: a past deadline or more than 30 days (400), an invalid or unknown ID (400, 404) and an empty model answer (502). The tests and the server check below cover them with a stubbed model.

The one-day reply holds the same plan two times in a row, joined at "Total: 90 minutesDay 1". The app shows a reply as it came and does not look for repeats, so this is something to catch when reading a draft. Regenerating asks for a new one.

### Time budget

The minutes of every task line in the three real plans, added up separately from the model's own total lines.

| Plan | Day 1 | Day 2 | Day 3 | Day 4 | Day 5 | Sum | Budget |
| --- | --- | --- | --- | --- | --- | --- | --- |
| First preview | 90 | 90 | 90 | 90 | 90 | 450 minutes | 7.5 hours |
| Second preview, then saved | 90 | 90 | 90 | 90 | 90 | 450 minutes | 7.5 hours |
| Deadline today, one copy of the repeated plan | 90 | | | | | 90 minutes | 1.5 hours |

### Screenshots

Full-page captures from the live run.

**1. A preview, not saved.**

![Draft, not saved: 5 days, 7.5 hours available, with the tasks and totals of all five days](screenshots/01-draft-preview.png)

**2. The saved plan.**

![The saved plan AI Study Plan: React, opened, with timed tasks for all five days](screenshots/02-saved-plan.png)

**3. Confirming after the goal changed.** This is the first tab. It loaded before the second tab saved its plan, so its list is still empty.

![The message Goal changed. Preview again. under the Preview plan button, with the goal now at 2 hours a day](screenshots/03-goal-changed.png)

**4. A one-day plan, which the model wrote twice.**

![A draft for React recap: 1 day, 1.5 hours available, with the same five tasks and 90 minute total shown two times](screenshots/04-one-day-plan.png)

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
