"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  Check,
  X,
  MapPin,
  Clock,
  Heart,
} from "lucide-react";
import { authFetch } from "@/lib/api";
import { countryFlag, timeAgo } from "@/lib/social";
import { ScheduleDateModal } from "./ScheduleDateModal";
import { cn } from "@/lib/utils";

type DateUser = {
  id: string;
  name: string;
  age: number;
  photoUrl: string;
  city: string;
  country: string;
  countryCode: string;
};

export type DateRequestItem = {
  id: string;
  status: string;
  message: string;
  meetingPlace: string | null;
  meetingCountry: string | null;
  meetingTime: string | null;
  createdAt: string;
  isIncoming: boolean;
  isOutgoing: boolean;
  otherUser: DateUser | null;
};

export function DateRequestsPanel({
  onPendingCountChange,
}: {
  onPendingCountChange?: (count: number) => void;
}) {
  const [incoming, setIncoming] = useState<DateRequestItem[]>([]);
  const [outgoing, setOutgoing] = useState<DateRequestItem[]>([]);
  const [accepted, setAccepted] = useState<DateRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [scheduleRequest, setScheduleRequest] = useState<DateRequestItem | null>(
    null
  );

  const loadRequests = useCallback(async () => {
    try {
      const res = await authFetch("/api/date-requests");
      const data = await res.json();
      if (res.ok) {
        setIncoming(data.incoming || []);
        setOutgoing(data.outgoing || []);
        setAccepted(data.accepted || []);
        onPendingCountChange?.(data.pendingCount || 0);
      }
    } finally {
      setLoading(false);
    }
  }, [onPendingCountChange]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  async function respond(requestId: string, action: "accept" | "decline") {
    setActionId(requestId);
    try {
      const res = await authFetch(`/api/date-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (res.ok) await loadRequests();
    } finally {
      setActionId(null);
    }
  }

  function formatMeetingTime(iso: string) {
    try {
      return new Date(iso).toLocaleString(undefined, {
        weekday: "short",
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
    } catch {
      return iso;
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
      </div>
    );
  }

  const isEmpty =
    incoming.length === 0 && outgoing.length === 0 && accepted.length === 0;

  if (isEmpty) {
    return (
      <div className="glass flex flex-col items-center rounded-2xl p-12 text-center">
        <Heart className="mb-4 h-12 w-12 text-slate-600" />
        <h2 className="mb-2 text-lg font-semibold text-white">No date requests</h2>
        <p className="max-w-sm text-sm text-slate-400">
          Visit someone&apos;s profile and tap &quot;Request a Date&quot; to invite
          them out. Requests will appear here.
        </p>
        <Link href="/app/explore" className="btn-primary mt-6 text-sm">
          Find People
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {incoming.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-rose-400">
            Requests for you ({incoming.length})
          </h2>
          <div className="space-y-3">
            {incoming.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                actionId={actionId}
                onAccept={() => respond(req.id, "accept")}
                onDecline={() => respond(req.id, "decline")}
              />
            ))}
          </div>
        </section>
      )}

      {outgoing.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-violet-400">
            Sent requests ({outgoing.length})
          </h2>
          <div className="space-y-3">
            {outgoing.map((req) => (
              <div key={req.id} className="glass rounded-2xl p-4">
                <div className="flex items-center gap-3">
                  {req.otherUser && (
                    <Link
                      href={`/app/users/${req.otherUser.id}`}
                      className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full"
                    >
                      <Image
                        src={req.otherUser.photoUrl}
                        alt={req.otherUser.name}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </Link>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white">
                      Waiting for {req.otherUser?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      Sent {timeAgo(req.createdAt)}
                    </p>
                    {req.message && (
                      <p className="mt-1 text-sm text-slate-400">
                        &ldquo;{req.message}&rdquo;
                      </p>
                    )}
                  </div>
                  <span className="rounded-full bg-amber-500/20 px-3 py-1 text-xs font-medium text-amber-300">
                    Pending
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {accepted.length > 0 && (
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-emerald-400">
            Confirmed dates ({accepted.length})
          </h2>
          <div className="space-y-3">
            {accepted.map((req) => (
              <div key={req.id} className="glass rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  {req.otherUser && (
                    <Link
                      href={`/app/users/${req.otherUser.id}`}
                      className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-emerald-500/30"
                    >
                      <Image
                        src={req.otherUser.photoUrl}
                        alt={req.otherUser.name}
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    </Link>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-white">
                      Date with {req.otherUser?.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {countryFlag(req.otherUser?.countryCode || "")}{" "}
                      {req.otherUser?.city}, {req.otherUser?.country}
                    </p>

                    {req.meetingPlace && req.meetingCountry && req.meetingTime ? (
                      <div className="mt-3 space-y-1.5 rounded-xl bg-emerald-500/10 p-3 text-sm">
                        <p className="flex items-center gap-1.5 text-emerald-200">
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          {req.meetingPlace}, {req.meetingCountry}
                        </p>
                        <p className="flex items-center gap-1.5 text-emerald-200/80">
                          <Clock className="h-3.5 w-3.5 shrink-0" />
                          {formatMeetingTime(req.meetingTime)}
                        </p>
                      </div>
                    ) : (
                      <p className="mt-2 text-sm text-slate-400">
                        No meeting plan yet — schedule a time and place.
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => setScheduleRequest(req)}
                      className="mt-3 flex items-center gap-1.5 rounded-full bg-rose-500/20 px-4 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/30"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      {req.meetingTime ? "Update plan" : "Schedule meeting"}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {scheduleRequest?.otherUser && (
        <ScheduleDateModal
          requestId={scheduleRequest.id}
          otherName={scheduleRequest.otherUser.name}
          onClose={() => setScheduleRequest(null)}
          onScheduled={() => {
            setScheduleRequest(null);
            loadRequests();
          }}
        />
      )}
    </div>
  );
}

function RequestCard({
  request,
  actionId,
  onAccept,
  onDecline,
}: {
  request: DateRequestItem;
  actionId: string | null;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const user = request.otherUser;
  const busy = actionId === request.id;

  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-start gap-3">
        {user && (
          <Link
            href={`/app/users/${user.id}`}
            className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full ring-2 ring-rose-500/30"
          >
            <Image
              src={user.photoUrl}
              alt={user.name}
              fill
              className="object-cover"
              sizes="56px"
            />
          </Link>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-white">
            {user?.name} wants to go on a date
          </p>
          <p className="text-xs text-slate-500">
            {countryFlag(user?.countryCode || "")} {user?.city}, {user?.country}
          </p>
          {request.message && (
            <p className="mt-2 text-sm text-slate-300">
              &ldquo;{request.message}&rdquo;
            </p>
          )}
          <div className="mt-3 flex gap-2">
            <button
              onClick={onDecline}
              disabled={busy}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full border border-white/20 py-2 text-sm font-semibold text-slate-300 transition hover:bg-white/10",
                busy && "opacity-50"
              )}
            >
              <X className="h-4 w-4" />
              Decline
            </button>
            <button
              onClick={onAccept}
              disabled={busy}
              className={cn(
                "flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 py-2 text-sm font-semibold text-white transition hover:from-rose-400 hover:to-violet-500",
                busy && "opacity-50"
              )}
            >
              <Check className="h-4 w-4" />
              Accept
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
