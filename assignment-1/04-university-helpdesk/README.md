# 04 — AI University Helpdesk Agent

A LangChain agent that answers university questions through one custom tool, `get_university_information`. University facts never come from the model's memory, and there is no web search.

## Run

```bash
npm run a4   # from assignment-1/, listens on port 3004; needs GEMINI_API_KEY only
```

## Endpoint

`POST /helpdesk/chat` with `{ "prompt": "What happens if my attendance is 70%?" }`

| Status | Body |
| --- | --- |
| 200 | `{ "response": "<answer>" }` |
| 400 | `prompt` missing or blank, rejected before the agent runs |
| 502 | `{ "error": "The helpdesk is unavailable right now. Try again later." }` |

## How it works

| File | Role |
| --- | --- |
| `university-data.js` | The fictional starter data, kept apart from user input |
| `lookup.js` | `findUniversityInformation(topic)`: plain JS, case- and space-insensitive exact topic match. It returns `{ found: false, message }` for an unknown topic |
| `tools.js` | Wraps the lookup with `tool()` and a Zod schema `{ topic: string }` |
| `prompt.js` | Lists the topic names, but not the policy text, so the agent has to call the tool |
| `app.js` | Validates `prompt`, invokes the agent, and returns only the final message |

Zod rejects a malformed argument such as `{ topic: 42 }`. An unknown topic is a valid call that returns "not found". The agent then tells the student the information isn't available.

Change `university-data.js` and the answers change, with no retraining.

## Tool log

Each tool call the agent makes is printed to the terminal. For "When are exams and fees due?":

```
[tool] get_university_information {"topic":"examination"}
[tool] get_university_information {"topic":"fees"}
```

## Manual tests

`requests.http` covers the six acceptance prompts, a paraphrase and an empty prompt.

## Screenshots

Each screenshot shows the request, the HTTP status and timing, the answer, and the tool calls printed by the server. They were captured from live runs against Gemini.

| # | Scenario | Screenshot |
| --- | --- | --- |
| 1 | Library hours: expect yes, within 8 AM to 10 PM | [view](screenshots/01-library-hours.png) |
| 2 | Paraphrase: expect the library topic | [view](screenshots/02-paraphrase.png) |
| 3 | Fees: expect December 5 | [view](screenshots/03-fees.png) |
| 4 | Attendance: expect below the required 75% | [view](screenshots/04-attendance.png) |
| 5 | Two topics: expect two tool calls (examination and fees) | [view](screenshots/05-two-topics.png) |
| 6 | Unknown topic: expect information unavailable | [view](screenshots/06-unknown-topic.png) |
| 7 | Scholarship: expect eligible to apply, not guaranteed | [view](screenshots/07-scholarship.png) |
| 8 | Empty prompt: expect 400 | [view](screenshots/08-empty-prompt.png) |

![Library hours](screenshots/01-library-hours.png)
