import { ReviewerWorkspace } from "@/features/reviewer/components/reviewer-workspace";

export default function ReviewerPage() {
  return (
    <div className="mx-auto max-w-4xl">
      <h1
        id="reviewer-heading"
        tabIndex={-1}
        className="rounded-md text-2xl font-semibold focus-visible:outline-2 focus-visible:outline-ring"
      >
        Project reviewer
      </h1>
      <ReviewerWorkspace />
    </div>
  );
}
