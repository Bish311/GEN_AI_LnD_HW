import { readConversation } from "@/features/history/mongo-memory";
import { requireConversationId } from "@/features/tutor/chat-input";
import { connectDb } from "@/lib/db";
import { HttpError } from "@/lib/errors";
import { handleRoute } from "@/lib/http";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  return handleRoute(async () => {
    const conversationId = requireConversationId((await params).id);
    await connectDb();
    const messages = await readConversation(conversationId);
    if (!messages) throw new HttpError(404, "Conversation not found");
    return Response.json({ conversationId, messages });
  });
}
