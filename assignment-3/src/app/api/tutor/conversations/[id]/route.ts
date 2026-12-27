import { requireConversationId } from "@/features/tutor/chat-input";
import { clearConversation } from "@/features/tutor/map-memory";
import { handleRoute } from "@/lib/http";

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  return handleRoute(async () => {
    const { id } = await params;
    clearConversation(requireConversationId(id));
    return new Response(null, { status: 204 });
  });
}
