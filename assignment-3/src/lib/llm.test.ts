import { AIMessage } from "@langchain/core/messages";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UpstreamError } from "./errors";
import { generateText, type ChatMessage } from "./llm";

const fake = vi.hoisted(() => ({ construct: vi.fn(), invoke: vi.fn() }));

vi.mock("@langchain/openrouter", () => ({
  ChatOpenRouter: class {
    constructor(fields: unknown) {
      fake.construct(fields);
    }
    invoke = fake.invoke;
  },
}));

const messages: ChatMessage[] = [{ role: "user", content: "hello" }];

function reply(content: string, finishReason = "stop") {
  return new AIMessage({ content, response_metadata: { finish_reason: finishReason } });
}

beforeEach(() => {
  vi.stubEnv("OPENROUTER_API_KEY", "test-key");
  vi.stubEnv("OPENROUTER_MODEL", "test/made-up-model");
  vi.stubEnv("OPENROUTER_REASONING_EFFORT", "");
  fake.construct.mockReset();
  fake.invoke.mockReset().mockResolvedValue(reply(" ok "));
});

describe("generateText", () => {
  it("returns the trimmed reply", async () => {
    await expect(generateText(messages)).resolves.toBe("ok");
    expect(fake.invoke).toHaveBeenCalledWith(messages, { signal: expect.any(AbortSignal) });
  });

  it("configures the client from the environment with retries off", async () => {
    await generateText(messages);
    const fields = fake.construct.mock.calls[0][0];
    expect(fields).toMatchObject({
      apiKey: "test-key",
      model: "test/made-up-model",
      temperature: 0.2,
      maxTokens: 8192,
      maxRetries: 0,
    });
    expect(fields).not.toHaveProperty("modelKwargs");
  });

  it("sends the reasoning effort only when set", async () => {
    vi.stubEnv("OPENROUTER_REASONING_EFFORT", "low");
    await generateText(messages);
    expect(fake.construct.mock.calls[0][0]).toMatchObject({
      modelKwargs: { reasoning: { effort: "low" } },
    });
  });

  it("rejects an empty reply", async () => {
    fake.invoke.mockResolvedValue(reply("   "));
    await expect(generateText(messages)).rejects.toThrow(UpstreamError);
  });

  it.each(["length", "content_filter", "error"])(
    "rejects a partial reply with finish reason %s",
    async (reason) => {
      fake.invoke.mockResolvedValue(reply("half an ans", reason));
      const result = generateText(messages);
      await expect(result).rejects.toThrow(UpstreamError);
      await expect(result).rejects.toThrow(reason);
    },
  );

  it("limits a call to 90 seconds", async () => {
    const timeout = vi.spyOn(AbortSignal, "timeout");
    await generateText(messages);
    expect(timeout).toHaveBeenCalledWith(90_000);
    expect(fake.invoke.mock.calls[0][1].signal).toBe(timeout.mock.results[0].value);
  });

  it("turns a provider failure into UpstreamError", async () => {
    fake.invoke.mockRejectedValue(new Error("rate limited"));
    const result = generateText(messages);
    await expect(result).rejects.toThrow(UpstreamError);
    await expect(result).rejects.toThrow("rate limited");
  });

  it("drops provider metadata, which can quote the prompt", async () => {
    fake.invoke.mockRejectedValue(new Error('Flagged | metadata: {"input":"user-marker-text"}'));
    const error = await generateText(messages).catch((caught: unknown) => caught);
    expect(error).toMatchObject({ message: "Model call failed: Flagged" });
  });

  it.each(["OPENROUTER_API_KEY", "OPENROUTER_MODEL"])(
    "fails before building the client when %s is missing",
    async (name) => {
      vi.stubEnv(name, "");
      const error = await generateText(messages).catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(UpstreamError);
      expect(String(error)).toContain(name);
      expect(fake.construct).not.toHaveBeenCalled();
    },
  );
});
