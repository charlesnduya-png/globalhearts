"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Image from "next/image";
import { ArrowLeft, Send, Phone, Video } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { authFetch } from "@/lib/api";
import { CHAT_POLL_MS } from "@/lib/live-refresh";
import { useLivePoll } from "@/hooks/useLivePoll";
import { startVoiceCall, startVideoCall } from "@/components/voice/VoiceCallManager";
import { AvatarWithStatus } from "@/components/presence/AvatarWithStatus";
import { OnlineStatusBadge } from "@/components/presence/OnlineStatusBadge";

type Message = {
  id: string;
  content: string;
  createdAt: string;
  isMine: boolean;
};

type ChatViewProps = {
  type: "dm" | "match";
  chatId: string;
  onBack: () => void;
};

export function ChatView({ type, chatId, onBack }: ChatViewProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [otherUser, setOtherUser] = useState<{
    id: string;
    name: string;
    photoUrl: string;
    isOnline?: boolean;
  } | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const apiBase =
    type === "dm" ? `/api/conversations/${chatId}` : `/api/messages/${chatId}`;

  const loadMessages = useCallback(async () => {
    const res = await authFetch(apiBase);
    const data = await res.json();
    if (res.ok) {
      setMessages(data.messages);
      const other =
        type === "dm" ? data.conversation.otherUser : data.match.otherUser;
      setOtherUser(other);
    }
    setLoading(false);
  }, [apiBase, type]);

  useEffect(() => {
    setLoading(true);
    loadMessages();
  }, [loadMessages]);

  useLivePoll(loadMessages, CHAT_POLL_MS);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    setSending(true);
    const content = input.trim();
    setInput("");

    try {
      const res = await authFetch(apiBase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessages((prev) => [...prev, data.message]);
      }
    } finally {
      setSending(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col md:h-[calc(100vh-6rem)]">
      <div className="glass mb-4 flex items-center gap-3 rounded-2xl p-3">
        <button
          onClick={onBack}
          className="rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        {otherUser && (
          <>
            <AvatarWithStatus online={otherUser.isOnline} className="h-10 w-10" indicatorSize="sm">
              <div className="relative h-10 w-10 overflow-hidden rounded-full">
                <Image
                  src={otherUser.photoUrl}
                  alt={otherUser.name}
                  fill
                  className="object-cover"
                  sizes="40px"
                />
              </div>
            </AvatarWithStatus>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold text-white">{otherUser.name}</h2>
                <OnlineStatusBadge online={otherUser.isOnline} />
              </div>
              <p className="text-xs text-slate-500">
                {otherUser.isOnline ? "Active now" : "Voice or video call"}
              </p>
            </div>
            <button
              onClick={() =>
                startVoiceCall(otherUser.id, {
                  id: otherUser.id,
                  name: otherUser.name,
                  photoUrl: otherUser.photoUrl,
                })
              }
              className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/20 text-green-400 transition hover:bg-green-500/30"
              title="Voice call"
            >
              <Phone className="h-5 w-5" />
            </button>
            <button
              onClick={() =>
                startVideoCall(otherUser.id, {
                  id: otherUser.id,
                  name: otherUser.name,
                  photoUrl: otherUser.photoUrl,
                })
              }
              className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/20 text-violet-400 transition hover:bg-violet-500/30"
              title="Video call"
            >
              <Video className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl p-2">
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center text-center text-slate-500">
            <p>Say hello! Text, follow, like &amp; comment across the globe 🌍</p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.isMine ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${
                msg.isMine
                  ? "rounded-br-md bg-gradient-to-r from-rose-500 to-rose-600 text-white"
                  : "rounded-bl-md bg-white/10 text-slate-200"
              }`}
            >
              {msg.content}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} className="mt-4 flex gap-2">
        <input
          className="input-field flex-1"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a message..."
          maxLength={1000}
        />
        <Button type="submit" disabled={!input.trim()} loading={sending}>
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
