import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnswerReview } from "@/features/interview/answer-review";
import { InterviewProfile } from "@/features/interview/interview-profile";
import { useTestDatabase } from "../../../../test/mongo";
import { GET as history } from "./[id]/reviews/route";
import { GET, POST } from "./route";

useTestDatabase();

const unknownId = "507f1f77bcf86cd799439011";
const profile = {
  role: "Frontend Developer",
  experienceLevel: "Intermediate" as const,
  topics: ["JavaScript", "React", "browser APIs"],
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T10:00:00Z") });
  return () => vi.useRealTimers();
});

async function create(body: unknown) {
  const request = new Request("http://localhost/api/profiles", {
    method: "POST",
    body: JSON.stringify(body),
  });
  const response = await POST(request);
  return { status: response.status, body: await response.json() };
}

async function reviewsOf(id: string) {
  const response = await history(new Request("http://localhost/api/profiles"), {
    params: Promise.resolve({ id }),
  });
  return { status: response.status, body: await response.json() };
}

describe("POST /api/profiles", () => {
  it("saves a profile", async () => {
    const { status, body } = await create(profile);

    expect(status).toBe(201);
    expect(body).toMatchObject(profile);
    expect(await InterviewProfile.countDocuments()).toBe(1);
  });

  it.each([
    { role: " " },
    { role: "a".repeat(121) },
    { experienceLevel: "Expert" },
    { experienceLevel: undefined },
    { topics: [] },
    { topics: "React" },
    { topics: Array.from({ length: 11 }, () => "React") },
    { topics: ["a".repeat(61)] },
  ])("rejects a bad profile %#", async (changes) => {
    expect((await create({ ...profile, ...changes })).status).toBe(400);
    expect(await InterviewProfile.countDocuments()).toBe(0);
  });
});

describe("InterviewProfile", () => {
  it("refuses an empty topic list", async () => {
    await expect(InterviewProfile.create({ ...profile, topics: [] })).rejects.toThrow("topics");
  });
});

describe("GET /api/profiles", () => {
  it("lists profiles newest first", async () => {
    await create(profile);
    vi.setSystemTime(new Date("2026-12-27T11:00:00Z"));
    await create({ ...profile, role: "Backend Developer" });

    const response = await GET();

    expect(await response.json()).toMatchObject([
      { role: "Backend Developer" },
      { role: "Frontend Developer" },
    ]);
  });
});

describe("GET /api/profiles/:id/reviews", () => {
  it("returns only the selected profile's reviews, newest first", async () => {
    const mine = await InterviewProfile.create(profile);
    const other = await InterviewProfile.create({ ...profile, role: "Backend Developer" });
    const review = { answer: "A function with its scope", feedback: "Correctness: yes" };
    await AnswerReview.create({ ...review, profileId: mine.id, question: "Older" });
    vi.setSystemTime(new Date("2026-12-27T11:00:00Z"));
    await AnswerReview.create({ ...review, profileId: other.id, question: "Not mine" });
    await AnswerReview.create({ ...review, profileId: mine.id, question: "Newer" });

    const { status, body } = await reviewsOf(mine.id);

    expect(status).toBe(200);
    expect(body).toMatchObject([{ question: "Newer" }, { question: "Older" }]);
    expect(body).toHaveLength(2);
  });

  it.each([
    ["abc", 400],
    [unknownId, 404],
  ])("answers profile ID %s with %i", async (id, status) => {
    expect((await reviewsOf(id)).status).toBe(status);
  });
});
