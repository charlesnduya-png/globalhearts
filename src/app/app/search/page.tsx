"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { UserCard, type UserCardData } from "@/components/feed/UserCard";
import { authFetch } from "@/lib/api";

export default function SearchPage() {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<UserCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const runSearch = useCallback(async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) {
      setUsers([]);
      setSearched(false);
      return;
    }

    setLoading(true);
    setSearched(true);
    try {
      const res = await authFetch(`/api/users?q=${encodeURIComponent(trimmed)}`);
      const data = await res.json();
      if (res.ok) setUsers(data.users || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => runSearch(query), 300);
    return () => clearTimeout(timer);
  }, [query, runSearch]);

  function handleFollow(userId: string, following: boolean, count: number) {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === userId ? { ...u, isFollowing: following, followerCount: count } : u
      )
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-2 text-2xl font-bold text-white">{t("searchTitle")}</h1>
      <p className="mb-6 text-sm text-slate-400">{t("searchDesc")}</p>

      <div className="relative mb-6">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("searchPlaceholder")}
          autoFocus
          className="input-field w-full py-3.5 pl-12 pr-12 text-base"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {!searched && !query && (
        <div className="glass rounded-2xl p-10 text-center">
          <Search className="mx-auto mb-4 h-12 w-12 text-slate-600" />
          <p className="text-sm text-slate-400">{t("searchHint")}</p>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-12">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
        </div>
      )}

      {!loading && searched && users.length === 0 && (
        <div className="glass rounded-2xl p-10 text-center">
          <p className="text-sm text-slate-400">{t("searchNoResults")}</p>
        </div>
      )}

      {!loading && users.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2">
          {users.map((user) => (
            <UserCard key={user.id} user={user} onFollow={handleFollow} />
          ))}
        </div>
      )}
    </div>
  );
}
