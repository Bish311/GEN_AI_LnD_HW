import type { SubmitEvent } from "react";
import { RequestStatus, useRequest } from "@/components/request-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestJson } from "@/lib/api-client";
import type { Rubric, Submission } from "../types";

type SubmissionFormProps = {
  rubric?: Rubric;
  first: boolean;
  onSaved: (submission: Submission) => void;
};

export function SubmissionForm({ rubric, first, onSaved }: SubmissionFormProps) {
  const { busy, message, error, run } = useRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rubric) return;
    const element = event.currentTarget;
    const form = new FormData(element);
    const body = {
      rubricId: rubric._id,
      projectName: String(form.get("projectName")),
      summary: String(form.get("summary")),
      codeExcerpt: String(form.get("codeExcerpt")),
    };
    run("Saving the submission…", "Submission saved and opened.", async () => {
      onSaved(await requestJson<Submission>("/api/submissions", "POST", body));
      element.reset();
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <p className="text-sm break-words text-muted-foreground">
        {rubric ? `Reviewed against the rubric “${rubric.title}”. Change it under Rubric.` : "Save a rubric first."}
      </p>
      <div className="flex flex-col gap-2">
        <Label htmlFor="project-name">Project name</Label>
        <Input id="project-name" name="projectName" maxLength={120} readOnly={busy} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="project-summary">Summary</Label>
        <Textarea
          id="project-summary"
          name="summary"
          maxLength={5000}
          className="max-h-80"
          readOnly={busy}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="project-code">Code excerpt (optional)</Label>
        <Textarea
          id="project-code"
          name="codeExcerpt"
          aria-describedby="project-code-hint"
          maxLength={20_000}
          spellCheck={false}
          className="max-h-80 min-h-32 font-mono"
          readOnly={busy}
        />
        <p id="project-code-hint" className="text-sm text-muted-foreground">
          Up to 20,000 characters. Use synthetic work only, with no real student records or secrets.
        </p>
      </div>
      <Button
        type="submit"
        variant={first ? "default" : "outline"}
        className="h-10 self-start px-4"
        disabled={busy || !rubric}
        focusableWhenDisabled
      >
        Save submission
      </Button>
      <RequestStatus message={message} error={error} />
    </form>
  );
}
