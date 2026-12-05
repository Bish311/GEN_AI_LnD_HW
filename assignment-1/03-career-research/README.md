# 03 — AI Career Research Assistant

A LangChain `createAgent()` agent that uses Tavily Search to research current job requirements. It compares them with the student's skills and returns a learning roadmap.

## Run

```bash
npm run a3   # from assignment-1/, listens on port 3003; needs GEMINI_API_KEY and TAVILY_API_KEY
```

## Endpoint

`POST /career/analyze`

```json
{
  "targetRole": "Backend Developer",
  "currentSkills": ["JavaScript", "Node.js", "Express", "MongoDB"],
  "experienceLevel": "Fresher",
  "location": "India",
  "weeksAvailable": 4
}
```

| Field | Rule |
| --- | --- |
| `targetRole`, `experienceLevel`, `location` | non-empty strings |
| `currentSkills` | array of non-empty strings; `[]` means a beginner |
| `weeksAvailable` | optional (bonus), an integer from 1 to 12, default 4 |

| Status | Body |
| --- | --- |
| 200 | `{ "response": "1. Current market requirements ... 6. Sources ..." }` |
| 400 | `{ "error": "..." }`, returned before any model or search call |
| 502 | the search or model failed, or no successful search ran (see below) |

The response has six sections: market requirements from search, existing strengths, gaps and priorities, a week-by-week roadmap, project ideas, and the source URLs actually retrieved.

## Grounding guard

The system prompt tells the agent to search before it makes any market claim, to cite only retrieved URLs, and to say when the evidence is thin. A model can still skip the tool, so `app.js` also checks the agent's message trace. If no `tavily_search` call returned real results, the API sends `502` instead of an answer with no evidence. A Tavily error, such as a bad key, counts as no evidence.

Every search the agent runs is printed to the terminal:

```
[tool] tavily_search {"query":"backend developer job requirements India 2026"}
```

## Simulating a search failure

Set `TAVILY_API_KEY=invalid` in `.env`, restart, and send any valid request. Expected result: `502` with a message saying no search evidence was retrieved.

## Manual tests

`requests.http` covers backend, frontend, AI engineer with no skills, a different location, the `weeksAvailable` bonus, and two 400 cases. Open a sample of the returned URLs to check that they support the claims.

## Screenshots

Each screenshot shows the request, the HTTP status and timing, the answer, and the tool calls printed by the server. They were captured from live runs against Gemini and Tavily.

| # | Scenario | Screenshot |
| --- | --- | --- |
| 1 | Backend role with Node.js skills: expect a backend roadmap | [view](screenshots/01-backend-role-with-node-js-skills.png) |
| 2 | Frontend role with React skills: expect a frontend roadmap | [view](screenshots/02-frontend-role-with-react-skills.png) |
| 3 | AI Engineer with no AI skills: expect a beginner-friendly plan | [view](screenshots/03-ai-engineer-with-no-ai-skills.png) |
| 4 | Different location: expect location-relevant research | [view](screenshots/04-different-location.png) |
| 5 | Bonus: weeksAvailable adapts the roadmap | [view](screenshots/05-bonus.png) |
| 6 | Missing target role: expect 400 | [view](screenshots/06-missing-target-role.png) |
| 7 | currentSkills not an array: expect 400 | [view](screenshots/07-currentskills-not-an-array.png) |

![Backend role with Node.js skills](screenshots/01-backend-role-with-node-js-skills.png)
