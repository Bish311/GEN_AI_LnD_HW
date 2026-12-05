import { requireText } from "./validate.js";
import { finalAgentText } from "./final-text.js";
import { logToolCall } from "./tool-log.js";
import { createJsonApp, finishJsonApp, sendAnswer, sendUpstreamFailure } from "./http.js";

export function toolCallsIn(result) {
  const calls = [];
  for (const message of result?.messages ?? []) {
    for (const call of message.tool_calls ?? []) {
      calls.push({ name: call.name, args: call.args });
    }
  }
  return calls;
}

export function logAgentToolCalls(result) {
  for (const call of toolCallsIn(result)) {
    logToolCall(call.name, call.args);
  }
}

export function createAgentChatApp({ path, agent, failureMessage, selectAgent = () => ({ agent }) }) {
  const app = createJsonApp();
  app.post(path, async (req, res) => {
    const error = requireText(req.body, ["prompt"]);
    if (error) {
      return res.status(400).json({ error });
    }
    const selection = selectAgent(req.body);
    if (selection.error) {
      return res.status(400).json({ error: selection.error });
    }
    try {
      const result = await selection.agent.invoke({ messages: [{ role: "user", content: req.body.prompt }] });
      logAgentToolCalls(result);
      return sendAnswer(res, finalAgentText(result), failureMessage);
    } catch (upstreamError) {
      return sendUpstreamFailure(res, upstreamError, failureMessage);
    }
  });
  return finishJsonApp(app);
}
