"use client";

import { useEffect, useState } from "react";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { requestJson } from "@/lib/api-client";
import { mergeById } from "@/lib/merge-by-id";
import type { Profile } from "../types";
import { PracticePanel } from "./practice-panel";
import { ProfileForm } from "./profile-form";
import { LoadStatus, messageOf, RequestStatus, type RequestState } from "@/components/request-status";
import { SplitPage, summaryStyle } from "@/components/split-page";
import { ReviewHistory } from "./review-history";

type Results = { generation?: RequestState; review?: RequestState };

function profileName(profile: Profile): string {
  return `${profile.role}, ${profile.experienceLevel}`;
}

function withoutText(state?: RequestState): RequestState | undefined {
  return state && !state.busy ? { ...state, message: "", error: "" } : state;
}

function failure(label: string, error?: string): string {
  return error ? `${label} ${error}` : "";
}

export function InterviewWorkspace() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState("practice");
  const [creating, setCreating] = useState(false);
  const [results, setResults] = useState<Record<string, Results>>({});
  const [lastProfileId, setLastProfileId] = useState(profileId);
  const reviewBusy = results[profileId]?.review?.busy;
  const elsewhere = tab === "practice" ? undefined : results[profileId];
  const generationError = failure("Questions not generated.", elsewhere?.generation?.error);
  const reviewError = failure("Review not saved.", elsewhere?.review?.error);
  const profile = profiles.find((item) => item._id === profileId);

  useEffect(() => {
    requestJson<Profile[]>("/api/profiles")
      .then((loaded) => {
        setProfiles((current) => mergeById(current, loaded));
        setProfileId((current) => current || (loaded[0]?._id ?? ""));
        if (loaded.length === 0) setCreating(true);
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, [attempt]);

  function retry() {
    // The button unmounts, so focus moves to the page heading first.
    document.getElementById("interview-heading")?.focus();
    setLoading(true);
    setLoadError("");
    setAttempt(attempt + 1);
  }

  function addProfile(saved: Profile) {
    setProfiles((current) => mergeById([saved], current));
    setProfileId(saved._id);
  }

  function report(id: string, change: Results) {
    setResults((current) => ({ ...current, [id]: { ...current[id], ...change } }));
  }

  // A finished result that was on screen is not announced a second time.
  function forgetFinished(id: string) {
    setResults((current) => {
      const { generation, review } = current[id] ?? {};
      const seen = { generation: withoutText(generation), review: withoutText(review) };
      return { ...current, [id]: seen };
    });
  }

  // Checked here because both the picker and a newly saved profile change the selection.
  if (lastProfileId !== profileId) {
    setLastProfileId(profileId);
    forgetFinished(lastProfileId);
  }

  function changeTab(next: string) {
    // A finished result is seen on Practice, so it is not announced again after leaving it.
    if (next === "practice" || tab === "practice") forgetFinished(profileId);
    setTab(next);
  }

  const noProfile = !loading && !loadError && (
    <p className="text-muted-foreground">Save a profile first, under New profile.</p>
  );

  const side = (
    <div className="panel p-4 md:p-5 flex flex-col gap-6">
      {profile && (
        <div className="flex flex-col gap-3">
          <Label htmlFor="profile-picker" className="text-base font-semibold">
            Profile
          </Label>
          <Select value={profile._id} onValueChange={(id) => setProfileId(id ?? "")}>
            <SelectTrigger id="profile-picker">
              <SelectValue>{() => profileName(profile)}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {profiles.map((item) => (
                <SelectItem key={item._id} value={item._id}>
                  {profileName(item)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-sm wrap-anywhere text-muted-foreground">
            Topics: {profile.topics.join(", ")}
          </p>
        </div>
      )}
      <details open={creating} onToggle={(event) => setCreating(event.currentTarget.open)}>
        <summary className={summaryStyle}>
          <h2 id="profile-heading" className="inline">
            New profile
          </h2>
        </summary>
        <ProfileForm loading={loading} first={!loading && profiles.length === 0} onSaved={addProfile} />
      </details>
    </div>
  );

  return (
    <SplitPage headingId="interview-heading" title="Interview prep" side={side}>
      <LoadStatus
        className="panel p-4 md:p-5"
        loading={loading}
        loadingText="Loading profiles…"
        loadedText="Profiles loaded."
        error={loadError}
        onRetry={retry}
      />
      <Tabs value={tab} onValueChange={changeTab} className="panel p-4 md:p-5">
        <TabsList>
          <TabsTrigger value="practice">Practice</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        {/* The Practice panel is hidden on the other tab, so its results show here. */}
        <RequestStatus
          message={`${elsewhere?.generation?.message ?? ""} ${elsewhere?.review?.message ?? ""}`.trim()}
          error={`${generationError} ${reviewError}`.trim()}
        />
        {/* Kept mounted so typed text and questions survive a tab change. */}
        <TabsContent value="practice" keepMounted>
          {profiles.map((item) => (
            <div key={item._id} hidden={item._id !== profileId}>
              <PracticePanel
                profileId={item._id}
                onGeneration={(generation) => report(item._id, { generation })}
                onReview={(review) => report(item._id, { review })}
              />
            </div>
          ))}
          {!profile && noProfile}
        </TabsContent>
        <TabsContent value="history">
          {/* A new key when a review starts or ends makes History read the database again. */}
          {profile ? (
            <ReviewHistory key={`${profile._id} ${reviewBusy}`} profileId={profile._id} />
          ) : (
            noProfile
          )}
        </TabsContent>
      </Tabs>
    </SplitPage>
  );
}
