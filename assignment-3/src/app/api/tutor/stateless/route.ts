import { readChatInput } from "@/features/tutor/chat-input";
import { buildTurn } from "@/features/tutor/turn";
import { handleRoute } from "@/lib/http";
import { generateText } from "@/lib/llm";

export async function POST(request: Request): Promise<Response> {
  return handleRoute(async () => {
    const { conversationId, prompt } = await readChatInput(request);
    const response = await generateText(buildTurn([], prompt));
    return Response.json({ conversationId, response });
  });
}
