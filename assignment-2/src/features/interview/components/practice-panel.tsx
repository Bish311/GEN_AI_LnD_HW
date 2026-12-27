import { useEffect, useId, useRef, useState, type SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { requestJson } from "@/lib/api-client";
import type { Questions, Review } from "../types";
import { ModelText } from "@/components/model-text";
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
  const reviewButton = useRef<HTMLButtonElement>(null);
  const evaluationStatus = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    // The status line sits under the button, which may be at the window's bottom edge.
    // With the button out of view, the user has moved elsewhere and the page must not jump.
    const button = reviewButton.current?.getBoundingClientRect();
    if (review && button && button.top >= 0 && button.bottom <= window.innerHeight) {
      evaluationStatus.current?.scrollIntoView({ block: "nearest" });
    }
  }, [review]);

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
    <div className="flex flex-col gap-10">
      <section aria-labelledby={`${id}questions`}>
        <h2 id={`${id}questions`} className="text-lg font-semibold">
          Questions
        </h2>
        <form onSubmit={generate} className="mt-3 flex flex-col gap-2">
          <Label htmlFor={`${id}count`}>Number of questions (1 to 10)</Label>
          <div className="flex flex-wrap items-center gap-3">
            <Input
              id={`${id}count`}
              name="questionCount"
              type="number"
              min={1}
              max={10}
              step={1}
              defaultValue={5}
              className="w-20"
              required
            />
            <Button
              type="submit"
              variant={questions ? "outline" : "default"}
              className="h-10 px-4"
              disabled={generation.busy}
              focusableWhenDisabled
            >
              Generate questions
            </Button>
          </div>
          <RequestStatus message={generation.message} error={generation.error} />
        </form>
        {questions && (
          <div className="mt-6">
            <ModelText text={questions.questionsText} />
          </div>
        )}
      </section>

      <section aria-labelledby={`${id}answer`} className="border-t pt-8">
        <h2 id={`${id}answer`} className="text-lg font-semibold">
          Your answer
        </h2>
        <form onSubmit={submitAnswer} className="mt-3 flex flex-col gap-4">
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
          <Button
            ref={reviewButton}
            type="submit"
            variant={questions ? "default" : "outline"}
            className="h-10 self-start px-4"
            disabled={evaluation.busy}
            focusableWhenDisabled
          >
            Review answer
          </Button>
          <RequestStatus ref={evaluationStatus} message={evaluation.message} error={evaluation.error} />
        </form>
        {review && (
          <div className="mt-8">
            <h3 className="text-lg font-semibold">Feedback</h3>
            <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">
              Question: {review.question}
            </p>
            <div className="mt-4">
              <ModelText text={review.feedback} />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
