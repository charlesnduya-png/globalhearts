"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { X, Heart, Sparkles, RefreshCw, Calendar } from "lucide-react";
import { ProfileCard, type ProfileData } from "@/components/profile/ProfileCard";
import { DateRequestsPanel } from "@/components/dates/DateRequestsPanel";
import { Button } from "@/components/ui/Button";
import { authFetch } from "@/lib/api";
import { useLivePoll } from "@/hooks/useLivePoll";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

type DiscoverProfile = ProfileData & { userId: string };

export default function DiscoverPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
        </div>
      }
    >
      <DiscoverPageContent />
    </Suspense>
  );
}

function DiscoverPageContent() {
  const searchParams = useSearchParams();
  const initialTab =
    searchParams.get("tab") === "requests" ? "requests" : "discover";
  const [tab, setTab] = useState<"discover" | "requests">(initialTab);
  const [pendingCount, setPendingCount] = useState(0);
  const [profiles, setProfiles] = useState<DiscoverProfile[]>([]);
  const [index, setIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [fetchError, setFetchError] = useState("");
  const [matchPopup, setMatchPopup] = useState<{
    name: string;
    photoUrl: string;
    matchId: string;
  } | null>(null);

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setFetchError("");
    try {
      const res = await authFetch("/api/discover");
      const data = await res.json();
      if (!res.ok) {
        if (data.needsOnboarding) {
          setFetchError("onboarding");
        } else if (res.status === 401) {
          setFetchError("auth");
        } else {
          setFetchError(data.error || "Could not load profiles");
        }
        setProfiles([]);
        return;
      }
      setProfiles(data.profiles);
      setIndex(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfiles();
  }, [fetchProfiles]);

  useEffect(() => {
    authFetch("/api/date-requests")
      .then((r) => r.json())
      .then((data) => {
        if (data.pendingCount !== undefined) setPendingCount(data.pendingCount);
      })
      .catch(() => {});
  }, []);

  const refreshDateRequests = useCallback(() => {
    authFetch("/api/date-requests")
      .then((r) => r.json())
      .then((data) => {
        if (data.pendingCount !== undefined) setPendingCount(data.pendingCount);
      })
      .catch(() => {});
  }, []);

  useLivePoll(refreshDateRequests, 8_000);

  useEffect(() => {
    if (searchParams.get("tab") === "requests") setTab("requests");
  }, [searchParams]);

  async function handleAction(action: "like" | "pass") {
    const current = profiles[index];
    if (!current || actionLoading) return;

    setActionLoading(true);
    try {
      const res = await authFetch("/api/likes", {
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
  const noMore = !loading && !fetchError && index >= profiles.length;

  if (tab === "requests") {
    return (
      <div className="mx-auto max-w-xl">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-white">Date</h1>
          <p className="text-sm text-slate-400">
            Accept requests, plan meetings worldwide
          </p>
        </div>

        <TabBar
          tab={tab}
          pendingCount={pendingCount}
          onDiscover={() => setTab("discover")}
          onRequests={() => setTab("requests")}
        />

        <DateRequestsPanel onPendingCountChange={setPendingCount} />
      </div>
    );
  }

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

  if (fetchError === "onboarding") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg text-white">Complete your profile to start dating</p>
        <p className="mt-2 text-sm text-slate-400">Add your photo and preferences first</p>
        <Link href="/onboarding" className="btn-primary mt-6">
          Complete Profile
        </Link>
      </div>
    );
  }

  if (fetchError === "auth") {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-lg text-white">Please log in to discover people</p>
        <Link href="/login" className="btn-primary mt-6">
          Log In
        </Link>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <p className="text-red-400">{fetchError}</p>
        <Button onClick={fetchProfiles} className="mt-4">
          Try Again
        </Button>
      </div>
    );
  }

  if (noMore) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <Sparkles className="mb-4 h-12 w-12 text-rose-400" />
        <h2 className="text-xl font-bold text-white">You&apos;re all caught up!</h2>
        <p className="mt-2 max-w-sm text-slate-400">
          Check back later for new people, or explore the world feed to connect globally.
        </p>
        <div className="mt-6 flex gap-3">
          <Button variant="secondary" onClick={fetchProfiles}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
          <Link href="/app/explore" className="btn-primary">
            Explore People
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-sm">
      <div className="mb-4 text-center">
        <h1 className="text-2xl font-bold text-white">Date</h1>
        <p className="text-sm text-slate-400">Swipe to find your match worldwide</p>
      </div>

      <TabBar
        tab={tab}
        pendingCount={pendingCount}
        onDiscover={() => setTab("discover")}
        onRequests={() => setTab("requests")}
      />

      <div className="relative mx-auto aspect-[3/4] max-h-[520px]">
        <AnimatePresence mode="wait">
          {current && (
            <motion.div
              key={current.userId}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, x: -100 }}
              className="absolute inset-0"
            >
              <ProfileCard profile={current} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-8 flex items-center justify-center gap-6">
        <button
          onClick={() => handleAction("pass")}
          disabled={actionLoading}
          className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/20 bg-white/5 text-red-400 transition hover:border-red-400/50 hover:bg-red-500/10 disabled:opacity-50"
        >
          <X className="h-8 w-8" />
        </button>
        <button
          onClick={() => handleAction("like")}
          disabled={actionLoading}
          className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600 text-white shadow-lg shadow-rose-500/30 transition hover:scale-105 disabled:opacity-50"
        >
          <Heart className="h-10 w-10 fill-white" />
        </button>
      </div>

      {matchPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="glass-strong w-full max-w-sm rounded-3xl p-8 text-center">
            <Sparkles className="mx-auto mb-4 h-12 w-12 text-rose-400" />
            <h2 className="text-2xl font-bold text-white">It&apos;s a Match!</h2>
            <p className="mt-2 text-slate-300">
              You and {matchPopup.name} liked each other
            </p>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={matchPopup.photoUrl}
              alt={matchPopup.name}
              className="mx-auto mt-4 h-24 w-24 rounded-full object-cover ring-4 ring-rose-500/30"
            />
            <div className="mt-6 flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setMatchPopup(null)}
              >
                Keep Swiping
              </Button>
              <Link
                href={`/app/messages/match/${matchPopup.matchId}`}
                className="btn-primary flex-1"
                onClick={() => setMatchPopup(null)}
              >
                Send Message
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TabBar({
  tab,
  pendingCount,
  onDiscover,
  onRequests,
}: {
  tab: "discover" | "requests";
  pendingCount: number;
  onDiscover: () => void;
  onRequests: () => void;
}) {
  return (
    <div className="mb-6 flex gap-2 rounded-full bg-white/5 p-1">
      <button
        type="button"
        onClick={onDiscover}
        className={cn(
          "flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-medium transition",
          tab === "discover"
            ? "bg-rose-500/20 text-rose-300"
            : "text-slate-400 hover:text-white"
        )}
      >
        <Heart className="h-4 w-4" />
        Discover
      </button>
      <button
        type="button"
        onClick={onRequests}
        className={cn(
          "relative flex flex-1 items-center justify-center gap-1.5 rounded-full py-2.5 text-sm font-medium transition",
          tab === "requests"
            ? "bg-violet-500/20 text-violet-300"
            : "text-slate-400 hover:text-white"
        )}
      >
        <Calendar className="h-4 w-4" />
        Requests
        {pendingCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
            {pendingCount > 9 ? "9+" : pendingCount}
          </span>
        )}
      </button>
    </div>
  );
}
