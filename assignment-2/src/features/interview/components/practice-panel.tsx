import { useId, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestJson } from "@/lib/api-client";
import type { Questions, Review } from "../types";
import { RequestStatus, useRequest, type RequestState } from "@/components/request-status";

type PracticePanelProps = {
  profileId: string;
  onGeneration: (state: RequestState) => void;
  onReview: (state: RequestState) => void;
};

// One panel per profile, so a late reply and typed text stay with their own profile.
export function PracticePanel(props: PracticePanelProps) {
  const { profileId, onGeneration, onReview } = props;
  const [questions, setQuestions] = useState<Questions>();
  const [review, setReview] = useState<Review>();
  const generation = useRequest(onGeneration);
  const evaluation = useRequest(onReview);
  const id = useId();

  function generate(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const questionCount = Number(new FormData(event.currentTarget).get("questionCount"));
    const progress = "Writing the questions. This can take a minute.";
    generation.run(progress, "Questions ready.", async () => {
      const body = { profileId, questionCount };
      setQuestions(await requestJson<Questions>("/api/practice/generate", "POST", body));
    });
  }

  function submitAnswer(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      profileId,
      question: String(form.get("question")),
      answer: String(form.get("answer")),
    };
    const progress = "Reviewing the answer. This can take a minute.";
    evaluation.run(progress, "Feedback saved.", async () => {
      setReview(undefined);
      setReview(await requestJson<Review>("/api/practice/review", "POST", body));
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <section aria-labelledby={`${id}questions`} className="rounded-md border bg-card p-4 md:p-6">
        <h2 id={`${id}questions`} className="text-lg font-semibold">
          Questions
        </h2>
        <form onSubmit={generate} className="mt-3 flex flex-col gap-2">
          <Label htmlFor={`${id}count`}>Number of questions (1 to 10)</Label>
          <Input
            id={`${id}count`}
            name="questionCount"
            type="number"
            min={1}
            max={10}
            step={1}
            defaultValue={5}
            className="w-24"
            required
          />
          <Button
            type="submit"
            variant={questions ? "outline" : "default"}
            className="self-start"
            disabled={generation.busy}
            focusableWhenDisabled
          >
            Generate questions
          </Button>
          <RequestStatus message={generation.message} error={generation.error} />
        </form>
        {questions && (
          <p className="mt-2 max-w-[70ch] text-base leading-7 break-words whitespace-pre-wrap">
            {questions.questionsText}
          </p>
        )}
      </section>

      <section aria-labelledby={`${id}answer`} className="rounded-md border bg-card p-4 md:p-6">
        <h2 id={`${id}answer`} className="text-lg font-semibold">
          Your answer
        </h2>
        <form onSubmit={submitAnswer} className="mt-3 flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}question`}>Question</Label>
            <Textarea
              id={`${id}question`}
              name="question"
              aria-describedby={`${id}question-hint`}
              maxLength={1000}
              required
            />
            <p id={`${id}question-hint`} className="text-sm text-muted-foreground">
              Paste or type one question, up to 1,000 characters.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${id}reply`}>Answer</Label>
            <Textarea
              id={`${id}reply`}
              name="answer"
              aria-describedby={`${id}reply-hint`}
              maxLength={5000}
              className="min-h-32"
              required
            />
            <p id={`${id}reply-hint`} className="text-sm text-muted-foreground">
              Up to 5,000 characters.
            </p>
          </div>
          <Button type="submit" className="self-start" disabled={evaluation.busy} focusableWhenDisabled>
            Review answer
          </Button>
          <RequestStatus message={evaluation.message} error={evaluation.error} />
        </form>
        {review && (
          <div className="mt-2 border-t pt-4">
            <h3 className="font-medium">Feedback</h3>
            <p className="mt-1 max-w-[70ch] text-sm break-words whitespace-pre-wrap text-muted-foreground">
              Question: {review.question}
            </p>
            <p className="mt-2 max-w-[70ch] text-base leading-7 break-words whitespace-pre-wrap">
              {review.feedback}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
