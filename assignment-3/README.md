# Week 3: conversation memory

A language model remembers nothing between calls. This app adds memory itself: it keeps the earlier messages of a conversation and sends them again with each new prompt. It shows that in three steps: no memory, memory in server RAM, and memory in MongoDB.

## Assignments

| Assignment | Pages | Routes |
| --- | --- | --- |
| [01 Memory-enabled coding tutor](01-memory-tutor/README.md) | None. Use [requests.http](01-memory-tutor/requests.http) | `POST /api/tutor/stateless`, `POST /api/tutor/shared-array`, `POST /api/tutor/chat`, `DELETE /api/tutor/conversations/:id` |
| [02 Multi-conversation chat](02-multi-chat/README.md) | `/chats` | `POST /api/tutor/chat` |
| [03 Persistent history](03-persistent-history/README.md) | `/history` | `POST /api/ai/chat`, `GET /api/conversations`, `GET /api/conversations/:id/messages` |

`/` redirects to `/chats`. Request and response shapes, scenarios and check results are in each assignment's README.

## Live results

Run on 2026-12-27 with `nvidia/nemotron-3.5-super-vl:free`, 20 live model requests in all: 12 for assignment 01, 4 for 02 and 4 for 03. Results: [01](01-memory-tutor/README.md#live-results), [02](02-multi-chat/README.md#live-results), [03](03-persistent-history/README.md#live-results).

## Setup

The dev tools ask for Node.js 22.18 or later in the 22 line, or Node.js 24. Docker is needed only for assignment 03. Run these from `assignment-3/`:

1. `npm install`
2. Copy `.env.example` to `.env.local` and set `OPENROUTER_API_KEY`.
3. `docker compose up -d` starts MongoDB on `127.0.0.1:27018`.
4. `npm run dev` serves `http://localhost:3020`.

Every chat message sent to the running app is a real model call. Use synthetic data only.

| Command | What it does | Needs a key or Docker |
| --- | --- | --- |
| `npm test` | Tests with a fake model and an in-memory MongoDB | No |
| `npm run trace` | Prints what the model would receive at each memory stage | No |
| `npm run typecheck`, `npm run lint` | Static checks | No |
| `npm run build`, then `npm start` | Production build and server, port 3020 | Only to send chat messages or use `/history` |

The first `npm test` downloads a MongoDB test binary once (an 882 MB archive), so it takes much longer than later runs.

## Environment variables

| Name | Needed for | Meaning |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | Every chat route | Your OpenRouter key |
| `OPENROUTER_MODEL` | Every chat route | Model ID sent to OpenRouter. `.env.example` names a free one |
| `OPENROUTER_REASONING_EFFORT` | Optional | Passed to the model if set. Leave blank for a model without this setting |
| `MONGODB_URI` | Assignment 03 | `.env.example` points at the Docker database |

## How stored records become model messages

Both memories keep the same thing: a list of `{ role, content }` entries for one conversation ID, where `role` is `user` or `assistant`.

- Map: `conversationId` is the key and the list is the value.
- MongoDB: each message is one document. The app reads those with the matching `conversationId`, sorted by `createdAt` then `_id`, and keeps only `role` and `content`.

`buildTurn` in `src/features/tutor/turn.ts` then builds the model input:

```
system     the tutor prompt, never stored
user       earlier prompt
assistant  earlier reply
...
user       the current prompt, exactly once
```

The turn is stored only after the model returns a usable reply.

## What the model does and what the code does

The code validates input, picks the history by ID, orders the messages, calls the model, rejects empty or partial replies and stores the turn. The model only reads the messages it is given and writes the next one. It has no memory of its own, and nothing it says about earlier turns is guaranteed.

## Limits

- **RAM lifetime.** Map and shared-array histories live in the server process. A restart loses them, and two server instances would hold different ones.
- **No ownership.** A conversation ID is not authentication. Anyone who can reach the server can list saved conversations, read them and continue them, and can delete a Map history.
- **Simultaneous turns.** Two overlapping prompts in one conversation do not see each other.
- **Growing context.** Every stored turn is sent again, so cost and latency rise until the model's context limit is reached. Nothing is trimmed or summarised.
- **Non-atomic save.** Saving to MongoDB takes two writes without a transaction, so a failure between them can leave part of a turn. See [assignment 03](03-persistent-history/README.md#when-a-write-fails-midway).

## Where this differs from the briefs

The briefs name Express, JavaScript and the LangChain Gemini model. This app uses Next.js route handlers, TypeScript and OpenRouter through LangChain. Memory is still written by hand: no LangChain memory class is used.
