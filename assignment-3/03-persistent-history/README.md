# Persistent conversation history

The tutor's Map memory is lost when the server restarts. This task stores each conversation in MongoDB, so a chat can continue after a restart and be read back by its ID.

The Map route from [the memory tutor](../01-memory-tutor/README.md) is still there for comparison. It and this route do not share history.

## Collections

| Collection | Fields |
| --- | --- |
| `conversations` | `_id` (the conversation ID, a string), `title` (first 100 characters of the first prompt), `createdAt`, `updatedAt` |
| `messages` | `_id` (ObjectId), `conversationId` (string), `role` (`user` or `assistant`), `content`, `createdAt`, `updatedAt` |

`messages` has a compound index on `{ conversationId: 1, createdAt: 1, _id: 1 }`, which serves both the filter and the sort of a history read. `conversationId` is a reference by convention only: MongoDB does not enforce it.

Code: the models and every query are in `src/features/history/`. The route files under `src/app/api/` validate input and connect those to the model call.

## API

```
POST /api/ai/chat
{ "conversationId": "chat-1", "prompt": "Explain closures with a small example." }

200 { "conversationId": "chat-1", "response": "..." }
```

```
GET /api/conversations

200 [ { "id": "chat-1", "title": "Explain closures with a small example.", "updatedAt": "2026-01-01T10:00:00.000Z" } ]
```

The list is ordered by latest activity first.

```
GET /api/conversations/chat-1/messages

200 { "conversationId": "chat-1", "messages": [ { "role": "user", "content": "..." }, { "role": "assistant", "content": "..." } ] }
```

Messages are ordered by `createdAt`, which the app server's clock sets, then by `_id` when two share a timestamp. That is the order of the turns on one server, but not strictly the order the writes reached the database. Several servers with different clocks could reorder or interleave turns.

- `conversationId`: 1 to 100 letters, digits, hyphens or underscores.
- `prompt`: a string that is not blank, at most 4,000 characters after trimming.
- `400 { "error": "..." }`: invalid body, ID or prompt. The model is not called.
- `404 { "error": "..." }`: no conversation has this ID (messages route).
- `502 { "error": "..." }`: the provider failed, took over 90 seconds, or returned an empty or partial reply. Nothing is stored.
- `500 { "error": "..." }`: the database or another part of the server failed.

The two `GET` routes never call the model.

## The screen

`/history` ("Saved history" in the navigation) is the chat screen from [the multi-chat tutor](../02-multi-chat/README.md), backed by the database.

- The saved chats load when the page opens. A chat's messages load when you first select it, and sending waits until they have.
- A failed list load or message load shows an error with Retry where it happened.
- A new chat appears in the list at once, marked "Not saved". It is saved after its first successful reply.
- A reopened chat keeps its saved title. A chat left empty by a failed write opens empty and can be continued.
- The list is ordered by latest activity when the page loads. It does not reorder while the page is open.
- Unsent text is not saved.

The page shows that the chats are stored locally and that a conversation ID is not a login. `/chats` still uses the Map route and forgets its chats on refresh.

`src/features/chats/chat-state.test.ts` covers the state rules. Refresh, slow and failed loads, switching during a load and keyboard use were checked in a browser with intercepted responses, so no model or database was called.

## From records to model messages

On each `POST` the server, in this order:

1. Validates the body.
2. Connects to the database. If this fails, the model is not called.
3. Finds the messages whose `conversationId` matches, sorted by `createdAt` then `_id`, as plain objects.
4. Keeps only `role` and `content` from each.
5. Sends the system prompt, those messages and the current prompt to the model.
6. After a usable reply, stores the turn and only then answers.

The title is set by an insert-only update (`$setOnInsert`), so later turns move `updatedAt` but keep the first title. The cut never splits an emoji or other combined character.

## When a write fails midway

A turn is written in two steps: the conversation is created or touched, then the prompt and the reply are inserted. The two steps are not one transaction, so a failure between them is possible.

