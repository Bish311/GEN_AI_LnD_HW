# Multi-chat tutor

A page at `/chats` that keeps several tutor conversations apart. It uses the Map-memory route from [the memory tutor](../01-memory-tutor/README.md), so each chat has its own history on the server.

## Behaviour

- **New chat** creates an ID with `crypto.randomUUID()` and an empty transcript. Every message from that chat carries the same ID. The header shows its first eight characters.
- The chat's title is its first prompt, cut to 100 characters. No model call makes titles.
- Enter sends and Shift+Enter adds a line. Enter pressed to finish an IME composition does not send. A message holds at most 4,000 characters.
- While a chat waits for a reply, only that chat cannot send. You can switch chats or start a new one.
- A reply goes to the chat that asked for it, using the ID captured at send time, even if another chat is on screen.
- Unsent text stays with its chat when you switch.
- A failed request adds no message. The page shows the error and puts the prompt back in the message box. If you have typed something new meanwhile, that text stays and the error shows the unsent prompt until you send again.
- The chat list marks chats as "Waiting for reply" or "Failed".

## Run it

From `assignment-3/`, follow the setup in the [memory tutor README](../01-memory-tutor/README.md#run-it), then open `http://localhost:3020/chats`. Each message is a real model call. `npm test` needs no key.

## Scenarios

| Scenario | Expected result |
| --- | --- |
| New chat A, send two messages | Both network requests carry the same `conversationId` |
| New chat B | A new ID and a blank transcript |
| Ask in B about something said only in A | The server sends the model none of A's history |
| Switch back to A | A's transcript returns and follow-ups use A's ID |
| Switch chats while a reply is loading | Allowed. The reply lands in the chat that sent the prompt |
| Backend returns 502 | An error appears and no assistant reply is shown |
| Refresh the page | The chat list is empty. Nothing claims to be saved |

`src/features/chats/chat-state.test.ts` covers the state rules. The network and keyboard behaviour was checked in a browser with intercepted responses, so no model was called.

## Server check (stubbed model)

Run on the real app under both `next dev` and `next start`, against a **stubbed model**: no request reached a model provider. The stub replies with the messages it received, so these results show what the code sends and stores, not what a model would answer. The check sent HTTP requests to the route this page uses; it did not drive the page. Every row passed in both modes.

| Check over HTTP | Observed |
| --- | --- |
| Chats A and B each ask a follow-up | Each call held only that chat's earlier turn |
| Backend failure | 502 with a JSON error, and the next call held no trace of the failed prompt |
| Server restart, then reuse an ID | The call held no history |

## Three places a conversation lives

| Place | What it holds | How long it lasts |
| --- | --- | --- |
| UI state, in the browser tab | Chat list, titles, transcripts, unsent text, pending and error flags | Until refresh or leaving the page |
| Server RAM, the Map | Successful turns for each conversation ID | Until the server restarts |
| Model input, one call | System prompt, that ID's history, the current prompt | That call only |

The page never sends its transcript. It sends one ID and one prompt, and the server builds the model input from its own Map. So the two copies can differ:

- After a refresh the page forgets every chat, but the server still holds their histories.
- After a server restart the page still shows the transcript, but the model receives none of it.
- If the server stores a turn and the reply is then lost on the way back, the page shows a failure. Sending again puts that prompt in the history twice.

The limits of the Map memory, including that an ID is not authentication, are listed in the [memory tutor README](../01-memory-tutor/README.md#limits).
