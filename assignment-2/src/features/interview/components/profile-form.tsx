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
import { experienceLevels, type Profile } from "../types";
import { RequestStatus, useRequest } from "./request-status";

type ProfileFormProps = { loading: boolean; onSaved: (profile: Profile) => void };

export function ProfileForm({ loading, onSaved }: ProfileFormProps) {
  const { busy, message, error, run } = useRequest();

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    const topics: string[] = [];
    for (const line of String(form.get("topics")).split("\n")) {
      if (line.trim()) topics.push(line.trim());
    }
    const body = {
      role: String(form.get("role")),
      experienceLevel: String(form.get("experienceLevel")),
      topics,
    };
    run("Saving the profile…", "Profile saved.", async () => {
      onSaved(await requestJson<Profile>("/api/profiles", "POST", body));
      element.reset();
    });
  }

  // Read-only, not disabled, while saving: the form resets afterwards and focus must not drop.
  return (
    <section aria-labelledby="profile-heading" className="rounded-md border bg-card p-4 md:p-6">
      <h2 id="profile-heading" className="text-lg font-semibold">
        New profile
      </h2>
      <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="role">Role</Label>
          <Input id="role" name="role" maxLength={120} readOnly={busy} required />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="experienceLevel">Experience level</Label>
          <Select name="experienceLevel" defaultValue="Beginner" disabled={busy}>
            <SelectTrigger id="experienceLevel" className="w-full">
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
        <Button type="submit" className="self-start" disabled={busy || loading} focusableWhenDisabled>
          Save profile
        </Button>
        <RequestStatus message={message} error={error} />
      </form>
    </section>
  );
}
