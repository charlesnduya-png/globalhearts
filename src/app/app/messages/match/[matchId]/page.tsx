"use client";

import { useParams, useRouter } from "next/navigation";
import { ChatView } from "@/components/chat/ChatView";

export default function MatchChatPage() {
  const params = useParams();
  const router = useRouter();
  const matchId = params.matchId as string;

  return (
    <ChatView
      type="match"
      chatId={matchId}
      onBack={() => router.push("/app/messages")}
    />
  );
}
