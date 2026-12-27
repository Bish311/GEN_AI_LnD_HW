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
import { requestJson } from "@/lib/api-client";
import { nonEmptyLines } from "@/lib/lines";
import { experienceLevels, type Profile } from "../types";
import { RequestStatus, useRequest } from "@/components/request-status";

type ProfileFormProps = { loading: boolean; first: boolean; onSaved: (profile: Profile) => void };

export function ProfileForm({ loading, first, onSaved }: ProfileFormProps) {
  const { busy, message, error, run } = useRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const body = {
      role: String(form.get("role")),
      experienceLevel: String(form.get("experienceLevel")),
      topics: nonEmptyLines(String(form.get("topics"))),
    };
    run("Saving the profile…", "Profile saved.", async () => {
      onSaved(await requestJson<Profile>("/api/profiles", "POST", body));
      element.reset();
    });
  }

  // Read-only, not disabled, while saving: the form resets afterwards and focus must not drop.
  return (
    <form onSubmit={submit} aria-labelledby="profile-heading" className="flex flex-col gap-4 pt-2">
      <div className="flex flex-col gap-2">
        <Label htmlFor="role">Role</Label>
        <Input id="role" name="role" maxLength={120} readOnly={busy} required />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="experienceLevel">Experience level</Label>
        <Select name="experienceLevel" defaultValue="Beginner" disabled={busy}>
          <SelectTrigger id="experienceLevel">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {experienceLevels.map((level) => (
              <SelectItem key={level} value={level}>
                {level}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="topics">Topics</Label>
        <Textarea
          id="topics"
          name="topics"
          aria-describedby="topics-hint"
          readOnly={busy}
          required
        />
        <p id="topics-hint" className="text-sm text-muted-foreground">
          One per line, up to 10, each up to 60 characters.
        </p>
      </div>
      <Button
        type="submit"
        variant={first ? "default" : "outline"}
        className="h-10 self-start px-4"
        disabled={busy || loading}
        focusableWhenDisabled
      >
        Save profile
      </Button>
      <RequestStatus message={message} error={error} />
    </form>
  );
}
