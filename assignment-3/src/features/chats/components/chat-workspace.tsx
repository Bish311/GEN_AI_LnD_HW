"use client";

import { useReducer, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { sendPrompt } from "../chat-api";
import { chatReducer, emptyChatState } from "../chat-state";
import { ChatComposer } from "./chat-composer";
import { ChatList } from "./chat-list";
import { ChatTranscript } from "./chat-transcript";

export function ChatWorkspace({ endpoint }: { endpoint: string }) {
  const [state, dispatch] = useReducer(chatReducer, emptyChatState);
  const [replied, setReplied] = useState<{ id: string; response: string } | null>(null);
  const active = state.activeId === null ? null : state.chats[state.activeId];

  async function send() {
    if (!active || active.pendingPrompt !== null) return;
    const prompt = active.draft.trim();
    if (!prompt) return;
    const { id } = active;
    dispatch({ type: "sent", id });
    // Emptied so that an identical next reply is still announced.
    setReplied(null);
    try {
      const response = await sendPrompt(endpoint, id, prompt);
      dispatch({ type: "answered", id, response });
      setReplied({ id, response });
    } catch (error) {
      const message = error instanceof Error ? error.message : "The message was not sent. Try again.";
      dispatch({ type: "failed", id, error: message });
    }
  }

  return (
    <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[15rem_minmax(0,1fr)]">
      <div className="flex flex-col gap-2 rounded-md border bg-card p-2">
        <Button className="h-10" onClick={() => dispatch({ type: "created", id: crypto.randomUUID() })}>
          New chat
        </Button>
        {active && <ChatList state={state} onSelect={(id) => dispatch({ type: "selected", id })} />}
      </div>

      <section aria-label="Current chat" className="rounded-md border bg-card">
        {active ? (
          <>
            <header className="flex flex-wrap items-baseline justify-between gap-x-4 border-b px-4 py-3">
              <h2 className="min-w-0 font-semibold wrap-anywhere">{active.title}</h2>
              <p className="text-sm text-muted-foreground">
                Conversation ID <span className="font-mono">{active.id.slice(0, 8)}</span>
              </p>
            </header>
            <ChatTranscript chat={active} />
            {active.error !== null && (
              <Alert variant="destructive" className="mx-4 mb-4 w-auto">
                <p className="max-h-32 overflow-y-auto whitespace-pre-wrap wrap-anywhere">{active.error}</p>
              </Alert>
            )}
            <ChatComposer
              key={active.id}
              draft={active.draft}
              pending={active.pendingPrompt !== null}
              onDraft={(draft) => dispatch({ type: "drafted", id: active.id, draft })}
              onSend={send}
            />
          </>
        ) : (
          <p className="p-4 text-muted-foreground">No chats yet. Start one to ask the tutor a question.</p>
        )}
      </section>

      <p aria-live="polite" className="sr-only">
        {replied && `Reply in ${state.chats[replied.id].title}: ${replied.response}`}
      </p>
    </div>
  );
}
