import { ChatWorkspace } from "@/features/chats/components/chat-workspace";

export default function HistoryPage() {
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4">
      <div>
        <h1 className="text-2xl font-semibold">Saved history</h1>
        <p className="text-muted-foreground">
          These chats are saved in the local database and stay after a refresh. A conversation ID is not a login: anyone
          who can open this app can read and continue them.
        </p>
      </div>
      <ChatWorkspace endpoint="/api/ai/chat" savedChats />
    </div>
  );
}
