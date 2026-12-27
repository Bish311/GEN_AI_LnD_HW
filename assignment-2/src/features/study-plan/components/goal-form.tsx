import type { SubmitEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isoDay } from "@/lib/format";
import { proficiencies, type Goal } from "../types";

export type GoalValues = Pick<
  Goal,
  "subject" | "topics" | "deadline" | "hoursPerDay" | "proficiency"
>;

type GoalFormProps = { goal?: Goal; busy: boolean; onSave: (values: GoalValues) => void };

export function GoalForm({ goal, busy, onSave }: GoalFormProps) {
  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const topics: string[] = [];
    for (const line of String(form.get("topics")).split("\n")) {
      if (line.trim()) topics.push(line.trim());
    }
    onSave({
      subject: String(form.get("subject")),
      topics,
      deadline: String(form.get("deadline")),
      hoursPerDay: Number(form.get("hoursPerDay")),
      proficiency: String(form.get("proficiency")),
    });
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-3 border-t pt-4">
      <h3 className="font-medium">{goal ? "Edit goal" : "New goal"}</h3>
      <div className="flex flex-col gap-2">
        <Label htmlFor="subject">Subject</Label>
        <Input
          id="subject"
          name="subject"
          defaultValue={goal?.subject}
          maxLength={120}
          readOnly={busy}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="topics">Topics</Label>
        <Textarea
          id="topics"
          name="topics"
          aria-describedby="topics-hint"
          defaultValue={goal?.topics.join("\n")}
          readOnly={busy}
          required
        />
        <p id="topics-hint" className="text-sm text-muted-foreground">
          One per line, up to 10.
        </p>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="deadline">Deadline</Label>
        <Input
          id="deadline"
          name="deadline"
          type="date"
          defaultValue={goal && isoDay(goal.deadline)}
          readOnly={busy}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="hoursPerDay">Hours per day</Label>
        <Input
          id="hoursPerDay"
          name="hoursPerDay"
          type="number"
          min={0.5}
          max={24}
          step="any"
          defaultValue={goal?.hoursPerDay}
          readOnly={busy}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="proficiency">Proficiency</Label>
        <Select name="proficiency" defaultValue={goal?.proficiency ?? "Beginner"} disabled={busy}>
          <SelectTrigger id="proficiency" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {proficiencies.map((level) => (
              <SelectItem key={level} value={level}>
                {level}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button
        type="submit"
        variant={goal ? "outline" : "default"}
        className="self-start"
        disabled={busy}
        focusableWhenDisabled
      >
        {goal ? "Save changes" : "Save goal"}
      </Button>
    </form>
  );
}
