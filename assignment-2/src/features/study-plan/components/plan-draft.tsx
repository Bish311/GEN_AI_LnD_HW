import { Button } from "@/components/ui/button";
import type { PlanPreview } from "../types";

type PlanDraftProps = {
  preview?: PlanPreview;
  hasGoal: boolean;
  busy: boolean;
  onPreview: () => void;
  onConfirm: (draft: PlanPreview) => void;
};

export function PlanDraft({ preview, hasGoal, busy, onPreview, onConfirm }: PlanDraftProps) {
  const hint = hasGoal
    ? "The preview uses the saved goal. Nothing is saved until you confirm."
    : "Save a goal to preview its plan.";

  return (
    <section aria-labelledby="draft-heading" className="rounded-md border bg-card p-4 md:p-6">
      <h2 id="draft-heading" className="text-lg font-semibold">
        {preview ? "Draft, not saved" : "Plan preview"}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {preview
          ? `${preview.days} ${preview.days === 1 ? "day" : "days"}, ` +
            `${preview.availableHours} hours available`
          : hint}
      </p>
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
    </section>
  );
}
