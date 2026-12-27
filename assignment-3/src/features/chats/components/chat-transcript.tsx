import { useEffect, useRef } from "react";
import type { StoredMessage } from "@/features/tutor/turn";
import type { Chat } from "../chat-state";

function Message({ role, content }: StoredMessage) {
  return (
    <li>
      <p className="text-sm font-semibold">{role === "user" ? "You" : "Tutor"}</p>
      <p className="whitespace-pre-wrap wrap-anywhere">{content}</p>
    </li>
  );
}

export function ChatTranscript({ chat, messages }: { chat: Chat; messages: StoredMessage[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [chat.id, messages.length, chat.pendingPrompt]);

  return (
    <div
      ref={scroller}
      role="region"
      aria-label="Transcript"
      tabIndex={0}
      className="max-h-[50dvh] overflow-y-auto p-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
    >
      {messages.length === 0 && chat.pendingPrompt === null && (
        <p className="text-muted-foreground">No messages yet.</p>
      )}
      <ol className="flex flex-col gap-4">
        {messages.map((message, index) => (
          <Message key={index} {...message} />
        ))}
        {chat.pendingPrompt !== null && <Message role="user" content={chat.pendingPrompt} />}
      </ol>
      <p role="status" className="mt-2 text-sm text-muted-foreground">
        {chat.pendingPrompt !== null && "Sending"}
      </p>
    </div>
  );
}