| What fails | What is left | What the client sees |
| --- | --- | --- |
| The conversation update | Nothing new | 500 |
| The message insert, first turn | A conversation with no messages. It is listed, and its messages route gives 200 with an empty list | 500 |
| The message insert, later turn | Old messages only, but `updatedAt` has moved | 500 |
| The insert stops between the two messages | The prompt without its reply. It is sent to the model as history on the next turn | 500 |

In every case the reply is discarded and the model call is already paid for. Nothing reports success. Sending the prompt again is safe in the first three rows; in the last, the history then holds that prompt twice. If a first turn's message insert fails and you then send an edited prompt, the screen titles the chat with the edited prompt, while the database keeps the first one.

## Run it

From `assignment-3/`:

1. `npm install`
2. `docker compose up -d` starts MongoDB on `127.0.0.1:27018`.
3. Copy `.env.example` to `.env.local`, set `OPENROUTER_API_KEY`, and check that `MONGODB_URI` points at that database.
4. `npm run dev`, which serves port 3020.
5. Open `http://localhost:3020/history`, or send the requests in [requests.http](requests.http). Each message or valid `POST` is a real model call.

Use synthetic data only. `npm test` uses a fake model and an in-memory MongoDB, so it needs no key and no Docker.

## Scenarios

The results are what the application guarantees. What the model says is not guaranteed.

| Scenario | Expected result |
| --- | --- |
| Fresh ID, successful first turn | One conversation and two message documents |
| Second turn with the same ID | Same title, four message documents, later `updatedAt` |
| Restart the server and reuse the ID | The stored turns are sent to the model |
| Send a different ID | Nothing from the first conversation is sent |
| List conversations | Correct titles, latest activity first |
| Read an existing conversation | Its messages in order |
| Read an unknown conversation | 404 |
| Provider failure | 502 and no new documents |
| Database unavailable | 500, never a success |
| Missing ID, empty prompt or invalid ID | 400, no model call |

Automated tests cover these in `src/app/api/ai/chat/persistent-chat.test.ts` and `src/app/api/conversations/conversations.test.ts`. The restart test disconnects Mongoose and reconnects to the same database.

## Live results

Run on 2026-12-27 against `nvidia/nemotron-3.5-super-vl:free`, with the Docker database: 4 of the week's 20 live requests. A test script sent the four prompts from the `/history` page and the three `GET` requests over HTTP. The quotes are copied from the responses. The page gives each chat a UUID. Below, chat A is `3efea6be-7a1f-4092-9b00-16ab640990e3` and chat B is `cf136b0c-929b-4204-9bb8-37f5d8cc0139`. Numbers in brackets point to the screenshots.

| Scenario | Prompt or request | What the response showed | Result |
| --- | --- | --- | --- |
| First turn, chat A | "My preferred language is JavaScript." | "Got it—I'll use JavaScript for examples and explanations going forward." (1) | Pass |
| Second turn, same ID | "Which language do I prefer?" | "You prefer JavaScript. You mentioned that in your previous message." (1) | Pass |
| Same ID after a server restart | "Show a small closure example in that language." | "Here's a small closure example in JavaScript:" (2) | Pass: stored history was used |
| First turn, chat B | "Which language do I prefer?" | "I don't have any conversation history showing which language you prefer, so I can't say for sure." (4) | Pass: one conversation, two messages, nothing from chat A |
| List conversations | `GET /api/conversations` | Chat B before chat A, each titled with its first prompt | Pass |
| Read a conversation | `GET /api/conversations/3efea6be-7a1f-4092-9b00-16ab640990e3/messages` | Six messages in the order written | Pass |
| Read an unknown ID | `GET /api/conversations/never-used/messages` | 404, `{"error":"Conversation not found"}` | Pass |

Provider failure (502) and an unavailable database (500) were not part of the live run. The automated tests and the server check below cover them.

### Records

The database held 2 conversation documents and 8 message documents: 6 for chat A and 2 for chat B. After three turns, chat A kept its first title and `createdAt`, and `updatedAt` had moved.

Both conversations, and the first two messages of chat A. `[…]` marks text cut here; `__v` is left out.

