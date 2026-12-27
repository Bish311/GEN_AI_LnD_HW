import { useEffect, useState } from "react";
import { ModelText } from "@/components/model-text";
import { requestJson } from "@/lib/api-client";
import { formatSavedDate } from "@/lib/format";
import type { Review } from "../types";
import { LoadStatus, messageOf } from "@/components/request-status";

// Mounted only while its tab is open, so each visit reads the database again.
export function ReviewHistory({ profileId }: { profileId: string }) {
  const [reviews, setReviews] = useState<Review[]>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    requestJson<Review[]>(`/api/profiles/${profileId}/reviews`)
      .then(setReviews)
      .catch((caught: unknown) => setError(messageOf(caught)));
  }, [profileId, attempt]);

  function retry() {
    // The button unmounts, so focus moves to the page heading first.
    document.getElementById("interview-heading")?.focus();
    setError("");
    setAttempt(attempt + 1);
  }

  return (
    <section aria-labelledby="history-heading">
      <h2 id="history-heading" className="text-lg font-semibold">
        Saved reviews
      </h2>
      <LoadStatus
        loading={!reviews && !error}
        loadingText="Loading reviews…"
        loadedText="Reviews loaded."
        error={error}
        onRetry={retry}
      />
      {reviews?.length === 0 && (
        <p className="mt-1 text-muted-foreground">
          No saved reviews for this profile yet. Review an answer on the Practice tab.
        </p>
      )}
      <ul className="divide-y">
        {reviews?.map((review) => (
          <li key={review._id} className="py-6">
            <h3 className="font-semibold whitespace-pre-wrap">{review.question}</h3>
            <p className="text-sm text-muted-foreground">Saved {formatSavedDate(review.createdAt)}</p>
            <h4 className="mt-4 text-sm font-semibold text-muted-foreground">Answer</h4>
            <p className="mt-1 leading-7 whitespace-pre-wrap">{review.answer}</p>
            <h4 className="mt-4 mb-1 text-sm font-semibold text-muted-foreground">Feedback</h4>
            <ModelText text={review.feedback} />
          </li>
        ))}
      </ul>
    </section>
  );
}
