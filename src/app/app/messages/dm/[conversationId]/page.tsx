"use client";

import { useParams, useRouter } from "next/navigation";
import { ChatView } from "@/components/chat/ChatView";

export default function DmChatPage() {
  const params = useParams();
  const router = useRouter();
  const conversationId = params.conversationId as string;

  return (
    <ChatView
      type="dm"
      chatId={conversationId}
      onBack={() => router.push("/app/messages")}
    />
  );
}
