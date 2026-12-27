import { useRef, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

type ChatComposerProps = {
  draft: string;
  pending: boolean;
  focusOnMount: boolean;
  onDraft: (draft: string) => void;
  onSend: () => void;
};

export function ChatComposer({ draft, pending, focusOnMount, onDraft, onSend }: ChatComposerProps) {
  const box = useRef<HTMLTextAreaElement>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    onSend();
    // The Send button disables itself, which would drop keyboard focus.
    box.current?.focus();
  }

  function sendOnEnter(event: KeyboardEvent<HTMLTextAreaElement>) {
    // keyCode 229: Safari ends composition before the Enter keydown arrives.
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 border-t p-4">
      <label htmlFor="prompt" className="text-sm font-medium">
        Message
      </label>
      <Textarea
        ref={box}
        id="prompt"
        aria-describedby="prompt-hint"
        autoFocus={focusOnMount}
        maxLength={4000}
        value={draft}
        onChange={(event) => onDraft(event.target.value)}
        onKeyDown={sendOnEnter}
        className="max-h-48"
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p id="prompt-hint" className="text-sm text-muted-foreground">
          Enter sends. Shift+Enter adds a line. 4,000 characters maximum.
        </p>
        <Button type="submit" disabled={pending || !draft.trim()} className="h-10 px-5">
          Send
        </Button>
      </div>
    </form>
  );
}
