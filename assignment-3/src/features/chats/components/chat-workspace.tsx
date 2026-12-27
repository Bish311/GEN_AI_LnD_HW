"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { savedTitleLength } from "@/lib/cut-text";
import { fetchConversations, fetchMessages, sendPrompt } from "../chat-api";
import { chatReducer, emptyChatState } from "../chat-state";
import { ChatComposer } from "./chat-composer";
import { ChatList } from "./chat-list";
import { ChatTranscript } from "./chat-transcript";

const conversationsUrl = "/api/conversations";

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

type ChatWorkspaceProps = { endpoint: string; savedChats?: boolean };

export function ChatWorkspace({ endpoint, savedChats = false }: ChatWorkspaceProps) {
  const [state, dispatch] = useReducer(chatReducer, emptyChatState);
  const [list, setList] = useState<{ loaded: boolean; error: string | null }>({ loaded: false, error: null });
  const [listAttempt, setListAttempt] = useState(0);
  const newChatButton = useRef<HTMLButtonElement>(null);
  const currentChat = useRef<HTMLElement>(null);
  // The message box takes focus for a new chat only, so choosing from the list keeps the place there.
  const [createdId, setCreatedId] = useState<string | null>(null);
  const active = state.activeId === null ? null : state.chats[state.activeId];
  const listLoading = savedChats && !list.loaded && list.error === null;
  const nothingSaved = list.loaded && state.order.length === 0;
  let emptyText = "No chats yet. Start one to ask the tutor a question.";
  if (savedChats) emptyText = "Choose a saved chat, or start a new one.";
  if (nothingSaved) emptyText = "Start a new chat to ask the tutor a question.";

  useEffect(() => {
    if (!savedChats) return;
    fetchConversations(conversationsUrl).then(
      (conversations) => {
        dispatch({ type: "listed", conversations });
        setList({ loaded: true, error: null });
      },
      (error: unknown) => setList({ loaded: false, error: errorText(error, "Try again.") }),
    );
  }, [savedChats, listAttempt]);

  function retryList() {
    setList({ loaded: false, error: null });
    setListAttempt(listAttempt + 1);
    // The Retry button goes away, which would drop keyboard focus.
    newChatButton.current?.focus();
  }

  async function openChat(id: string) {
    dispatch({ type: "opening", id });
    try {
      dispatch({ type: "opened", id, messages: await fetchMessages(conversationsUrl, id) });
    } catch (error) {
      dispatch({ type: "openFailed", id, error: errorText(error, "Try again.") });
    }
  }

  function retryOpen(id: string) {
    currentChat.current?.focus();
    void openChat(id);
  }

  async function send() {
    if (!active || active.pendingPrompt !== null) return;
    const prompt = active.draft.trim();
    if (!prompt) return;
    const { id } = active;
    dispatch({ type: "sent", id, titleLength: savedChats ? savedTitleLength : undefined });
    try {
      const response = await sendPrompt(endpoint, id, prompt);
      dispatch({ type: "answered", id, response });
    } catch (error) {
      dispatch({ type: "failed", id, error: errorText(error, "The message was not sent. Try again.") });
    }
  }

  function createChat() {
    const id = crypto.randomUUID();
    dispatch({ type: "created", id });
    setCreatedId(id);
  }

  function selectChat(id: string) {
    setCreatedId(null);
    dispatch({ type: "selected", id });
    if (state.chats[id].messages === null) void openChat(id);
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2 rounded-md border bg-card p-2">
        <Button ref={newChatButton} className="h-10" onClick={createChat}>
          New chat
        </Button>
        {savedChats && (
          <p role="status" className="px-3 py-1 text-sm text-muted-foreground empty:absolute">
            {listLoading && "Loading saved chats"}
            {nothingSaved && "No saved chats yet"}
          </p>
        )}
        {list.error !== null && (
          <Alert variant="destructive">
            <p className="wrap-anywhere">Saved chats did not load. {list.error}</p>
            <Button variant="outline" className="mt-2 h-10 text-foreground" onClick={retryList}>
              Retry
            </Button>
          </Alert>
        )}
        {state.order.length > 0 && <ChatList state={state} markUnsaved={savedChats} onSelect={selectChat} />}
      </div>

      <section
        ref={currentChat}
        tabIndex={-1}
        aria-label="Current chat"
        className="min-w-0 rounded-md border bg-card focus-visible:outline-2 focus-visible:outline-ring"
      >
        <p role="status" className="p-4 text-muted-foreground empty:absolute empty:p-0">
          {active?.messages === null && active.loadError === null && "Loading messages"}
        </p>
        {active ? (
          <>
            <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 py-3">
              <h2 className="min-w-0 font-semibold wrap-anywhere">{active.title}</h2>
              <p className="text-sm text-muted-foreground">
                Conversation ID <span className="font-mono">{active.id.slice(0, 8)}</span>
              </p>
              {savedChats && !active.saved && (
                <p className="w-full text-sm text-muted-foreground">
                  Not saved yet. This chat is saved after its first reply.
                </p>
              )}
            </header>
            {active.messages !== null && <ChatTranscript chat={active} messages={active.messages} />}
            {active.loadError !== null && (
              <Alert variant="destructive" className="m-4 w-auto">
                <p className="wrap-anywhere">Messages did not load. {active.loadError}</p>
                <Button variant="outline" className="mt-2 h-10 w-fit text-foreground" onClick={() => retryOpen(active.id)}>
                  Retry
                </Button>
              </Alert>
            )}
            {active.error !== null && (
              <Alert variant="destructive" className="mx-4 mb-4 w-auto">
                <p className="max-h-32 overflow-y-auto whitespace-pre-wrap wrap-anywhere">{active.error}</p>
              </Alert>
            )}
            {active.messages !== null && (
              <ChatComposer
                key={active.id}
                draft={active.draft}
                pending={active.pendingPrompt !== null}
                focusOnMount={active.id === createdId}
                onDraft={(draft) => dispatch({ type: "drafted", id: active.id, draft })}
                onSend={send}
              />
            )}
          </>
        ) : (
          <p className="p-4 text-muted-foreground">{emptyText}</p>
        )}
      </section>

      <ul aria-live="polite" className="sr-only">
        {state.notices.map((notice, index) => (
          <li key={index}>{notice}</li>
        ))}
      </ul>
    </div>
  );
}
