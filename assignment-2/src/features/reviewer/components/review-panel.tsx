import { useEffect, useRef, useState, type SubmitEvent } from "react";
import {
  messageOf,
  RequestStatus,
  useRequest,
  type RequestState,
} from "@/components/request-status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ApiError, requestJson } from "@/lib/api-client";
import { formatSavedDate } from "@/lib/format";
import type { Review, Submission } from "../types";
import { unsentEdits } from "../unsent-edits";

type ReviewPanelProps = {
  submission: Submission;
  rubricTitle: string;
  onReviewed: (id: string) => void;
  onState: (state: RequestState) => void;
};

const textStyle = "mt-1 max-w-[70ch] text-base leading-7 break-words whitespace-pre-wrap";

// One panel per opened submission, so a late reply and edited text stay with their own.
export function ReviewPanel({ submission, rubricTitle, onReviewed, onState }: ReviewPanelProps) {
  const id = submission._id;
  const url = `/api/submissions/${id}/reviews`;
  const [reviews, setReviews] = useState<Review[]>();
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [chosenId, setChosenId] = useState("");
  // Also read when a draft arrives, after the render that started the request.
  const pinned = useRef("");
  const [arrival, setArrival] = useState("");
  const generation = useRequest(onState);
  const approval = useRequest(onState);
  const heading = useRef<HTMLHeadingElement>(null);
  const editor = useRef<HTMLTextAreaElement>(null);

  const approved = reviews?.find((review) => review.status === "approved");
  const reviewed = approved !== undefined || submission.status === "reviewed";
  const editing = reviewed
    ? undefined
    : (reviews?.find((review) => review._id === chosenId) ?? reviews?.[0]);
  const busy = generation.busy || approval.busy;
  // Approval removes the editor, so typed text that was not saved is listed instead.
  const unsent = reviewed ? unsentEdits(reviews ?? [], edits) : [];
  const generated = !generation.busy && generation.message ? arrival : generation.message;

  function draftNumber(review: Review): number {
    return (reviews?.length ?? 0) - (reviews?.indexOf(review) ?? 0);
  }

  function choose(draftId: string) {
    pinned.current = draftId;
    setChosenId(draftId);
  }

  useEffect(() => {
    requestJson<Review[]>(url)
      .then((loaded) => {
        setReviews(loaded);
        if (loaded.some((review) => review.status === "approved")) onReviewed(id);
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)));
  }, [url, id, attempt, onReviewed]);

  // Scrolls only as far as needed. A hidden panel cannot take focus, so nothing is stolen.
  function focusHeading() {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "nearest" });
  }

  function retry() {
    focusHeading();
    setLoadError("");
    setAttempt(attempt + 1);
  }

  // A 409 means another tab or request got there first.
  async function explainConflict(caught: unknown): Promise<never> {
    if (!(caught instanceof ApiError) || caught.status !== 409) throw caught;
    onReviewed(id);
    focusHeading();
    const reloaded = await requestJson<Review[]>(url).then(
      (loaded) => {
        setReviews(loaded);
        return true;
      },
      () => false,
    );
    const next = reloaded ? "The saved reviews were reloaded." : "Reload the page to see them.";
    throw new Error(`${caught.message}. ${next}`);
  }

  function generate() {
    const hadDraft = editing !== undefined;
    // Reset first: both report into one slot, and the last report must be the running one.
    approval.reset();
    const progress = "Writing a draft. This can take a minute.";
    generation.run(progress, "Draft ready. It is not approved.", async () => {
      try {
        const draft = await requestJson<Review>(url, "POST");
        setReviews((current = []) => [draft, ...current]);
        if (!hadDraft) setArrival("Draft ready. It is not approved.");
        else if (pinned.current) setArrival("New draft saved. The one you chose stays open.");
        else setArrival("New draft saved. It replaced the unedited draft in the editor.");
      } catch (caught) {
        await explainConflict(caught);
      }
    });
  }

  function approve(event: SubmitEvent<HTMLFormElement>, draft: Review) {
    event.preventDefault();
    const finalFeedback = edits[draft._id] ?? draft.draftFeedback;
    generation.reset();
    approval.run("Approving the feedback…", "Feedback approved and saved.", async () => {
      try {
        const path = `/api/reviews/${draft._id}/approve`;
        const saved = await requestJson<Review>(path, "PATCH", { finalFeedback });
        setReviews((current = []) =>
          current.with(
            current.findIndex((review) => review._id === saved._id),
            saved,
          ),
        );
        onReviewed(id);
        focusHeading();
      } catch (caught) {
        await explainConflict(caught);
      }
    });
  }

  function editDraft(draftId: string) {
    choose(draftId);
    editor.current?.focus();
  }

  return (
    <section aria-labelledby={`review-${id}`} className="rounded-md border bg-card p-4 md:p-6">
      <h2
        ref={heading}
        tabIndex={-1}
        id={`review-${id}`}
        className="rounded-md text-lg font-semibold break-words focus-visible:outline-2 focus-visible:outline-ring"
      >
        Review of {submission.projectName}
      </h2>
      <p className="text-sm break-words text-muted-foreground">
        Status: {reviewed ? "Reviewed" : "Pending"}. Rubric: {rubricTitle}.
      </p>

      <h3 className="mt-4 font-medium">Summary</h3>
      <p className={textStyle}>{submission.summary}</p>
      <h3 className="mt-4 font-medium">Code excerpt</h3>
      {submission.codeExcerpt ? (
        <pre
          tabIndex={0}
          aria-label="Code excerpt"
          className="mt-1 max-h-80 overflow-auto rounded-md border p-3 font-mono text-sm break-words whitespace-pre-wrap focus-visible:outline-2 focus-visible:outline-ring"
        >
          {submission.codeExcerpt}
        </pre>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">No code was supplied.</p>
      )}

      <div className="mt-4 flex flex-col gap-2 border-t pt-4">
        <RequestStatus
          message={reviews || loadError ? "" : "Loading reviews…"}
          error={loadError}
        />
        {loadError && (
          <Button variant="outline" className="self-start" onClick={retry}>
            Try again
          </Button>
        )}

        {approved && (
          <div>
            <h3 className="font-medium">Approved feedback</h3>
            <p className="text-sm text-muted-foreground">
              Approved {formatSavedDate(approved.updatedAt)}
            </p>
            <p className={textStyle}>{approved.finalFeedback}</p>
          </div>
        )}
        {unsent.map((edit) => (
          <div key={edit.number}>
            <h3 className="font-medium">Your unsaved text from draft {edit.number}</h3>
            <p className={textStyle}>{edit.text}</p>
          </div>
        ))}

        {!reviewed && (
          <Button
            variant={editing ? "outline" : "default"}
            className="self-start"
            disabled={busy || !reviews}
            focusableWhenDisabled
            onClick={generate}
          >
            {editing ? "Generate another draft" : "Generate draft"}
          </Button>
        )}
        <RequestStatus message={generated} error={generation.error} />

        {editing && (
          <form onSubmit={(event) => approve(event, editing)} className="flex flex-col gap-2">
            <h3 className="font-medium">AI draft {draftNumber(editing)}, not approved</h3>
            <p className="text-sm text-muted-foreground">
              Written {formatSavedDate(editing.createdAt)}. Edit the text before approving. The AI
              draft is kept unchanged.
            </p>
            <Label htmlFor={`final-${id}`}>Final feedback</Label>
            <Textarea
              ref={editor}
              id={`final-${id}`}
              aria-describedby={`final-hint-${id}`}
              value={edits[editing._id] ?? editing.draftFeedback}
              onChange={(event) => {
                setEdits({ ...edits, [editing._id]: event.target.value });
                choose(editing._id);
              }}
              maxLength={20_000}
              className="max-h-[32rem] min-h-48 leading-7"
              readOnly={approval.busy}
              required
            />
            <p id={`final-hint-${id}`} className="text-sm">
              Approving saves this text as the final feedback. It cannot be undone.
            </p>
            <Button type="submit" className="self-start" disabled={busy} focusableWhenDisabled>
              Approve feedback
            </Button>
          </form>
        )}
        <RequestStatus message={approval.message} error={approval.error} />

        {reviews?.map(
          (review) =>
            review !== editing && (
              <details key={review._id} className="rounded-md border p-3">
                <summary className="cursor-pointer rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring">
                  AI draft {draftNumber(review)},{" "}
                  {review === approved ? "behind the approved feedback" : "not approved"}, written{" "}
                  {formatSavedDate(review.createdAt)}
                </summary>
                <p className={textStyle}>{review.draftFeedback}</p>
                {!reviewed && (
                  <Button
                    variant="outline"
                    className="mt-2"
                    disabled={approval.busy}
                    focusableWhenDisabled
                    onClick={() => editDraft(review._id)}
                  >
                    Edit this draft
                  </Button>
                )}
              </details>
            ),
        )}
      </div>
    </section>
  );
}
