import { readChatInput } from "@/features/tutor/chat-input";
import { appendTurn, getHistory } from "@/features/tutor/map-memory";
import { buildTurn } from "@/features/tutor/turn";
import { handleRoute } from "@/lib/http";
import { generateText } from "@/lib/llm";

export async function POST(request: Request): Promise<Response> {
  return handleRoute(async () => {
    const { conversationId, prompt } = await readChatInput(request);
    const response = await generateText(buildTurn(getHistory(conversationId), prompt));
    appendTurn(conversationId, prompt, response);
    return Response.json({ conversationId, response });
  });
}
