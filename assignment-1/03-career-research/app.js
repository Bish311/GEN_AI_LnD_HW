import { buildProfileMessage } from "./prompt.js";
import { requireStringArray, requireText } from "../shared/validate.js";
import { finalAgentText } from "../shared/final-text.js";
import { logAgentToolCalls } from "../shared/agent-chat.js";
import { createJsonApp, finishJsonApp, sendAnswer, sendUpstreamFailure } from "../shared/http.js";

const SEARCH_TOOL = "tavily_search";
const MAX_WEEKS = 12;
const FAILURE_MESSAGE = "Career research failed because the search service or model is unavailable. Try again later.";
const NO_EVIDENCE_MESSAGE = "No search evidence was retrieved, so no market analysis was produced. Try again later.";

function validate(body) {
  const error = requireText(body, ["targetRole", "experienceLevel", "location"]);
  if (error) {
    return error;
  }
  const skillsError = requireStringArray(body.currentSkills, "currentSkills");
  if (skillsError) {
    return skillsError;
  }
  const weeks = body.weeksAvailable;
  if (weeks !== undefined && !(Number.isInteger(weeks) && weeks >= 1 && weeks <= MAX_WEEKS)) {
    return `weeksAvailable must be an integer from 1 to ${MAX_WEEKS}`;
  }
  return null;
}

function isSuccessfulSearch(message) {
  if (message.type !== "tool" || message.name !== SEARCH_TOOL || message.status === "error") {
    return false;
  }
  try {
    const content = typeof message.content === "string" ? JSON.parse(message.content) : message.content;
    return !content?.error;
  } catch {
    return true;
  }
}

export function countSuccessfulSearches(result) {
  let count = 0;
  for (const message of result?.messages ?? []) {
    if (isSuccessfulSearch(message)) {
      count += 1;
    }
  }
  return count;
}

export function createApp({ agent }) {
  const app = createJsonApp();

  app.post("/career/analyze", async (req, res) => {
    const error = validate(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const profile = buildProfileMessage({
      targetRole: req.body.targetRole.trim(),
      currentSkills: req.body.currentSkills.map((skill) => skill.trim()),
      experienceLevel: req.body.experienceLevel.trim(),
      location: req.body.location.trim(),
      weeksAvailable: req.body.weeksAvailable,
    });
    try {
      const result = await agent.invoke({ messages: [{ role: "user", content: profile }] });
      logAgentToolCalls(result);
      if (countSuccessfulSearches(result) === 0) {
        return res.status(502).json({ error: NO_EVIDENCE_MESSAGE });
      }
      return sendAnswer(res, finalAgentText(result), FAILURE_MESSAGE);
    } catch (upstreamError) {
      return sendUpstreamFailure(res, upstreamError, FAILURE_MESSAGE);
    }
  });

  return finishJsonApp(app);
}
