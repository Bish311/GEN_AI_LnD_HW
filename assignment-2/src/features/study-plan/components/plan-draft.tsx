import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { RequestStatus } from "@/features/interview/components/request-status";
import type { PlanPreview } from "../types";

type PlanDraftProps = {
  preview?: PlanPreview;
  hasGoal: boolean;
  busy: boolean;
  status: { message: string; error: string };
  headingRef: Ref<HTMLHeadingElement>;
  onPreview: () => void;
  onConfirm: (draft: PlanPreview) => void;
};

export function PlanDraft(props: PlanDraftProps) {
  const { preview, hasGoal, busy, status, headingRef, onPreview, onConfirm } = props;
  const hint = hasGoal
    ? "The preview uses the saved goal. Nothing is saved until you confirm."
    : "Save a goal to preview its plan.";

  return (
    <section aria-labelledby="draft-heading" className="rounded-md border bg-card p-4 md:p-6">
      <h2
        ref={headingRef}
        tabIndex={-1}
        id="draft-heading"
        className="rounded-md text-lg font-semibold focus-visible:outline-2 focus-visible:outline-ring"
      >
        {preview ? "Draft, not saved" : "Plan preview"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{hint}</p>
      {preview && (
        <p className="mt-2 text-sm font-medium">
          {preview.days} {preview.days === 1 ? "day" : "days"}, {preview.availableHours} hours
          available
        </p>
      )}
      {preview && (
        <p className="mt-4 max-w-[70ch] leading-7 break-words whitespace-pre-wrap">
          {preview.generatedPlan}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        {preview && (
          <Button disabled={busy} focusableWhenDisabled onClick={() => onConfirm(preview)}>
            Confirm and save
          </Button>
        )}
        {/* One element for both labels, so keyboard focus survives a new draft. */}
        <Button
          variant={preview ? "outline" : "default"}
          disabled={busy || !hasGoal}
          focusableWhenDisabled
          onClick={onPreview}
        >
          {preview ? "Regenerate" : "Preview plan"}
        </Button>
      </div>
      <div className="mt-2 flex flex-col gap-2">
        <RequestStatus {...status} />
      </div>
    </section>
  );
}
