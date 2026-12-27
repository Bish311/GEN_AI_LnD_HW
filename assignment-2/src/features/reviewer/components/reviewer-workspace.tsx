"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LoadStatus, messageOf, RequestStatus, type RequestState } from "@/components/request-status";
import { SplitPage, summaryStyle } from "@/components/split-page";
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
  const needsRubric = ready && rubrics.length === 0;
  const needsSubmission = ready && rubric !== undefined && submissions.length === 0;
  const newRubric = useRef<HTMLDetailsElement>(null);
  const newSubmission = useRef<HTMLDetailsElement>(null);

  // Only ever opens: closing a form would hide the message about the save just made in it.
  useEffect(() => {
    if (needsRubric) newRubric.current?.setAttribute("open", "");
    if (needsSubmission) {
      const status = newRubric.current?.open && newRubric.current.querySelector('[role="status"]');
      // Open with nothing saved yet: the user is typing a rubric, which must stay in view.
      if (status && !status.textContent) return;
      newSubmission.current?.setAttribute("open", "");
      // The form that opens above would push the new rubric's message off the screen.
      if (status) status.scrollIntoView({ block: "nearest" });
    }
  }, [needsRubric, needsSubmission]);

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
    // Rendered now, so the review's heading is there to be measured.
    flushSync(() => {
      setSelectedId(id);
      setOpenIds((current) => (current.includes(id) ? current : [...current, id]));
    });
    const heading = document.getElementById(`review-${id}`);
    if (!heading) return;
    const { top } = heading.getBoundingClientRect();
    if (top < 0 || top > window.innerHeight / 2) heading.scrollIntoView({ block: "start" });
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

  const side = (
    <div className="flex flex-col gap-4">
      <section aria-labelledby="list-heading" className="panel p-4 md:p-5 flex flex-col gap-2">
        <h2 id="list-heading" className="font-semibold">
          Submissions
        </h2>
        {ready && submissions.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
        <ul className="-mx-2 md:-mx-3 flex max-h-60 flex-col gap-0.5 overflow-y-auto p-1 md:max-h-none md:overflow-visible">
          {submissions.map((item) => (
            <li key={item._id}>
              <button
                type="button"
                aria-pressed={item._id === selectedId}
                onClick={() => open(item._id)}
                className={cn(
                  "w-full rounded-md px-2 py-2 text-left text-sm wrap-anywhere transition-colors hover:bg-secondary",
                  "focus-visible:-outline-offset-2",
                  item._id === selectedId && "bg-secondary forced-colors:underline",
                )}
              >
                <span className={cn("block", item._id === selectedId ? "font-bold" : "font-medium")}>
                  {item.projectName}
                </span>
                <span className="line-clamp-2 text-muted-foreground">
                  {item.status === "reviewed" ? "Reviewed" : "Pending"}. {rubricTitle(item.rubricId)}
                </span>
                {states[item._id]?.busy && <span className="block">{states[item._id].message}</span>}
                {states[item._id]?.error && (
                  <span className="block text-destructive">Last request failed</span>
                )}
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
        <details ref={newSubmission}>
          <summary className={summaryStyle}>
            <h2 className="inline">New submission</h2>
          </summary>
          <SubmissionForm
            rubric={rubric}
            first={ready && submissions.length === 0}
            onSaved={addSubmission}
          />
        </details>
      </section>

      <section aria-labelledby="rubric-heading" className="panel p-4 md:p-5 flex flex-col gap-2">
        <h2 id="rubric-heading" className="font-semibold">
          Rubric
        </h2>
        {rubric && (
          <>
            <Label htmlFor="rubric-picker" className="sr-only">
              Saved rubrics
            </Label>
            <Select value={rubric._id} onValueChange={(id) => setRubricId(id ?? "")}>
              <SelectTrigger id="rubric-picker">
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
            <details>
              <summary className={summaryStyle}>Instructions and criteria</summary>
              <div className="flex flex-col gap-2 pt-1 text-sm wrap-anywhere text-muted-foreground">
                <p className="whitespace-pre-wrap">{rubric.assignmentInstructions}</p>
                <ul className="list-disc pl-5">
                  {rubric.criteria.map((criterion, index) => (
                    <li key={index}>
                      <span className="font-medium text-foreground">{criterion.name}:</span>{" "}
                      {criterion.description}
                    </li>
                  ))}
                </ul>
              </div>
            </details>
          </>
        )}
        {ready && !rubric && (
          <p className="text-sm text-muted-foreground">No rubrics yet. Open New rubric to add one.</p>
        )}
        <details ref={newRubric}>
          <summary className={summaryStyle}>New rubric</summary>
          <RubricForm loading={loading} first={ready && rubrics.length === 0} onSaved={addRubric} />
        </details>
      </section>
    </div>
  );

  return (
    <SplitPage headingId="reviewer-heading" title="Project reviewer" side={side}>
      <LoadStatus
        className="panel p-4 md:p-5"
        loading={loading}
        loadingText="Loading rubrics and submissions…"
        loadedText="Workspace loaded."
        error={loadError}
        onRetry={retry}
      />
      {ready && submissions.length === 0 && (
        <p className="panel p-4 md:p-5 text-muted-foreground">
          No submissions yet. {rubric ? "Add one under New submission." : "Save a rubric, then open New submission."}
        </p>
      )}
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
    </SplitPage>
  );
}
