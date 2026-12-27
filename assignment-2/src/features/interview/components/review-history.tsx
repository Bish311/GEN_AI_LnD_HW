import { useEffect, useState } from "react";
import { requestJson } from "@/lib/api-client";
import { formatSavedDate } from "@/lib/format";
import type { Review } from "../types";
import { messageOf, RequestStatus } from "@/components/request-status";

// Mounted only while its tab is open, so each visit reads the database again.
export function ReviewHistory({ profileId }: { profileId: string }) {
  const [reviews, setReviews] = useState<Review[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    requestJson<Review[]>(`/api/profiles/${profileId}/reviews`)
      .then(setReviews)
      .catch((caught: unknown) => setError(messageOf(caught)));
  }, [profileId]);

  return (
    <section aria-labelledby="history-heading" className="rounded-md border bg-card p-4 md:p-6">
      <h2 id="history-heading" className="text-lg font-semibold">
        Saved reviews
      </h2>
      <RequestStatus
        message={reviews ? "Reviews loaded." : error ? "" : "Loading reviews…"}
        error={error}
      />
      {reviews?.length === 0 && (
        <p className="text-sm text-muted-foreground">No saved reviews for this profile yet.</p>
      )}
      <ul className="divide-y">
        {reviews?.map((review) => (
          <li key={review._id} className="max-w-[70ch] py-4 break-words">
            <h3 className="font-medium whitespace-pre-wrap">{review.question}</h3>
            <p className="text-sm text-muted-foreground">
              Saved {formatSavedDate(review.createdAt)}
            </p>
            <h4 className="mt-3 text-sm font-semibold">Answer</h4>
            <p className="mt-1 text-base leading-7 whitespace-pre-wrap">{review.answer}</p>
            <h4 className="mt-3 text-sm font-semibold">Feedback</h4>
            <p className="mt-1 text-base leading-7 whitespace-pre-wrap">{review.feedback}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
