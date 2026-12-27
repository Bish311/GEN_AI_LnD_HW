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
      saved: false,
      loadError: null,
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
      { type: "opening", id: "x" },
      { type: "opened", id: "x", messages: [] },
      { type: "openFailed", id: "x", error: "No messages." },
    ];

    for (const action of actions) expect(chatReducer(state, action)).toBe(state);
  });

  it("takes the title from the first prompt, cut to 100 characters", () => {
    const state = run([
      { type: "created", id: "a" },
      { type: "drafted", id: "a", draft: "x".repeat(150) },
      { type: "sent", id: "a" },
      { type: "answered", id: "a", response: "ok" },
      { type: "drafted", id: "a", draft: "Second question" },
      { type: "sent", id: "a" },
    ]);

    expect(state.chats.a.title).toBe("x".repeat(100));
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
      { type: "drafted", id: "a", draft: `${"x".repeat(99)}😀😀` },
      { type: "sent", id: "a" },
    ]);

    expect(state.chats.a.title).toBe(`${"x".repeat(99)}😀`);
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

  it("strips Markdown marks from the announced reply, not from the title", () => {
    const state = run([
      { type: "created", id: "a" },
      { type: "drafted", id: "a", draft: "Why does ```js use **kwargs**?" },
      { type: "sent", id: "a" },
      { type: "answered", id: "a", response: "### Short answer\n\nIt is a **name**." },
    ]);

    expect(state.notices).toEqual(["Reply in Why does ```js use **kwargs**?: Short answer\n\nIt is a name."]);
    expect(state.chats.a.messages?.[1].content).toBe("### Short answer\n\nIt is a **name**.");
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

describe("chatReducer with saved chats", () => {
  const conversations = [
    { id: "s1", title: "Newest saved" },
    { id: "s2", title: "Older saved" },
  ];
  const listed: ChatAction = { type: "listed", conversations };
  const messages = [
    { role: "user" as const, content: "old question" },
    { role: "assistant" as const, content: "old answer" },
  ];
  const sendIn = (id: string, draft: string): ChatAction[] => [
    { type: "drafted", id, draft },
    { type: "sent", id },
  ];

  it("lists saved chats unopened and unselected, in server order", () => {
    const state = run([listed]);

    expect(state.activeId).toBeNull();
    expect(state.order).toEqual(["s1", "s2"]);
    expect(state.chats.s1).toMatchObject({ title: "Newest saved", messages: null, saved: true });
  });

  it("merges the list with chats that already exist, without duplicates", () => {
    const before = run(sendInA);
    const state = run([{ type: "listed", conversations: [{ id: "a", title: "From server" }] }, listed, listed], before);

    expect(state.activeId).toBe("a");
    expect(state.order).toEqual(["a", "s1", "s2"]);
    expect(state.chats.a).toBe(before.chats.a);
  });

  it.each(["constructor", "__proto__"])("keeps a saved chat whose ID is the property name %s", (id) => {
    const state = run([
      { type: "listed", conversations: [{ id, title: "Saved" }, ...conversations] },
      { type: "opened", id: "s1", messages },
    ]);

    expect(state.order).toEqual([id, "s1", "s2"]);
    expect(Object.hasOwn(state.chats, id)).toBe(true);
    expect(state.chats[id]).toMatchObject({ id, title: "Saved", messages: null });
  });

  it("cannot send in a saved chat before it is opened", () => {
    const state = run([listed, { type: "drafted", id: "s1", draft: "hello" }]);

    expect(chatReducer(state, { type: "sent", id: "s1" })).toBe(state);
  });

  it("opens one chat with its messages and leaves the selected one alone", () => {
    const state = run([
      listed,
      { type: "selected", id: "s1" },
      { type: "selected", id: "s2" },
      { type: "opened", id: "s1", messages },
    ]);

    expect(state.activeId).toBe("s2");
    expect(state.chats.s1.messages).toEqual(messages);
    expect(state.chats.s2.messages).toBeNull();
  });

  it.each([
    ["with messages", messages],
    ["left empty by a failed write", []],
  ])("keeps the saved title when a chat %s is continued", (_case, loaded) => {
    const state = run([listed, { type: "opened", id: "s1", messages: loaded }, ...sendIn("s1", "new question")]);

    expect(state.chats.s1.title).toBe("Newest saved");
    expect(state.chats.s1.pendingPrompt).toBe("new question");
  });

  it("ignores a load that finishes after the chat is already open", () => {
    const state = run([
      listed,
      { type: "opened", id: "s1", messages },
      ...sendIn("s1", "new question"),
      { type: "answered", id: "s1", response: "new answer" },
    ]);

    expect(chatReducer(state, { type: "opened", id: "s1", messages })).toBe(state);
    expect(chatReducer(state, { type: "openFailed", id: "s1", error: "No messages." })).toBe(state);
  });

  it("keeps a load failure apart from a send failure, and clears it on the next try", () => {
    const failed = run([listed, { type: "openFailed", id: "s1", error: "No messages." }]);

    expect(failed.chats.s1).toMatchObject({ loadError: "No messages.", error: null, messages: null });
    expect(run([{ type: "opening", id: "s1" }], failed).chats.s1.loadError).toBeNull();
  });

  it("marks a new chat saved only after its first reply", () => {
    const failed = run([...sendInA, { type: "failed", id: "a", error: "No reply." }]);
    const answered = run([{ type: "sent", id: "a" }, { type: "answered", id: "a", response: "ok" }], failed);

    expect(failed.chats.a.saved).toBe(false);
    expect(answered.chats.a.saved).toBe(true);
  });
});
