"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MessageCircle, Phone } from "lucide-react";
import { startVoiceCall } from "@/components/voice/VoiceCallManager";

type Conversation = {
  id: string;
  type: "dm" | "match";
  user: {
    id: string;
    name: string;
    photoUrl: string;
    city: string;
    country: string;
  };
  lastMessage: { content: string; isMine: boolean } | null;
};

export default function MessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/conversations")
      .then((r) => r.json())
      .then((data) => setConversations(data.conversations || []))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Messages</h1>
        <p className="text-sm text-slate-400">
          Text anyone · Voice call from any chat
        </p>
      </div>

      {conversations.length === 0 ? (
        <div className="glass flex flex-col items-center rounded-2xl p-12 text-center">
          <MessageCircle className="mb-4 h-12 w-12 text-slate-600" />
          <h2 className="mb-2 text-lg font-semibold text-white">No messages yet</h2>
          <p className="text-slate-400">
            Visit someone&apos;s profile in Explore and tap Message to start chatting.
          </p>
          <Link href="/app/explore" className="btn-primary mt-6 text-sm">
            Explore People
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => (
            <div
              key={`${conv.type}-${conv.id}`}
              className="glass card-hover flex items-center gap-4 rounded-2xl p-4"
            >
              <Link
                href={
                  conv.type === "dm"
                    ? `/app/messages/dm/${conv.id}`
                    : `/app/messages/match/${conv.id}`
                }
                className="flex min-w-0 flex-1 items-center gap-4"
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full">
                  <Image
                    src={conv.user.photoUrl}
                    alt={conv.user.name}
                    fill
                    className="object-cover"
                    sizes="48px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-white">{conv.user.name}</h3>
                    {conv.type === "match" && (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] text-rose-300">
                        Match
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {conv.user.city}, {conv.user.country}
                  </p>
                  <p className="truncate text-sm text-slate-400">
                    {conv.lastMessage
                      ? `${conv.lastMessage.isMine ? "You: " : ""}${conv.lastMessage.content}`
                      : "Start a conversation..."}
                  </p>
                </div>
              </Link>
              <button
                onClick={() =>
                  startVoiceCall(conv.user.id, {
                    id: conv.user.id,
                    name: conv.user.name,
                    photoUrl: conv.user.photoUrl,
                  })
                }
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/20 text-green-400 transition hover:bg-green-500/30"
                title="Voice call"
              >
                <Phone className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
