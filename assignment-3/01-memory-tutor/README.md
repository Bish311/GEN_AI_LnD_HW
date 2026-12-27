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

## Live results

Run on 2026-12-27 against `nvidia/nemotron-3.5-super-vl:free`, over HTTP (this task has no page): 12 of the week's 20 live requests. The quotes are copied from the responses. Pass or fail is judged against the brief's acceptance tests. Numbers in brackets point to the pictures below.

| Scenario | Prompt | What the reply showed | Result |
| --- | --- | --- | --- |
| Stateless: state a language | "My preferred language is JavaScript." | "Got it—I'll use JavaScript for examples, explanations, and any code we work through together." (1) | Pass |
| Stateless: follow-up | "Which language do I prefer?" | "I don't have any previous conversation history to reference, so I don't know which language you prefer." (1) | Pass: no memory |
| Shared array: chat A states | "My preferred language is JavaScript." | "Got it—JavaScript it is!" (2) | Pass |
| Shared array: chat B asks | "Which language do I prefer?" | "You prefer JavaScript. You mentioned that in your previous message." (2) | Pass: shows the leak between chats |
| Map: chat A states, asks for an example | "My preferred language is JavaScript. I am a beginner. Explain closures with one small example." | "A **closure** is when a function remembers the variables from where it was created" (3) | Pass |
| Map: chat B states | "My preferred language is Python." | "Got it—Python it is!" (3) | Pass |
| Map: chat A recalls | "Which language do I prefer?" | "You prefer **JavaScript**. You mentioned that in your first message." (3) | Pass |
| Map: chat B recalls | "Which language do I prefer?" | "you said your preferred language is **Python**." (3) | Pass: nothing from chat A |
| Map: chat A follow-up | "Simplify the previous example." | "Here is an even smaller example:", then a shorter closure (4) | Pass: uses the earlier reply |
| Chat A after `DELETE` (204) | "Which language do I prefer?" | "I don’t have any previous conversation history to reference, so I can’t tell which language you prefer." (5) | Pass |
| Chat B after clearing chat A | "Which language do I prefer?" | "your preferred language is **Python**." (5) | Pass |
| Chat B after a server restart | "Which language do I prefer?" | "You haven't mentioned a preferred language yet, so I can't say which one you prefer." (6) | Pass |

The other two acceptance tests, invalid input (400) and model failure (502, history unchanged), were not part of the live run. The automated tests and the server check below cover them.

### Pictures of the requests

Drawn from the log of the live run: each card holds one logged request, its status, its time and the full reply. They are not captures of an app page. The addresses show the app's normal port, 3020; the test script ran it on another one.

**1. Stateless.**

![Two requests to the stateless route; the second reply does not know the language](screenshots/01-stateless.png)

**2. Shared array.**

![Two requests with different IDs to the shared array route; the second chat is told the first chat's language](screenshots/02-shared-array.png)

**3. Two chats in the Map.**

![Chat A and chat B state different languages, and each gets its own one back](screenshots/03-two-chats.png)

**4. A follow-up in chat A.**

![Chat A asks to simplify the previous example and gets a shorter closure](screenshots/04-follow-up.png)

**5. Chat A cleared, chat B kept.**

![A DELETE for chat A answered with 204, then chat A has no history and chat B still knows Python](screenshots/05-clear-one-chat.png)

**6. After a server restart.**

![Chat B asks for its language after a restart and has no history](screenshots/06-after-restart.png)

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

## Server check (stubbed model)

Run on the real app under both `next dev` and `next start`, against a **stubbed model**: no request reached a model provider. The stub replies with the messages it received, so these results show what the code sends and stores, not what a model would answer. Every row passed in both modes.

| Check over HTTP | Observed |
| --- | --- |
| Stateless: follow-up question | The model received 2 messages: system prompt and current prompt |
| Shared array: chat B asks after chat A | 4 messages, including chat A's prompt |
| Map: chats A and B each ask a follow-up | 4 messages each, holding only that chat's earlier turn |
| `DELETE` chat A | 204. A's next call had 2 messages. B's had 6, with its history intact |
| `DELETE` an unknown ID | 204 |
| Server restart | Map and shared array both empty: 2 messages on the next call |
| Missing ID, empty or 4,001-character prompt, invalid ID, non-JSON body (all three chat routes) | 400 with a JSON error, no model call |
| Invalid ID on `DELETE` | 400 |
| Provider error, empty reply, partial reply (Map route) | 502 with a JSON error. Nothing stored |
| Map route while the database is stopped | 200 |
