import { useRef, useState, type SubmitEvent } from "react";
import { RequestStatus, useRequest } from "@/components/request-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestJson } from "@/lib/api-client";
import type { Criterion, Rubric } from "../types";

type RubricFormProps = { loading: boolean; first: boolean; onSaved: (rubric: Rubric) => void };

export function RubricForm({ loading, first, onSaved }: RubricFormProps) {
  const [rows, setRows] = useState([0]);
  const nextRow = useRef(1);
  const addButton = useRef<HTMLButtonElement>(null);
  const { busy, message, error, run } = useRequest();

  function removeRow(row: number) {
    // The button unmounts, so focus moves to one that stays.
    addButton.current?.focus();
    setRows(rows.filter((item) => item !== row));
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const descriptions = form.getAll("criterionDescription");
    const criteria: Criterion[] = [];
    for (const [index, name] of form.getAll("criterionName").entries()) {
      criteria.push({ name: String(name), description: String(descriptions[index]) });
    }
    const body = {
      title: String(form.get("title")),
      assignmentInstructions: String(form.get("assignmentInstructions")),
      criteria,
    };
    run("Saving the rubric…", "Rubric saved and chosen.", async () => {
      onSaved(await requestJson<Rubric>("/api/rubrics", "POST", body));
      element.reset();
      setRows((current) => current.slice(0, 1));
    });
  }

  // Read-only, not disabled, while saving: the form resets afterwards and focus must not drop.
  return (
    <form onSubmit={submit} className="flex flex-col gap-4 pt-2">
      <div className="flex flex-col gap-2">
        <Label htmlFor="rubric-title">Rubric title</Label>
        <Input id="rubric-title" name="title" maxLength={120} readOnly={busy} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="rubric-instructions">Assignment instructions</Label>
        <Textarea
          id="rubric-instructions"
          name="assignmentInstructions"
          maxLength={5000}
          className="max-h-80"
          readOnly={busy}
          required
        />
      </div>
      {rows.map((row, index) => (
        <fieldset key={row} className="flex flex-col gap-2 border-t pt-3">
          <legend className="pr-2 text-sm font-semibold">Criterion {index + 1}</legend>
          <Label htmlFor={`criterion-name-${row}`}>Name</Label>
          <Input
            id={`criterion-name-${row}`}
            name="criterionName"
            maxLength={80}
            autoFocus={index > 0}
            readOnly={busy}
            required
          />
          <Label htmlFor={`criterion-description-${row}`}>Description</Label>
          <Textarea
            id={`criterion-description-${row}`}
            name="criterionDescription"
            maxLength={500}
            readOnly={busy}
            required
          />
          {rows.length > 1 && (
            <Button
              type="button"
              variant="outline"
              className="h-10 self-start px-4"
              disabled={busy}
              focusableWhenDisabled
              onClick={() => removeRow(row)}
            >
              Remove criterion {index + 1}
            </Button>
          )}
        </fieldset>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button
          ref={addButton}
          className="h-10 px-4"
          type="button"
          variant="outline"
          disabled={busy || rows.length === 10}
          focusableWhenDisabled
          onClick={() => setRows([...rows, nextRow.current++])}
        >
          Add criterion
        </Button>
        <Button
          type="submit"
          variant={first ? "default" : "outline"}
          className="h-10 px-4"
          disabled={busy || loading}
          focusableWhenDisabled
        >
          Save rubric
        </Button>
      </div>
      <RequestStatus message={message} error={error} />
    </form>
  );
}
