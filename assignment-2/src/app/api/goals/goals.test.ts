import { afterEach, describe, expect, it, vi } from "vitest";
import { useTestDatabase } from "../../../../test/mongo";
import { PATCH } from "./[id]/route";
import { GET, POST } from "./route";

useTestDatabase();
afterEach(() => vi.useRealTimers());

const validGoal = {
  subject: "React",
  topics: ["Hooks", "Routing"],
  deadline: "2026-12-31",
  hoursPerDay: 1.5,
  proficiency: "Beginner",
};

function jsonRequest(method: string, body: unknown): Request {
  return new Request("http://localhost/api/goals", { method, body: JSON.stringify(body) });
}

async function createGoal(changes: Record<string, unknown> = {}) {
  const response = await POST(jsonRequest("POST", { ...validGoal, ...changes }));
  return { status: response.status, body: await response.json() };
}

async function patchGoal(id: string, body: unknown) {
  const response = await PATCH(jsonRequest("PATCH", body), { params: Promise.resolve({ id }) });
  return { status: response.status, body: await response.json() };
}

async function listGoals() {
  const response = await GET();
  return response.json();
}

describe("POST /api/goals", () => {
  it("saves a valid goal", async () => {
    const { status, body } = await createGoal({ subject: "  React  " });

    expect(status).toBe(201);
    expect(body).toMatchObject({
      ...validGoal,
      deadline: "2026-12-31T00:00:00.000Z",
      status: "active",
    });
    expect(body.updatedAt).toEqual(expect.any(String));
  });

  it("accepts a full ISO deadline", async () => {
    const { body } = await createGoal({ deadline: "2026-12-31T18:30:00+05:30" });
    expect(body.deadline).toBe("2026-12-31T13:00:00.000Z");
  });

  it.each([
    ["subject", " "],
    ["subject", "a".repeat(121)],
    ["topics", []],
    ["topics", new Array(11).fill("Hooks")],
    ["topics", ["a".repeat(61)]],
    ["deadline", "soon"],
    ["deadline", "2026-02-30"],
    ["deadline", "2026-13-01"],
    ["deadline", "2026-02-30T10:00:00Z"],
    ["deadline", "2026-12-31T10:00:00"],
    ["deadline", 1798675200000],
    ["hoursPerDay", 0],
    ["hoursPerDay", 25],
    ["hoursPerDay", "2"],
    ["proficiency", "Expert"],
    ["proficiency", undefined],
  ])("rejects %s %j with a 400 naming the field", async (field, value) => {
    const { status, body } = await createGoal({ [field]: value });

    expect(status).toBe(400);
    expect(body.error).toContain(field);
    expect(await listGoals()).toEqual([]);
  });
});

describe("GET /api/goals", () => {
  it("lists goals newest first", async () => {
    await createGoal({ subject: "First" });
    await createGoal({ subject: "Second" });

    expect(await listGoals()).toMatchObject([{ subject: "Second" }, { subject: "First" }]);
  });
});

describe("PATCH /api/goals/[id]", () => {
  it("changes the sent fields and bumps updatedAt", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T10:00:00Z") });
    const { body: goal } = await createGoal();
    vi.setSystemTime(new Date("2026-12-27T11:00:00Z"));

    const { status, body } = await patchGoal(goal._id, {
      hoursPerDay: 2,
      status: "completed",
      createdAt: "2000-01-01",
    });

    expect(status).toBe(200);
    expect(body).toMatchObject({
      subject: "React",
      hoursPerDay: 2,
      status: "completed",
      createdAt: "2026-12-27T10:00:00.000Z",
      updatedAt: "2026-12-27T11:00:00.000Z",
    });
  });

  it("gives each edit within one millisecond a later updatedAt", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T10:00:00Z") });
    const { body: goal } = await createGoal();

    const { body: first } = await patchGoal(goal._id, { hoursPerDay: 2 });
    const { body: second } = await patchGoal(goal._id, { hoursPerDay: 3 });

    expect([goal.updatedAt, first.updatedAt, second.updatedAt]).toEqual([
      "2026-12-27T10:00:00.000Z",
      "2026-12-27T10:00:00.001Z",
      "2026-12-27T10:00:00.002Z",
    ]);
    expect(await listGoals()).toEqual([second]);
  });

  it("moves updatedAt when the sent value is unchanged", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-27T10:00:00Z") });
    const { body: goal } = await createGoal();

    const { body } = await patchGoal(goal._id, { hoursPerDay: goal.hoursPerDay });

    expect(Date.parse(body.updatedAt)).toBeGreaterThan(Date.parse(goal.updatedAt));
    expect(await listGoals()).toEqual([body]);
  });

  it.each([{}, { owner: "Bish1" }, { hoursPerDay: 0 }, { subject: null }, { status: "paused" }])(
    "rejects %j with a 400 and changes nothing",
    async (changes) => {
      const { body: goal } = await createGoal();

      expect((await patchGoal(goal._id, changes)).status).toBe(400);
      expect(await listGoals()).toEqual([goal]);
    },
  );

  it("returns 404 for an unknown ID", async () => {
    expect((await patchGoal("507f1f77bcf86cd799439011", { hoursPerDay: 2 })).status).toBe(404);
  });

  it("returns 400 for a malformed ID", async () => {
    expect((await patchGoal("abc", { hoursPerDay: 2 })).status).toBe(400);
  });
});
