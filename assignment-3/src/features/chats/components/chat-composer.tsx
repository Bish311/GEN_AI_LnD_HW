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
    <form onSubmit={submit} className="reading-band shrink-0 border-t">
      <div className="reading-column flex flex-col gap-1.5 py-2 md:gap-2 md:py-4">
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
          className="max-h-48 min-h-12 focus-visible:border-ring focus-visible:outline-1 focus-visible:outline-offset-0 md:min-h-16"
        />
        <div className="flex items-center justify-between gap-4">
          <p id="prompt-hint" className="text-[0.8125rem] text-muted-foreground">
            Enter sends. Shift+Enter adds a line. 4,000 characters maximum.
          </p>
          <Button type="submit" disabled={pending || !draft.trim()} className="h-10 px-5">
            Send
          </Button>
        </div>
      </div>
    </form>
  );
}
