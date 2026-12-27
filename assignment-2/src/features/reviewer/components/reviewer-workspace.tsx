"use client";

import { useCallback, useEffect, useState } from "react";
import { messageOf, RequestStatus, type RequestState } from "@/components/request-status";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { requestJson } from "@/lib/api-client";
import { mergeById } from "@/lib/merge-by-id";
import { cn } from "@/lib/utils";
import type { Rubric, Submission } from "../types";
import { ReviewPanel } from "./review-panel";
import { RubricForm } from "./rubric-form";
import { SubmissionForm } from "./submission-form";

const summaryStyle =
  "cursor-pointer rounded-md font-medium focus-visible:outline-2 focus-visible:outline-ring";

export function ReviewerWorkspace() {
  const [rubrics, setRubrics] = useState<Rubric[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [rubricId, setRubricId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [states, setStates] = useState<Record<string, RequestState>>({});
  const [latestId, setLatestId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const rubric = rubrics.find((item) => item._id === rubricId);
  const ready = !loading && !loadError;
  const elsewhere = submissions.find((item) => item._id === latestId && item._id !== selectedId);
  const elsewhereState = elsewhere && states[elsewhere._id];

  useEffect(() => {
    Promise.all([
      requestJson<Rubric[]>("/api/rubrics"),
      requestJson<Submission[]>("/api/submissions"),
    ])
      .then(([loadedRubrics, loadedSubmissions]) => {
        const first = loadedSubmissions[0]?._id ?? "";
        setRubrics((current) => mergeById(current, loadedRubrics));
        setSubmissions((current) => mergeById(current, loadedSubmissions));
        setRubricId((current) => current || (loadedRubrics[0]?._id ?? ""));
        setSelectedId((current) => current || first);
        setOpenIds((current) => (current.length || !first ? current : [first]));
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, [attempt]);

  function retry() {
    // The button unmounts, so focus moves to the page heading first.
    document.getElementById("reviewer-heading")?.focus();
    setLoading(true);
    setLoadError("");
    setAttempt(attempt + 1);
  }

  function open(id: string) {
    setSelectedId(id);
    setOpenIds((current) => (current.includes(id) ? current : [...current, id]));
  }

  function addRubric(saved: Rubric) {
    setRubrics((current) => mergeById([saved], current));
    setRubricId(saved._id);
  }

  function addSubmission(saved: Submission) {
    setSubmissions((current) => mergeById([saved], current));
    open(saved._id);
  }

  const markReviewed = useCallback((id: string) => {
    setSubmissions((current) => {
      const index = current.findIndex((item) => item._id === id && item.status === "pending");
      if (index < 0) return current;
      return current.with(index, { ...current[index], status: "reviewed" });
    });
  }, []);

  function trackState(id: string, state: RequestState) {
    setStates((current) => ({ ...current, [id]: state }));
    setLatestId(id);
  }

  function rubricTitle(id: string): string {
    return rubrics.find((item) => item._id === id)?.title ?? "Rubric not found";
  }

  return (
    <div className="mt-4 flex flex-col gap-4">
      <RequestStatus
        message={
          loading ? "Loading rubrics and submissions…" : loadError ? "" : "Workspace loaded."
        }
        error={loadError}
      />
      {loadError && (
        <Button variant="outline" className="self-start" onClick={retry}>
          Try again
        </Button>
      )}

      <section aria-labelledby="rubric-heading" className="rounded-md border bg-card p-4 md:p-6">
        <h2 id="rubric-heading" className="text-lg font-semibold">
          Rubric
        </h2>
        {rubric && (
          <div className="mt-3 flex flex-col gap-2">
            <Label htmlFor="rubric-picker">Saved rubrics</Label>
            <Select value={rubric._id} onValueChange={(id) => setRubricId(id ?? "")}>
              <SelectTrigger id="rubric-picker" className="w-full max-w-md">
                <SelectValue>{() => rubric.title}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {rubrics.map((item) => (
                  <SelectItem key={item._id} value={item._id}>
                    {item.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="max-w-[70ch] text-sm break-words whitespace-pre-wrap">
              {rubric.assignmentInstructions}
            </p>
            <ul className="max-w-[70ch] list-disc pl-5 text-sm break-words">
              {rubric.criteria.map((criterion, index) => (
                <li key={index}>
                  <span className="font-medium">{criterion.name}:</span> {criterion.description}
                </li>
              ))}
            </ul>
          </div>
        )}
        {ready && !rubric && (
          <p className="mt-2 text-sm text-muted-foreground">
            No rubrics yet. Open New rubric to add one.
          </p>
        )}
        <details className="mt-3">
          <summary className={summaryStyle}>New rubric</summary>
          <RubricForm loading={loading} onSaved={addRubric} />
        </details>
      </section>

      <details className="rounded-md border bg-card p-4 md:p-6">
        <summary className={summaryStyle}>
          <h2 className="inline text-lg font-semibold">New submission</h2>
        </summary>
        <SubmissionForm rubric={rubric} onSaved={addSubmission} />
      </details>

      <section aria-labelledby="list-heading" className="rounded-md border bg-card p-4 md:p-6">
        <h2 id="list-heading" className="text-lg font-semibold">
          Submissions
        </h2>
        {ready && submissions.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            No submissions yet. Save a rubric, then open New submission.
          </p>
        )}
        <ul className="mt-3 flex flex-col gap-2">
          {submissions.map((item) => (
            <li key={item._id}>
              <button
                type="button"
                aria-pressed={item._id === selectedId}
                onClick={() => open(item._id)}
                className={cn(
                  "w-full rounded-md border px-3 py-2 text-left text-sm break-words",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  item._id === selectedId && "border-primary bg-muted ring-1 ring-primary",
                )}
              >
                <span className="block font-medium">{item.projectName}</span>
                <span className="block text-muted-foreground">
                  {item.status === "reviewed" ? "Reviewed" : "Pending"} ·{" "}
                  {rubricTitle(item.rubricId)}
                </span>
                {states[item._id]?.busy && <span className="block">{states[item._id].message}</span>}
                {states[item._id]?.error && <span className="block">Last request failed</span>}
              </button>
            </li>
          ))}
        </ul>
        {/* A closed panel is hidden, so the result of its request is announced here. */}
        <RequestStatus
          message={
            elsewhereState?.message ? `${elsewhere?.projectName}: ${elsewhereState.message}` : ""
          }
          error={elsewhereState?.error ? `${elsewhere?.projectName}: ${elsewhereState.error}` : ""}
        />
      </section>

      {submissions.map(
        (item) =>
          openIds.includes(item._id) && (
            <div key={item._id} hidden={item._id !== selectedId}>
              <ReviewPanel
                submission={item}
                rubricTitle={rubricTitle(item.rubricId)}
                onReviewed={markReviewed}
                onState={(state) => trackState(item._id, state)}
              />
            </div>
          ),
      )}
    </div>
  );
}
