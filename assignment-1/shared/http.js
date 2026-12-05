import express from "express";
import { logError } from "./logger.js";

export function createJsonApp() {
  const app = express();
  app.use(express.json());
  return app;
}

export function finishJsonApp(app) {
  app.use((error, req, res, next) => {
    if (error.type === "entity.parse.failed") {
      return res.status(400).json({ error: "Request body must be valid JSON" });
    }
    logError("error", error.message);
    return res.status(500).json({ error: "Internal server error" });
  });
  return app;
}

export function sendAnswer(res, text, failureMessage) {
  const answer = typeof text === "string" ? text.trim() : "";
  if (!answer) {
    return res.status(502).json({ error: failureMessage });
  }
  return res.json({ response: answer });
}

export function sendUpstreamFailure(res, error, failureMessage) {
  logError("upstream", error.message);
  return res.status(502).json({ error: failureMessage });
}
