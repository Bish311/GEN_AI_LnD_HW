import { loadHistory, saveTurn } from "@/features/history/mongo-memory";
import { readChatInput } from "@/features/tutor/chat-input";
import { buildTurn } from "@/features/tutor/turn";
import { connectDb } from "@/lib/db";
import { handleRoute } from "@/lib/http";
import { generateText } from "@/lib/llm";

export async function POST(request: Request): Promise<Response> {
  return handleRoute(async () => {
    const { conversationId, prompt } = await readChatInput(request);
    await connectDb();
    const response = await generateText(buildTurn(await loadHistory(conversationId), prompt));
    await saveTurn(conversationId, prompt, response);
    return Response.json({ conversationId, response });
  });
}
