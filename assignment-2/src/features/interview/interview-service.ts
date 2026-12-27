import { connectDb } from "@/lib/db";
import { HttpError, UpstreamError } from "@/lib/errors";
import { generateText, type ChatMessage } from "@/lib/llm";
import { requireObjectId, requireText } from "@/lib/validate";
import { AnswerReview } from "./answer-review";
import { buildEvaluatorMessages } from "./evaluator-prompt";
import { InterviewProfile } from "./interview-profile";
import { buildInterviewerMessages } from "./interviewer-prompt";
import { PracticeSet } from "./practice-set";

const maxModelText = 20_000;

export async function findProfile(profileId: string) {
  await connectDb();
  const profile = await InterviewProfile.findById(profileId);
  if (!profile) throw new HttpError(404, "Profile not found");
  return profile;
}

async function generateBounded(messages: ChatMessage[]): Promise<string> {
  const text = await generateText(messages);
  if (text.length > maxModelText) throw new UpstreamError("Model reply is too long");
  return text;
}

function requireQuestionCount(value: unknown): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 1 || value > 10) {
    throw new HttpError(400, "questionCount must be a whole number from 1 to 10");
  }
  return value;
}

export async function generatePracticeSet(body: Record<string, unknown>) {
  const profileId = requireObjectId(body.profileId, "profileId");
  const questionCount = requireQuestionCount(body.questionCount);
  const profile = await findProfile(profileId);
  const questionsText = await generateBounded(buildInterviewerMessages(profile, questionCount));
  return PracticeSet.create({ profileId, questionsText });
}

export async function reviewAnswer(body: Record<string, unknown>) {
  const profileId = requireObjectId(body.profileId, "profileId");
  const question = requireText(body.question, "question", 1000);
  const answer = requireText(body.answer, "answer", 5000);
  const profile = await findProfile(profileId);
  const feedback = await generateBounded(buildEvaluatorMessages(profile, question, answer));
  return AnswerReview.create({ profileId, question, answer, feedback });
}
