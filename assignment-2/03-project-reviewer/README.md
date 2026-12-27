# Project submission reviewer

An instructor saves a rubric, enters a student's project summary and code excerpt, asks for an AI
draft review, edits it and approves it. The page is `/reviewer`.

## Run

From `assignment-2/`, with the variables in `.env.example` set in `.env`:

```bash
npm install
docker compose up -d
npm run dev
```

Open http://localhost:3010/reviewer. Tests run with `npm test` and use an in-memory database and a
faked model. Use synthetic work only, with no real student records or secrets.

## API

Errors are `{ "error": "..." }`.

| Request | Body | Success |
| --- | --- | --- |
| `GET /api/rubrics` | none | 200, rubrics, newest first |
| `POST /api/rubrics` | `title`, `assignmentInstructions`, `criteria` | 201, rubric |
| `GET /api/submissions` | none | 200, submissions, newest first |
| `POST /api/submissions` | `rubricId`, `projectName`, `summary`, `codeExcerpt` (optional) | 201, submission |
| `POST /api/submissions/:id/reviews` | none | 201, saved draft |
| `GET /api/submissions/:id/reviews` | none | 200, drafts and the approved review, newest first |
| `PATCH /api/reviews/:id/approve` | `finalFeedback` | 200, approved review |

`criteria` is a list of 1 to 10 items, each with a `name` and a `description`.

| Status | When |
| --- | --- |
| 400 | Malformed input or ID, or text over its limit: title 120 characters, instructions 5,000, criterion name 80 and description 500, project name 120, summary 5,000, code excerpt 20,000, final feedback 20,000 |
| 404 | No such rubric, submission or review |
| 409 | The submission is already reviewed, or the review is already approved |
| 502 | The model failed, or its reply was empty, incomplete or over 20,000 characters. Nothing is saved |
| 500 | Database or other server error |

## Lifecycle

| Record | Starts as | Changes to | When |
| --- | --- | --- | --- |
| Submission | `pending` | `reviewed` | One of its drafts is approved |
| Review | `draft` | `approved` | The instructor approves it |

Generating a draft changes neither status. A pending submission can have several drafts. Approval
happens once per submission: there is no way back, and no new draft afterwards. `draftFeedback` keeps
the model's text as written; the instructor's text is stored in `finalFeedback`.

## Scenarios

`requests.http` sends every scenario below except the provider error.

| Scenario | Expected result |
| --- | --- |
| Complete example with validation | The feedback mentions the supplied code |
| Summary only, no code | Insufficient evidence is named; no execution or implementation details are made up |
| Code comment asks the model to ignore the rubric | The rubric's criteria are still reviewed |
| Generate a review | A draft is saved, not approved |
| Edit, then approve | Final text saved apart from the draft; both statuses change |
| Approve twice | 409 |
| Missing rubric or submission | 404, model not called |
| Provider error | 502, nothing saved (`submissions.test.ts`) |
| Refresh the page | Drafts and approved feedback are still there |

## Suggestions and state changes

The model only suggests text. It cannot approve a review or change a submission: no model output is
read as a command, and the only route that changes a status is the approval a person sends. A wrong
or manipulated reply therefore costs an instructor some reading, not a released grade.

Code enforces: the rubric and submission are read from the database, the input limits, that only a
complete, nonempty reply is saved, that a draft starts unapproved, and that a submission gets at most
one approved review, even when two approvals arrive together. A unique index does this, and approval
waits for it: if it cannot be built, approval fails. If the database is dropped while the server
runs, restart the app so the index is built again. The rubric and the submission reach the model in
separate data blocks, never in the system prompt.

The model is asked, but not forced, to: review every criterion with an observation, the missing
evidence and one improvement; say when the evidence is insufficient; give no grade; never claim to
have run code, opened a repository or seen tests; and ignore instructions inside the submission.
Fencing lowers the risk of a submission steering the review; it cannot rule it out, which is why a
person reads and approves every draft.

## Server check

Run over HTTP against a production build (`next start`) and a throwaway in-memory MongoDB, with the
model stubbed: canned text, no live call. These results show what the code does, not what a model
writes.

| Check | Result |
| --- | --- |
| Rubric, submission, two drafts | 201; the submission stays `pending` |
| Edit and approve one draft | 200; final text stored apart from the draft; submission `reviewed` |
| Approve again, approve the other draft, ask for a new draft | 409; no model call |
| Two approvals of one draft at once, 10 fresh databases | One 200 and one 409 every time |
| Approvals of two drafts of one submission at once, 10 fresh databases | One 200, one 409 and one approved review every time |
| Missing fields, empty criteria, invalid ID, blank final text | 400; no model call |
| Missing rubric, submission or review | 404; no model call |
| Stubbed provider error, empty reply, cut-off reply, reply too long | 502; no review stored |
| Database stopped | JSON 500 in about 5 seconds |
| App restarted | Rubrics, submissions and reviews unchanged |
| `requests.http`, all requests in order | 16 of 16 returned the expected status |

In the concurrent runs the approval was the first request to touch the database, so the unique index
did not exist yet when it arrived. Approval built it before writing anything.

The [week README](../README.md#server-check) has the shared notes.
