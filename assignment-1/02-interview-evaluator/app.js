import { buildEvaluationMessages } from "./prompt.js";
import { requireText } from "../shared/validate.js";
import { messageText } from "../shared/final-text.js";
import { createJsonApp, finishJsonApp, sendAnswer, sendUpstreamFailure } from "../shared/http.js";

const REQUIRED_FIELDS = ["topic", "difficulty", "question", "candidateAnswer"];
const FAILURE_MESSAGE = "Could not evaluate the answer. Try again later.";

function validate(body) {
  const error = requireText(body, REQUIRED_FIELDS);
  if (error || body.referenceAnswer === undefined) {
    return error;
  }
  return requireText(body, ["referenceAnswer"]);
}

export function createApp({ llm }) {
  const app = createJsonApp();

  app.post("/interview/evaluate", async (req, res) => {
    const error = validate(req.body);
    if (error) {
      return res.status(400).json({ error });
    }
    const { topic, difficulty, question, candidateAnswer, referenceAnswer } = req.body;
    try {
      const reply = await llm.invoke(
        buildEvaluationMessages({
          topic: topic.trim(),
          difficulty: difficulty.trim(),
          question: question.trim(),
          candidateAnswer: candidateAnswer.trim(),
          referenceAnswer: referenceAnswer?.trim(),
        }),
      );
      return sendAnswer(res, messageText(reply), FAILURE_MESSAGE);
    } catch (upstreamError) {
      return sendUpstreamFailure(res, upstreamError, FAILURE_MESSAGE);
    }
  });

  return finishJsonApp(app);
}
