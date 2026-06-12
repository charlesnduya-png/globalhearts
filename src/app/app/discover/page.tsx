"use client";

import { useEffect, useState, useCallback } from "react";
import { X, Heart, Sparkles, RefreshCw } from "lucide-react";
import { ProfileCard, type ProfileData } from "@/components/profile/ProfileCard";
import { Button } from "@/components/ui/Button";
import { motion, AnimatePresence } from "framer-motion";

type DiscoverProfile = ProfileData & { userId: string };

export default function DiscoverPage() {
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [matchPopup, setMatchPopup] = useState<{
    name: string;
    photoUrl: string;
    matchId: string;
  } | null>(null);

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/discover");
      const data = await res.json();
      if (res.ok) {
        setProfiles(data.profiles);
        setIndex(0);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  async function handleAction(action: "like" | "pass") {
    const current = profiles[index];
    if (!current || actionLoading) return;

    setActionLoading(true);
    try {
      const res = await fetch("/api/likes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId: current.userId, action }),
      });
      const data = await res.json();

      if (data.matched && data.match) {
        setMatchPopup({
          name: data.match.name,
          photoUrl: data.match.photoUrl,
          matchId: data.match.id,
        });
      }

      setIndex((i) => i + 1);
    } finally {
      setActionLoading(false);
    }
  }

  const current = profiles[index];
  const noMore = !loading && index >= profiles.length;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-rose-400" />
          <p className="mt-4 text-slate-400">Finding people for you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-white">Discover</h1>
        <p className="text-sm text-slate-400">People from around the world</p>
      </div>

      {noMore ? (
        <div className="glass flex flex-col items-center rounded-3xl p-10 text-center">
          <Sparkles className="mb-4 h-12 w-12 text-rose-400" />
          <h2 className="mb-2 text-xl font-semibold text-white">You&apos;re all caught up!</h2>
          <p className="mb-6 text-slate-400">
            Check back later for new people, or review your matches.
          </p>
          <Button onClick={fetchProfiles}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait">
            {current && (
              <motion.div
                key={current.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, x: -100 }}
                transition={{ duration: 0.2 }}
              >
                <ProfileCard profile={current} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-center gap-6">
            <button
              onClick={() => handleAction("pass")}
              disabled={actionLoading}
              className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/20 bg-white/5 text-slate-300 transition hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
              aria-label="Pass"
            >
              <X className="h-8 w-8" />
            </button>
            <button
              onClick={() => handleAction("like")}
              disabled={actionLoading}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-rose-600 text-white shadow-lg shadow-rose-500/30 transition hover:scale-105 hover:shadow-rose-500/50 disabled:opacity-50"
              aria-label="Like"
            >
              <Heart className="h-10 w-10 fill-white" />
            </button>
          </div>

          <p className="mt-4 text-center text-xs text-slate-500">
            {profiles.length - index} people remaining
          </p>
        </>
      )}

      {matchPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-strong w-full max-w-sm rounded-3xl p-8 text-center"
          >
            <Sparkles className="mx-auto mb-4 h-10 w-10 text-rose-400" />
            <h2 className="mb-2 text-2xl font-bold text-white">It&apos;s a Match!</h2>
            <p className="mb-6 text-slate-300">
              You and <span className="font-semibold text-rose-300">{matchPopup.name}</span> liked
              each other
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={matchPopup.photoUrl}
              alt={matchPopup.name}
              className="mx-auto mb-6 h-24 w-24 rounded-full object-cover ring-4 ring-rose-500/30"
            />
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setMatchPopup(null)}
              >
                Keep Swiping
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  window.location.href = `/app/messages/match/${matchPopup.matchId}`;
                }}
              >
                Send Message
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
