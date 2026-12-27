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
import type { Profile } from "../types";
import { PracticePanel } from "./practice-panel";
import { ProfileForm } from "./profile-form";
import { messageOf, RequestStatus } from "./request-status";
import { ReviewHistory } from "./review-history";

function profileName(profile: Profile): string {
  return `${profile.role}, ${profile.experienceLevel}`;
}

export function InterviewWorkspace() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [profileId, setProfileId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const profile = profiles.find((item) => item._id === profileId);

  useEffect(() => {
    requestJson<Profile[]>("/api/profiles")
      .then((loaded) => {
        setProfiles(loaded);
        setProfileId(loaded[0]?._id ?? "");
      })
      .catch((caught: unknown) => setLoadError(messageOf(caught)))
      .finally(() => setLoading(false));
  }, []);

  function addProfile(saved: Profile) {
    setProfiles((current) => [saved, ...current]);
    setProfileId(saved._id);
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

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="practice">Practice</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>
        {/* Kept mounted so typed text and questions survive a tab change. */}
        <TabsContent value="profile" keepMounted>
          <ProfileForm loading={loading} onSaved={addProfile} />
        </TabsContent>
        <TabsContent value="practice" keepMounted>
          {profiles.map((item) => (
            <div key={item._id} hidden={item._id !== profileId}>
              <PracticePanel profileId={item._id} />
            </div>
          ))}
          {!profile && noProfile}
        </TabsContent>
        <TabsContent value="history">
          {profile ? <ReviewHistory key={profile._id} profileId={profile._id} /> : noProfile}
        </TabsContent>
      </Tabs>
    </div>
  );
}
