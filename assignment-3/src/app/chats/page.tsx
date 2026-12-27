import { ChatWorkspace } from "@/features/chats/components/chat-workspace";

export default function ChatsPage() {
  return (
    <ChatWorkspace
      title="Chats"
      note="These chats disappear when you refresh or leave this page."
      endpoint="/api/tutor/chat"
    />
  );
}
