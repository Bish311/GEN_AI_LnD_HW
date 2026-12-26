import mongoose from "mongoose";
import { describe, expect, it, vi } from "vitest";
import { useTestDatabase } from "../../test/mongo";
import { connectDb } from "./db";

useTestDatabase();

const Note = mongoose.model("Note", new mongoose.Schema({ text: String }));

describe("connectDb", () => {
  // Runs first: nothing has cached a connection yet.
  it("connects on the call after a failed attempt", async () => {
    await mongoose.disconnect();
    const connect = vi.spyOn(mongoose, "connect").mockRejectedValueOnce(new Error("refused"));

    await expect(connectDb()).rejects.toThrow("refused");
    await connectDb();

    expect(connect).toHaveBeenCalledTimes(2);
    expect(mongoose.connection.readyState).toBe(1);
  });
});

describe("useTestDatabase", () => {
  it("stores documents", async () => {
    await Note.create({ text: "kept until the next test" });
    expect(await Note.countDocuments()).toBe(1);
  });

  it("starts each test empty", async () => {
    expect(await Note.countDocuments()).toBe(0);
  });
});