```
conversations
{ _id: "3efea6be-7a1f-4092-9b00-16ab640990e3", title: "My preferred language is JavaScript.",
  createdAt: "2026-12-27T05:54:46.428Z", updatedAt: "2026-12-27T05:55:02.327Z" }
{ _id: "cf136b0c-929b-4204-9bb8-37f5d8cc0139", title: "Which language do I prefer?",
  createdAt: "2026-12-27T05:55:10.472Z", updatedAt: "2026-12-27T05:55:10.472Z" }

messages
{ _id: "6b30a826acf8b2cdef522b6e", conversationId: "3efea6be-7a1f-4092-9b00-16ab640990e3", role: "user",
  content: "My preferred language is JavaScript.",
  createdAt: "2026-12-27T05:54:46.438Z", updatedAt: "2026-12-27T05:54:46.438Z" }
{ _id: "6b30a826acf8b2cdef522b6f", conversationId: "3efea6be-7a1f-4092-9b00-16ab640990e3", role: "assistant",
  content: "Got it—I'll use JavaScript for examples and explanations going forward. […]",
  createdAt: "2026-12-27T05:54:46.438Z", updatedAt: "2026-12-27T05:54:46.438Z" }
```

### Screenshots

From the live run. The window was made as tall as each conversation, so no text is hidden.

**1. Before the restart.**

![Saved history with chat A: the language is stated, then recalled](screenshots/01-before-restart.png)

**2. After the restart.** The server was stopped and started, and the chat was opened again in a new browser session.

![Chat A with its earlier messages and a closure example in JavaScript, asked for with "in that language"](screenshots/02-after-restart.png)

**3. The same chat at 375 px wide.**

![Saved history on a 375 px screen: chat list above the transcript and message box](screenshots/03-history-375px.png)

**4. Another conversation.**

![Chat B asks for the preferred language and is told there is no history showing it](screenshots/04-another-conversation.png)

## Server check (stubbed model)

Run on the real app under both `next dev` and `next start`, against a **stubbed model**: no request reached a model provider. The stub replies with the messages it received, so these results show what the code sends and stores, not what a model would answer. The database was a throwaway MongoDB started by `mongodb-memory-server`, not the Docker one. Every row passed in both modes.

| Check over HTTP | Observed |
| --- | --- |
| Two turns with one ID | The model received 2 messages, then 4 |
| A second ID | 2 messages: nothing from the first conversation |
| The same ID on the Map route | 2 messages: the two routes do not share history |
| List conversations | Latest activity first, each titled with its first prompt |
| Read a conversation | 4 messages in the order written |
| Read an unknown conversation | 404 with a JSON error |
| Missing ID, empty or 4,001-character prompt, invalid ID, non-JSON body | 400, no model call |
| Provider error, empty reply, partial reply | 502, and no conversation was created |
| App server restart | The list was unchanged and the next call had 6 messages |
| Database stopped | All three routes gave a JSON 500 within about 5 seconds. The model was not called |
| Database started again, app not restarted | The list loaded and the next call had 8 messages |
| App started while the database was down | JSON 500 after 6 to 9 seconds on the first request, then 200 once the database was up |

## Limits

**An ID is not ownership.** Anyone who can reach the server can list every conversation, read it, and continue it. Real use needs a signed-in user and an ownership check on all three routes.

**Simultaneous turns in one conversation do not see each other.** Both read the same history and both are stored. Their order follows the app server's clock and then `_id`, not strictly the order the writes reached the database. Several servers with different clocks could reorder or interleave them.

**Context grows without limit.** Every stored turn is sent again, so cost and latency rise until the model's context limit is reached. The conversation list is not paged either.

**A reply can arrive before the turn is on disk.** The app does not ask MongoDB to wait for its journal. In one check run, killing the database process right after a reply lost that turn; a clean shutdown, as `docker compose stop` does, kept it.

**A failed write can leave the list stale.** A conversation can show as recently updated, or exist with no messages, when its turn was not stored.
