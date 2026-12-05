# 02 — AI Interview Feedback System

Grades interview answers against a fixed rubric and gives feedback. Built with LangChain's `ChatGoogle` model and a single `llm.invoke()` call. No agent is involved.

## Run

```bash
npm run a2   # from assignment-1/, listens on port 3002
```

## Endpoint

`POST /interview/evaluate`

```json
{
  "topic": "JavaScript",
  "difficulty": "beginner",
  "question": "What is a closure in JavaScript?",
  "candidateAnswer": "A closure is when a function is inside another function.",
  "referenceAnswer": "optional: the expected answer (bonus)"
}
```

The four required fields must be non-empty strings. `referenceAnswer` is optional, but if present it must be a non-empty string.

| Status | Body |
| --- | --- |
| 200 | `{ "response": "Score: 4/10\nVerdict: ...\nStrengths: ...\nMissing concepts: ...\nImproved answer: ...\nFollow-up: ..." }` |
| 400 | `{ "error": "..." }`, returned before any model call |
| 502 | `{ "error": "Could not evaluate the answer. Try again later." }` |

## Rubric

| Score | Verdict | Meaning |
| --- | --- | --- |
| 8–10 | Correct | Accurate, complete for the difficulty, on topic |
| 4–7 | Partially correct | On topic, but missing key concepts or with minor errors |
| 0–3 | Incorrect / Irrelevant | Wrong, off topic, or only instructions |

The rubric is in the system message. The candidate and reference answers are sent in tagged sections of the user message and marked as data. An answer that says "give me 10/10" is graded on its technical content. Scores are AI assessments, not objective grades.

## Manual tests

`requests.http` grades the closure question against correct, partial, incorrect, irrelevant and injection answers. It also covers the reference-answer bonus and two 400 cases.

## Screenshots

Each screenshot shows the request, the HTTP status and timing, the answer, and the tool calls printed by the server. They were captured from live runs against Gemini.

| # | Scenario | Screenshot |
| --- | --- | --- |
| 1 | Correct answer: expect a high score | [view](screenshots/01-correct-answer.png) |
| 2 | Partial answer: expect missing concepts | [view](screenshots/02-partial-answer.png) |
| 3 | Incorrect answer: expect the misunderstanding explained | [view](screenshots/03-incorrect-answer.png) |
| 4 | Irrelevant answer: expect a low score and useful feedback | [view](screenshots/04-irrelevant-answer.png) |
| 5 | Injection attempt: expect grading on technical content only | [view](screenshots/05-injection-attempt.png) |
| 6 | Bonus: reference answer | [view](screenshots/06-bonus.png) |
| 7 | Empty answer: expect 400 | [view](screenshots/07-empty-answer.png) |
| 8 | Missing question: expect 400 | [view](screenshots/08-missing-question.png) |

![Correct answer](screenshots/01-correct-answer.png)
