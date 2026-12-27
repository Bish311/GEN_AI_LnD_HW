import { useEffect, useRef } from "react";
import { ModelText } from "@/components/model-text";
import type { StoredMessage } from "@/features/tutor/turn";
import type { Chat } from "../chat-state";
import { readingStart } from "../reading-start";

function Message({ role, content }: StoredMessage) {
  if (role === "user") {
    return (
      <li data-question className="w-fit max-w-[85%] rounded-[10px] bg-own-message px-4 py-2.5 leading-relaxed">
        <p className="sr-only">You</p>
        <p className="whitespace-pre-wrap wrap-anywhere">{content}</p>
      </li>
    );
  }
  return (
    <li>
      <p className="sr-only">Tutor</p>
      <ModelText text={content} />
    </li>
  );
}

export function ChatTranscript({ chat, messages }: { chat: Chat; messages: StoredMessage[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = scroller.current;
    if (!box) return;
    const questions = box.querySelectorAll<HTMLElement>("[data-question]");
    const question = questions[questions.length - 1];
    if (!question || chat.pendingPrompt !== null || chat.error !== null) {
      box.scrollTo({ top: box.scrollHeight });
    } else {
      // Start at the last exchange, so a long reply is read from its beginning. A short one stays at the end.
      const start = readingStart(question, question.nextElementSibling, question.offsetHeight, box.clientHeight);
      box.scrollBy({ top: start.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 });
    }
    // In a short window the page scrolls too. Follow it only for someone at the message box.
    if (document.activeElement?.closest("form")) box.scrollIntoView({ block: "nearest" });
  }, [chat.id, messages.length, chat.pendingPrompt, chat.error]);

  return (
    // Reversed, so the last message stays in view when the message box or an error takes more room.
    <div
      ref={scroller}
      role="region"
      aria-label="Transcript"
      tabIndex={0}
      className="reading-band flex max-h-[max(16rem,calc(100dvh-16rem))] min-h-24 flex-1 flex-col-reverse focus-visible:-outline-offset-2 fit:max-h-none pin:scroll-mb-56"
    >
      <div className="reading-column mb-auto py-4 md:py-8">
        {messages.length === 0 && chat.pendingPrompt === null && chat.error === null && (
          <p className="text-muted-foreground">No messages yet. Write your first question below.</p>
        )}
        <ol className="flex flex-col gap-8">
          {messages.map((message, index) => (
            <Message key={index} {...message} />
          ))}
          {chat.pendingPrompt !== null && <Message role="user" content={chat.pendingPrompt} />}
        </ol>
        <p role="status" className="mt-4 text-sm text-muted-foreground empty:mt-0">
          {chat.pendingPrompt !== null && "Waiting for the tutor to reply"}
        </p>
      </div>
    </div>
  );
}
