"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { fetchConversations, fetchMessages, sendPrompt } from "../chat-api";
import { chatReducer, emptyChatState } from "../chat-state";
import { ChatComposer } from "./chat-composer";
import { ChatList } from "./chat-list";
import { ChatTranscript } from "./chat-transcript";

const conversationsUrl = "/api/conversations";

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

type ChatWorkspaceProps = { title: string; note: string; endpoint: string; savedChats?: boolean };

export function ChatWorkspace({ title, note, endpoint, savedChats = false }: ChatWorkspaceProps) {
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
  if (list.error !== null) emptyText = "Start a new chat, or retry loading the saved ones.";
  if (listLoading) emptyText = "";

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
    dispatch({ type: "sent", id });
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
    <div className="mx-auto flex min-h-0 w-full max-w-[70rem] flex-1 flex-col gap-3 p-3 sm:px-4 md:flex-row md:gap-4 md:py-6">
      <div className="panel flex shrink-0 flex-col gap-2 p-3 md:max-h-full md:min-h-0 md:w-64 md:gap-3 md:self-start md:overflow-y-auto md:p-4">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 md:flex-col md:flex-nowrap md:items-stretch md:justify-start">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="order-last w-full text-[0.8125rem] text-muted-foreground md:order-none md:text-sm">{note}</p>
          {/* Send is the main action once a chat is open, so only one button is filled. */}
          <Button
            ref={newChatButton}
            variant={active && active.loadError === null ? "outline" : "default"}
            className="h-10 px-4 md:mt-3"
            onClick={createChat}
          >
            New chat
          </Button>
        </div>
        {savedChats && (
          <p role="status" className="text-sm text-muted-foreground empty:absolute">
            {listLoading && "Loading saved chats"}
            {nothingSaved && "No saved chats yet"}
          </p>
        )}
        {list.error !== null && (
          <Alert variant="destructive">
            <p className="wrap-anywhere">Saved chats did not load. {list.error}</p>
            <Button variant="outline" className="mt-2 h-10 w-fit px-4 text-foreground" onClick={retryList}>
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
        className="panel flex min-h-0 min-w-0 flex-1 flex-col focus-visible:-outline-offset-2 fit:overflow-y-auto"
      >
        {active && (
          <header className="reading-band shrink-0 border-b">
            <div className="reading-column py-2 md:py-4">
              <h2 title={active.title} className="font-semibold wrap-anywhere max-md:line-clamp-1">
                {active.title}
              </h2>
              <p className="text-[0.8125rem] text-muted-foreground wrap-anywhere">
                Conversation ID {savedChats ? active.id : active.id.slice(0, 8)}
              </p>
              {savedChats && !active.saved && (
                <p className="text-[0.8125rem] text-muted-foreground">
                  Not saved yet. This chat is saved after its first reply.
                </p>
              )}
            </div>
          </header>
        )}
        <div className="reading-band shrink-0">
          <p role="status" className="reading-column pt-6 text-muted-foreground empty:absolute empty:p-0">
            {active?.messages === null && active.loadError === null && "Loading messages"}
          </p>
        </div>
        {active ? (
          <>
            {active.messages !== null && <ChatTranscript chat={active} messages={active.messages} />}
            {active.loadError !== null && (
              <div className="reading-band shrink-0">
                <div className="reading-column py-6">
                  <Alert variant="destructive">
                    <p className="wrap-anywhere">Messages did not load. {active.loadError}</p>
                    <Button
                      variant="outline"
                      className="mt-2 h-10 w-fit px-4 text-foreground"
                      onClick={() => retryOpen(active.id)}
                    >
                      Retry
                    </Button>
                  </Alert>
                </div>
              </div>
            )}
            {active.messages !== null && (
              <div className="rounded-b-[10px] bg-card pin:sticky pin:bottom-0">
                {active.error !== null && (
                  <div className="reading-band">
                    <div className="reading-column py-3">
                      <Alert variant="destructive">
                        <p className="font-semibold">Your last message got no reply.</p>
                        <p className="max-h-32 overflow-y-auto whitespace-pre-wrap wrap-anywhere">{active.error}</p>
                      </Alert>
                    </div>
                  </div>
                )}
                <ChatComposer
                  key={active.id}
                  draft={active.draft}
                  pending={active.pendingPrompt !== null}
                  focusOnMount={active.id === createdId}
                  onDraft={(draft) => dispatch({ type: "drafted", id: active.id, draft })}
                  onSend={send}
                />
              </div>
            )}
          </>
        ) : (
          <div className="reading-band">
            <p className="reading-column py-6 text-muted-foreground md:py-8">{emptyText}</p>
          </div>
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
