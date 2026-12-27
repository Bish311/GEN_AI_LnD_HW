"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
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
import { messageOf, RequestStatus, type RequestState } from "@/components/request-status";
import { ReviewHistory } from "./review-history";

function profileName(profile: Profile): string {
  return `${profile.role}, ${profile.experienceLevel}`;
}

export function InterviewWorkspace() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState("profile");
  const [reviewStates, setReviewStates] = useState<Record<string, RequestState>>({});
  const reviewState = reviewStates[profileId];
  const elsewhere = tab === "practice" ? undefined : reviewState;
  const profile = profiles.find((item) => item._id === profileId);

  useEffect(() => {
    requestJson<Profile[]>("/api/profiles")
      .then((loaded) => {
        setProfiles((current) => mergeById(current, loaded));
        setProfileId((current) => current || (loaded[0]?._id ?? ""));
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

  function changeTab(next: string) {
    // A finished result is seen on Practice, so it is not announced again after leaving it.
    if ((next === "practice" || tab === "practice") && reviewState && !reviewState.busy) {
      setReviewStates((current) => ({ ...current, [profileId]: { ...reviewState, message: "", error: "" } }));
    }
    setTab(next);
  }

  const noProfile = !loading && !loadError && (
    <p className="text-sm text-muted-foreground">Save a profile on the Profile tab first.</p>
  );

  return (
    <div className="mt-4 flex flex-col gap-4">
      <RequestStatus
        message={loading ? "Loading profiles…" : loadError ? "" : "Profiles loaded."}
        error={loadError}
      />
      {loadError && (
        <Button variant="outline" className="self-start" onClick={retry}>
          Try again
        </Button>
      )}

      {profile && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="profile-picker">Profile</Label>
          <Select value={profile._id} onValueChange={(id) => setProfileId(id ?? "")}>
            <SelectTrigger id="profile-picker" className="w-full max-w-md bg-card">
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
          <p className="text-sm break-words text-muted-foreground">
            Topics: {profile.topics.join(", ")}
          </p>
        </div>
      )}

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="practice">Practice</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        {/* The Practice panel is hidden on other tabs, so its review result shows here. */}
        <RequestStatus
          message={elsewhere?.message ?? ""}
          error={elsewhere?.error ? `Review not saved. ${elsewhere.error}` : ""}
        />
        {/* Kept mounted so typed text and questions survive a tab change. */}
        <TabsContent value="profile" keepMounted>
          <ProfileForm loading={loading} onSaved={addProfile} />
        </TabsContent>
        <TabsContent value="practice" keepMounted>
          {profiles.map((item) => (
            <div key={item._id} hidden={item._id !== profileId}>
              <PracticePanel
                profileId={item._id}
                onReview={(state) =>
                  setReviewStates((current) => ({ ...current, [item._id]: state }))
                }
              />
            </div>
          ))}
          {!profile && noProfile}
        </TabsContent>
        <TabsContent value="history">
          {/* A new key when a review starts or ends makes History read the database again. */}
          {profile ? (
            <ReviewHistory key={`${profile._id} ${reviewState?.busy}`} profileId={profile._id} />
          ) : (
            noProfile
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
