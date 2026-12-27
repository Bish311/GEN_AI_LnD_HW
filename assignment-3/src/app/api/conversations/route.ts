import { listConversations } from "@/features/history/mongo-memory";
import { connectDb } from "@/lib/db";
import { handleRoute } from "@/lib/http";

export async function GET(): Promise<Response> {
  return handleRoute(async () => {
    await connectDb();
    return Response.json(await listConversations());
  });
}
