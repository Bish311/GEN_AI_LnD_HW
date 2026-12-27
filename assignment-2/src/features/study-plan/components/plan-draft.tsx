import type { Ref } from "react";
import { Button } from "@/components/ui/button";
import { ModelText } from "@/components/model-text";
import { RequestStatus } from "@/components/request-status";
import type { PlanPreview } from "../types";

type PlanDraftProps = {
  preview?: PlanPreview;
  hasGoal: boolean;
  loaded: boolean;
  busy: boolean;
  status: { message: string; error: string };
  headingRef: Ref<HTMLHeadingElement>;
  onPreview: () => void;
  onConfirm: (draft: PlanPreview) => void;
};

export function PlanDraft(props: PlanDraftProps) {
  const { preview, hasGoal, loaded, busy, status, headingRef, onPreview, onConfirm } = props;
  const hint = hasGoal
    ? "The preview uses the saved goal. Nothing is saved until you confirm."
    : loaded && "Save a goal to preview its plan.";

  return (
    <section aria-labelledby="draft-heading" className="panel p-4 md:p-5">
      <h2 ref={headingRef} tabIndex={-1} id="draft-heading" className="rounded-md text-lg font-semibold">
        {preview ? "Draft, not saved" : "Plan preview"}
      </h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      {preview && (
        <>
          <p className="mt-1 text-sm">
            {preview.days} {preview.days === 1 ? "day" : "days"}, {preview.availableHours} hours
            available
          </p>
          <div className="mt-6">
            <ModelText text={preview.generatedPlan} />
          </div>
        </>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {preview && (
          <Button className="h-10 px-4" disabled={busy} focusableWhenDisabled onClick={() => onConfirm(preview)}>
            Confirm and save
          </Button>
        )}
        {/* One element for both labels, so keyboard focus survives a new draft. */}
        <Button
          variant={preview ? "outline" : "default"}
          className="h-10 px-4"
          disabled={busy || !hasGoal}
          focusableWhenDisabled
          onClick={onPreview}
        >
          {preview ? "Regenerate" : "Preview plan"}
        </Button>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <RequestStatus {...status} />
      </div>
    </section>
  );
}
