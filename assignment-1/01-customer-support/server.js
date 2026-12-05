import { GoogleGenAI } from "@google/genai";
import { createApp } from "./app.js";
import { MODEL_NAME, PORTS, THINKING_LEVEL, requireEnv } from "../shared/config.js";
import { logInfo } from "../shared/logger.js";

const ai = new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") });

async function generateReply(prompt) {
  const result = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      temperature: 0.3,
      thinkingConfig: { thinkingLevel: THINKING_LEVEL.toUpperCase() },
    },
  });
  return result.text ?? "";
}

createApp({ generateReply }).listen(PORTS.a1, () => {
  logInfo(`Customer support API listening on http://localhost:${PORTS.a1}`);
});
