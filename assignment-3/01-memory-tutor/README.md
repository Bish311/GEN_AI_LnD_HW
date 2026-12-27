# Memory-enabled coding tutor

A language model remembers nothing between calls. This task shows that, then adds memory in the application: a history for each conversation, sent with every new prompt.

## The three stages

| Stage | Route | What the model receives | What it shows |
| --- | --- | --- | --- |
| Stateless | `POST /api/tutor/stateless` | System prompt and current prompt | A follow-up question has nothing to refer to |
| Shared array | `POST /api/tutor/shared-array` | System prompt, one array shared by every chat, current prompt | Text from one chat reaches another |
| Map | `POST /api/tutor/chat` | System prompt, this conversation's history, current prompt | Follow-ups work and chats stay apart |

The first two routes exist to compare. Use synthetic data with the shared array, because every caller can read it through the model. It has no clear endpoint; a restart empties it.

Code: `src/features/tutor/` holds the prompt, input checks and both memory modules. The route files under `src/app/api/tutor/` only connect them to the model call.

## API

All three chat routes take the same body and answer the same way.

```
POST /api/tutor/chat
{ "conversationId": "chat-1", "prompt": "Explain closures with a small example." }

200 { "conversationId": "chat-1", "response": "..." }
```

```
DELETE /api/tutor/conversations/chat-1

204 (empty body)
```

- `conversationId`: 1 to 100 letters, digits, hyphens or underscores.
- `prompt`: a string that is not blank, at most 4,000 characters after trimming.
- `400 { "error": "..." }`: invalid body, ID or prompt. The model is not called.
- `502 { "error": "..." }`: the provider failed, took over 90 seconds, or returned an empty or partial reply. Nothing is stored.
- `500 { "error": "..." }`: any other server fault, such as a missing setting.
- `DELETE` clears only the Map history. An unknown ID also gives 204.

## Run it

From `assignment-3/`:

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `OPENROUTER_API_KEY`. The tutor does not need MongoDB.
3. `npm run dev`, which serves port 3020.
4. Send the requests in [requests.http](requests.http). Each chat request is a real model call.

`npm test` and `npm run trace` use a fake model and need no key.

## Scenarios

The "code" column is what the application guarantees. What the model says is not guaranteed.

| Scenario | Expected result (code) | Expected reply (model) |
| --- | --- | --- |
| Stateless: state a language, then ask which it was | Second call holds no history | Says it does not know |
| Shared array: chat A states a language, chat B asks | Chat B's call holds chat A's turn | May repeat chat A's language |
| Chat A states JavaScript, then asks which language | Call holds A's earlier turn | JavaScript |
| Chat B states Python, then asks which language | Call holds B's turn and nothing from A | Python |
| Ask to simplify the previous example | Call holds the previous assistant reply | A simpler form of that example |
| `DELETE` chat A, then use chat A again | 204, then a call with no history | Does not know earlier facts |
| Chat B after clearing chat A | B's history is unchanged | Still knows Python |
| Restart the server | Every history is gone | Does not know earlier facts |
| Missing ID or empty prompt | 400, no model call | None |
| Model failure | 502, history unchanged | None |

Automated tests cover these code results, except the restart, which follows from the history living only in process memory.

## Trace

`npm run trace` runs the real message builder and memory modules with a fake model, and prints what the model would receive.

```
Stateless: chat-a, turn one
Message count: 2
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is JavaScript.

Stateless: chat-a, turn two
Message count: 2
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      Which language do I prefer?

Shared array: chat-a, turn one
Message count: 2
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is JavaScript.

Shared array: turn two comes from chat-b, after chat-a
Message count: 4
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is JavaScript.
  assistant (fake reply to "My preferred language is JavaScript.")
  user      Which language do I prefer?

Map: chat-a, turn one
Message count: 2
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is JavaScript.

Map: chat-b, turn one
Message count: 2
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is Python.

Map: chat-a, turn two, after chat-b has also spoken
Message count: 4
  system    You are a patient coding tutor. Use the conversation history when it is there. When something is not in the history, say so instead of guessing.
  user      My preferred language is JavaScript.
  assistant (fake reply to "My preferred language is JavaScript.")
  user      Which language do I prefer?
```

## What the model does and what the code does

The code validates input, picks the history by ID, orders the messages (system, history, current prompt), calls the model, and stores the prompt and reply together only after a usable reply. The model only reads the messages it is given and writes the next one. "Memory" is the application sending earlier messages again.

## Limits

**An ID is not authentication.** The ID only chooses which history to use. Anyone who knows or guesses it can continue that chat, ask the model to repeat it, or delete it. Real use needs a signed-in user and a check that the user owns the conversation.

**A restart loses everything.** The Map lives in the server process. Nothing is written to disk or a database, and two server instances would each hold a different Map.

**History grows without limit.** Each turn adds two messages and all of them are sent again. Memory use, cost and latency rise until the model's context limit is reached. A real service would trim or summarise old turns, cap the number of conversations and expire idle ones.

**Requests for one ID should run one at a time.** Two overlapping prompts do not see each other, and a reply that arrives after a `DELETE` stores its turn in a new history.

## Live evidence

Replies from a real model will be added later.
