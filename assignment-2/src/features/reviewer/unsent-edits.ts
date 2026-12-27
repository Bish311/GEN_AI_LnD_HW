import type { Review } from "./types";

// Typed text that was never saved: it differs from its own draft and from the approved text.
export function unsentEdits(reviews: Review[], edits: Record<string, string>) {
  const approved = reviews.find((review) => review.status === "approved");
  const unsent: { number: number; text: string }[] = [];
  for (const [index, review] of reviews.entries()) {
    const typed = edits[review._id];
    const text = typed?.trim();
    if (!text || text === review.draftFeedback.trim() || text === approved?.finalFeedback) continue;
    unsent.push({ number: reviews.length - index, text: typed });
  }
  return unsent;
}
