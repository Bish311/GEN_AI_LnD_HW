import { ChatWorkspace } from "@/features/chats/components/chat-workspace";

export default function HistoryPage() {
  return (
    <ChatWorkspace
      title="Saved history"
      note="Saved in the local database. A conversation ID is not a login: anyone who can open this app can read and continue these chats."
      endpoint="/api/ai/chat"
      savedChats
    />
  );
}
