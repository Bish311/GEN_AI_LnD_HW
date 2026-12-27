import { useRef, useState, type Ref } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : "Something went wrong.";
}

export type RequestState = { busy: boolean; message: string; error: string };

export function useRequest(report?: (state: RequestState) => void) {
  const [status, setState] = useState<RequestState>({ busy: false, message: "", error: "" });
  const running = useRef(false);

  function setStatus(next: RequestState) {
    setState(next);
    report?.(next);
  }

  // State updates land after a re-render, so only the ref can stop a double-click.
  async function run(progress: string, done: string, work: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    setStatus({ busy: true, message: progress, error: "" });
    try {
      await work();
      setStatus({ busy: false, message: done, error: "" });
    } catch (caught) {
      setStatus({ busy: false, message: "", error: messageOf(caught) });
    } finally {
      running.current = false;
    }
  }

  function reset() {
    setStatus({ busy: false, message: "", error: "" });
  }

  return { ...status, run, reset };
}

// Module level, so React calls it once when the alert appears and not on every render.
function reveal(node: HTMLDivElement | null) {
  node?.scrollIntoView({ block: "nearest" });
}

type RequestStatusProps = { message: string; error: string; ref?: Ref<HTMLParagraphElement> };

export function RequestStatus({ message, error, ref }: RequestStatusProps) {
  return (
    <>
      <p ref={ref} role="status" className="text-sm text-muted-foreground empty:sr-only">
        {message}
      </p>
      {error && (
        <Alert ref={reveal} variant="destructive" className="wrap-anywhere">
          {error}
        </Alert>
      )}
    </>
  );
}

type LoadStatusProps = {
  className?: string;
  loading: boolean;
  loadingText: string;
  loadedText: string;
  error: string;
  onRetry: () => void;
};

export function LoadStatus({ className, loading, loadingText, loadedText, error, onRetry }: LoadStatusProps) {
  return (
    // Once loaded the page shows the result, so the message is left for screen readers only.
    <div className={cn("flex flex-col items-start gap-3", !loading && !error ? "sr-only" : className)}>
      <RequestStatus message={loading ? loadingText : error ? "" : loadedText} error={error} />
      {error && (
        <Button variant="outline" className="h-10 px-4" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
