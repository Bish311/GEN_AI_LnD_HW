import { describe, expect, it } from "vitest";
import { chatReducer, emptyChatState, type ChatAction, type ChatState } from "./chat-state";

function run(actions: ChatAction[], start: ChatState = emptyChatState): ChatState {
  let state = start;
  for (const action of actions) state = chatReducer(state, action);
  return state;
}

const sendInA: ChatAction[] = [
  { type: "created", id: "a" },
  { type: "drafted", id: "a", draft: "  Explain closures  " },
  { type: "sent", id: "a" },
];

describe("chatReducer", () => {
  it("adds an empty chat and selects it", () => {
    const state = run([{ type: "created", id: "a" }]);

    expect(state.activeId).toBe("a");
    expect(state.order).toEqual(["a"]);
    expect(state.chats.a).toEqual({
      id: "a",
      title: "New chat",
      messages: [],
      draft: "",
      pendingPrompt: null,
      error: null,
    });
  });

  it("keeps each chat's messages and draft across switching", () => {
    const state = run([
      ...sendInA,
      { type: "answered", id: "a", response: "A closure keeps variables." },
      { type: "drafted", id: "a", draft: "unfinished" },
      { type: "created", id: "b" },
      { type: "selected", id: "a" },
    ]);

    expect(state.activeId).toBe("a");
    expect(state.chats.a.messages).toHaveLength(2);
    expect(state.chats.a.draft).toBe("unfinished");
    expect(state.chats.b.messages).toEqual([]);
    expect(state.chats.b.draft).toBe("");
  });

  it("moves the draft into the pending prompt", () => {
    const state = run(sendInA);

    expect(state.chats.a.draft).toBe("");
    expect(state.chats.a.pendingPrompt).toBe("Explain closures");
    expect(state.chats.a.messages).toEqual([]);
  });

  it("routes a late reply to the chat that sent it", () => {
    const waiting = run([...sendInA, { type: "created", id: "b" }]);
    const state = run([{ type: "answered", id: "a", response: "Reply for A" }], waiting);

    expect(state.activeId).toBe("b");
    expect(state.chats.b).toBe(waiting.chats.b);
    expect(state.chats.a.pendingPrompt).toBeNull();
    expect(state.chats.a.messages).toEqual([
      { role: "user", content: "Explain closures" },
      { role: "assistant", content: "Reply for A" },
    ]);
  });

  it("adds no message on failure and restores the prompt", () => {
    const state = run([...sendInA, { type: "failed", id: "a", error: "No reply." }]);

    expect(state.chats.a).toMatchObject({
      messages: [],
      pendingPrompt: null,
      error: "No reply.",
      draft: "Explain closures",
    });
  });

  it("keeps newer text on failure and shows the failed prompt with the error", () => {
    const state = run([
      ...sendInA,
      { type: "drafted", id: "a", draft: "Something new" },
      { type: "failed", id: "a", error: "No reply." },
    ]);

    expect(state.chats.a.draft).toBe("Something new");
    expect(state.chats.a.error).toBe("No reply.\nNot sent: Explain closures");
    expect(state.chats.a.messages).toEqual([]);
  });

  it("clears the error on the next send", () => {
    const state = run([...sendInA, { type: "failed", id: "a", error: "No reply." }, { type: "sent", id: "a" }]);

    expect(state.chats.a.error).toBeNull();
    expect(state.chats.a.pendingPrompt).toBe("Explain closures");
  });

  it("ignores a send with a blank draft or while a reply is pending", () => {
    const blank = run([
      { type: "created", id: "a" },
      { type: "drafted", id: "a", draft: " \n " },
    ]);
    const pending = run([...sendInA, { type: "drafted", id: "a", draft: "Second" }]);

    expect(chatReducer(blank, { type: "sent", id: "a" })).toBe(blank);
    expect(chatReducer(pending, { type: "sent", id: "a" })).toBe(pending);
  });

  it("changes nothing for an unknown chat", () => {
    const state = run(sendInA);
    const actions: ChatAction[] = [
      { type: "selected", id: "x" },
      { type: "drafted", id: "x", draft: "text" },
      { type: "sent", id: "x" },
      { type: "answered", id: "x", response: "reply" },
      { type: "failed", id: "x", error: "No reply." },
    ];

    for (const action of actions) expect(chatReducer(state, action)).toBe(state);
  });

  it("takes the title from the first prompt, cut to 40 characters", () => {
    const state = run([
      { type: "created", id: "a" },
      { type: "drafted", id: "a", draft: "x".repeat(50) },
      { type: "sent", id: "a" },
      { type: "answered", id: "a", response: "ok" },
      { type: "drafted", id: "a", draft: "Second question" },
      { type: "sent", id: "a" },
    ]);

    expect(state.chats.a.title).toBe("x".repeat(40));
  });

  it("does not mutate the previous state", () => {
    const before = run(sendInA);
    const copy = structuredClone(before);

    run([{ type: "answered", id: "a", response: "ok" }, { type: "created", id: "b" }], before);

    expect(before).toEqual(copy);
  });

  it("cuts the title between characters, not inside an emoji", () => {
    const state = run([
      { type: "created", id: "a" },
      { type: "drafted", id: "a", draft: `${"x".repeat(39)}😀😀` },
      { type: "sent", id: "a" },
    ]);

    expect(state.chats.a.title).toBe(`${"x".repeat(39)}😀`);
  });

  const bothPending: ChatAction[] = [
    ...sendInA,
    { type: "created", id: "b" },
    { type: "drafted", id: "b", draft: "Explain promises" },
    { type: "sent", id: "b" },
  ];

  it("keeps two pending chats apart when replies arrive in reverse order", () => {
    const state = run([
      ...bothPending,
      { type: "answered", id: "b", response: "Reply for B" },
      { type: "answered", id: "a", response: "Reply for A" },
    ]);

    expect(state.chats.a.messages).toEqual([
      { role: "user", content: "Explain closures" },
      { role: "assistant", content: "Reply for A" },
    ]);
    expect(state.chats.b.messages).toEqual([
      { role: "user", content: "Explain promises" },
      { role: "assistant", content: "Reply for B" },
    ]);
  });

  it("ignores a second reply when nothing is pending", () => {
    const answered = run([...sendInA, { type: "answered", id: "a", response: "once" }]);

    expect(chatReducer(answered, { type: "answered", id: "a", response: "twice" })).toBe(answered);
  });

  it("announces the reply on screen in full, and only names a chat that is not on screen", () => {
    const state = run([
      ...bothPending,
      { type: "answered", id: "a", response: "Reply for A" },
      { type: "answered", id: "b", response: "Reply for B" },
    ]);

    expect(state.notices).toEqual(["New reply in Explain closures", "Reply in Explain promises: Reply for B"]);
  });

  it("announces a failure only for a chat that is not on screen", () => {
    const state = run([
      ...bothPending,
      { type: "failed", id: "a", error: "No reply." },
      { type: "failed", id: "b", error: "No reply." },
    ]);

    expect(state.notices).toEqual(["Message failed in Explain closures"]);
  });

  it("drops old announcements on the next send, so a repeated one is new", () => {
    const state = run([...sendInA, { type: "answered", id: "a", response: "ok" }]);
    const next = run(
      [
        { type: "drafted", id: "a", draft: "again" },
        { type: "sent", id: "a" },
      ],
      state,
    );

    expect(next.notices).toEqual([]);
  });
});
