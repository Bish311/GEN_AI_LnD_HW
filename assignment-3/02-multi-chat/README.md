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

`src/features/chats/chat-state.test.ts` covers the state rules. The network and keyboard behaviour was checked in a browser with intercepted responses, so no model was called. The live run is below.

## Live results

Run on 2026-12-27 against `nvidia/nemotron-3.5-super-vl:free`. Four of the week's 20 live requests were sent from this page by a test script, and the quotes are copied from their responses. All screenshots are from that run. Only the failure in screenshot 7 was faked in the browser. The window was made as tall as each conversation, so no text is hidden.

| Scenario | Prompt | What the reply showed | Result |
| --- | --- | --- | --- |
| New chat A | "I am preparing for a JavaScript interview. Explain event delegation with one short example." | "Event delegation means attaching **one** event listener to a parent element instead of adding listeners to every child element." The list showed "Waiting for reply" until it arrived (1, 2) | Pass |
| Switch while chat A waits | "Give me one practice question on this topic, without the answer." | "You want to log the text content of whichever `<li>` is clicked, using only a single event listener attached to the `<ul>`." A new chat was opened before this arrived. It started blank with a new ID, and the reply landed in A (3, 5) | Pass |
| Ask in B about A | "Which topic did I ask about in my other chat?" | "I don't have access to your previous chats or any conversation history outside of this current session." (4) | Pass |
| Back to chat A | "Now give me a two-sentence answer to that practice question." | "Attach a single click listener to `#menu`", answering A's question about the `menu` list. The transcript was intact (5, 6) | Pass |
| Backend returns 502 | Faked | The error showed, no reply was added and the prompt returned to the message box (7) | Pass |
| Refresh the page | None | The chat list was empty (8) | Pass |

The page's own `POST` requests were recorded during the live run. All three from chat A carried `conversationId` `d8ba1670-1803-456f-9f2f-b290c0c66bbb`. Chat B's carried a different one, `b2deb635-a5b1-4de4-9dd9-e6a9bc15348e`.

**1. Chat A waits for its first reply.**

![Chat A with its first question, "Waiting for the tutor to reply" under it and "Waiting for reply" in the chat list](screenshots/01-waiting-for-reply.png)

**2. Chat A's first reply.**

![Chat A, ID d8ba1670, with an explanation of event delegation and an HTML example](screenshots/02-chat-a-first-reply.png)

**3. A new chat while chat A still waits.**

![Empty chat B, ID b2deb635, while chat A in the list reads "Waiting for reply"](screenshots/03-new-chat-while-a-waits.png)

**4. Chat B gets none of chat A.**

![Chat B asks which topic was discussed in the other chat, and the reply says it has no access to previous chats](screenshots/04-chat-b-cannot-see-chat-a.png)

**5. Back in chat A.** The reply to the second prompt arrived while chat B was open.

![Chat A again, ID d8ba1670, showing the practice question about a list with the ID menu](screenshots/05-back-to-chat-a.png)

**6. Chat A's follow-up uses its own history.**

![Chat A answers its practice question in two sentences about one click listener on the list](screenshots/06-chat-a-follow-up.png)

**7. A failed request.** Faked: the browser answered this request with the route's own 502 body, so it never reached the server or a model. The conversation above it is real.

![Chat A marked "Failed", with the error "The model service did not return a usable reply. Try again." and the unsent prompt back in the message box](screenshots/07-failed-request.png)

**8. After a refresh.**

![The Chats page after a refresh, with no chats listed](screenshots/08-after-refresh.png)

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
