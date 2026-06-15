"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, MessageCircle } from "lucide-react";
import { authFetch } from "@/lib/api";

type Match = {
  id: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    photoUrl: string;
    city: string;
    country: string;
  };
  lastMessage: {
    content: string;
    createdAt: string;
    isMine: boolean;
  } | null;
};

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch("/api/matches")
      .then((r) => r.json())
      .then((data) => setMatches(data.matches || []))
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
        <h1 className="text-2xl font-bold text-white">Your Matches</h1>
        <p className="text-sm text-slate-400">
          {matches.length} {matches.length === 1 ? "connection" : "connections"}
        </p>
      </div>

      {matches.length === 0 ? (
        <div className="glass flex flex-col items-center rounded-2xl p-12 text-center">
          <Heart className="mb-4 h-12 w-12 text-slate-600" />
          <h2 className="mb-2 text-lg font-semibold text-white">No matches yet</h2>
          <p className="text-slate-400">
            Keep discovering — your perfect match might be one swipe away!
          </p>
          <Link href="/app/discover" className="btn-primary mt-6 text-sm">
            Start Discovering
          </Link>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {matches.map((match) => (
            <Link
              key={match.id}
              href={`/app/messages/match/${match.id}`}
              className="glass card-hover flex items-center gap-4 rounded-2xl p-4"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full ring-2 ring-rose-500/30">
                <Image
                  src={match.user.photoUrl}
                  alt={match.user.name}
                  fill
                  className="object-cover"
                  sizes="64px"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold text-white">{match.user.name}</h3>
                <p className="text-xs text-slate-500">
                  {match.user.city}, {match.user.country}
                </p>
                {match.lastMessage ? (
                  <p className="mt-1 truncate text-sm text-slate-400">
                    {match.lastMessage.isMine ? "You: " : ""}
                    {match.lastMessage.content}
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-rose-400">Say hello! 👋</p>
                )}
              </div>
              <MessageCircle className="h-5 w-5 shrink-0 text-slate-500" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
