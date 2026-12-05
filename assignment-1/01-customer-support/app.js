import { TONES } from "./policies.js";
import { buildSupportPrompt } from "./prompt.js";
import { requireText } from "../shared/validate.js";
import { createJsonApp, finishJsonApp, sendAnswer, sendUpstreamFailure } from "../shared/http.js";

const FAILURE_MESSAGE = "Could not generate a reply. Try again later.";

export function createApp({ generateReply }) {
  const app = createJsonApp();

  app.post("/support/reply", async (req, res) => {
    const error = requireText(req.body, ["customerName", "complaint", "tone"]);
    if (error) {
      return res.status(400).json({ error });
    }
    const tone = req.body.tone.trim().toLowerCase();
    if (!TONES.includes(tone)) {
      return res.status(400).json({ error: `tone must be one of: ${TONES.join(", ")}` });
    }
    try {
      const prompt = buildSupportPrompt({
        customerName: req.body.customerName.trim(),
        complaint: req.body.complaint.trim(),
        tone,
      });
      return sendAnswer(res, await generateReply(prompt), FAILURE_MESSAGE);
    } catch (upstreamError) {
      return sendUpstreamFailure(res, upstreamError, FAILURE_MESSAGE);
    }
  });

  return finishJsonApp(app);
}
