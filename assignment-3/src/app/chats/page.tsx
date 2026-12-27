import { ChatWorkspace } from "@/features/chats/components/chat-workspace";

export default function ChatsPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Chats</h1>
        <p className="text-muted-foreground">These chats disappear when you refresh or leave this page.</p>
      </div>
      <ChatWorkspace endpoint="/api/tutor/chat" />
    </div>
  );
}
