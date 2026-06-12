"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { Phone, PhoneOff, Mic, MicOff } from "lucide-react";
import {
  createPeerConnection,
  getLocalAudioStream,
  parseIceCandidates,
} from "@/lib/webrtc";

type CallUser = { id: string; name: string; photoUrl: string };

type CallState = {
  callId: string;
  isCaller: boolean;
  otherUser: CallUser;
  status: "ringing" | "connecting" | "active" | "ended";
};

export function VoiceCallManager() {
  const [call, setCall] = useState<CallState | null>(null);
  const [incoming, setIncoming] = useState<{
    callId: string;
    caller: CallUser;
  } | null>(null);
  const [muted, setMuted] = useState(false);
  const [duration, setDuration] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appliedIceRef = useRef({ caller: 0, callee: 0 });

  const cleanup = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (durationRef.current) clearInterval(durationRef.current);
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current = null;
    appliedIceRef.current = { caller: 0, callee: 0 };
    setMuted(false);
    setDuration(0);
  }, []);

  const endCall = useCallback(
    async (callId: string) => {
      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "end" }),
      });
      cleanup();
      setCall(null);
      setIncoming(null);
    },
    [cleanup]
  );

  async function sendIce(callId: string, candidate: RTCIceCandidate) {
    await fetch(`/api/calls/${callId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ice", candidate: JSON.stringify(candidate.toJSON()) }),
    });
  }

  async function setupPeer(callId: string, isCaller: boolean) {
    const stream = await getLocalAudioStream();
    localStreamRef.current = stream;

    const pc = createPeerConnection((candidate) => sendIce(callId, candidate));
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (e) => {
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = e.streams[0];
        remoteAudioRef.current.play().catch(() => {});
      }
    };

    if (isCaller) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "offer", offer: JSON.stringify(offer) }),
      });
    }

    return pc;
  }

  async function pollSignaling(callId: string, isCaller: boolean) {
    const res = await fetch(`/api/calls/${callId}`);
    const data = await res.json();
    if (!res.ok || !data.call) return;

    const { call: c } = data;
    const pc = pcRef.current;
    if (!pc) return;

    if (isCaller && c.answer && !pc.currentRemoteDescription) {
      await pc.setRemoteDescription(JSON.parse(c.answer));
      setCall((prev) => (prev ? { ...prev, status: "active" } : null));
      if (!durationRef.current) {
        durationRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
      }
    }

    if (!isCaller && c.offer && !pc.currentRemoteDescription) {
      await pc.setRemoteDescription(JSON.parse(c.offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "answer", answer: JSON.stringify(answer) }),
      });
      setCall((prev) => (prev ? { ...prev, status: "active" } : null));
      if (!durationRef.current) {
        durationRef.current = setInterval(() => setDuration((d) => d + 1), 1000);
      }
    }

    const remoteIce = isCaller ? c.iceCallee : c.iceCaller;
    const candidates = parseIceCandidates(remoteIce);
    const key = isCaller ? "callee" : "caller";
    for (let i = appliedIceRef.current[key]; i < candidates.length; i++) {
      try {
        await pc.addIceCandidate(candidates[i]);
      } catch {
        /* ignore duplicate */
      }
      appliedIceRef.current[key] = i + 1;
    }

    if (c.status === "ended" || c.status === "declined") {
      cleanup();
      setCall(null);
    }
  }

  const startCall = useCallback(
    async (calleeId: string, callee: CallUser) => {
      try {
        const res = await fetch("/api/calls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ calleeId }),
        });
        const data = await res.json();
        if (!res.ok) return;

        setCall({
          callId: data.call.id,
          isCaller: true,
          otherUser: callee,
          status: "connecting",
        });

        await setupPeer(data.call.id, true);

        pollRef.current = setInterval(() => pollSignaling(data.call.id, true), 1500);
      } catch {
        cleanup();
        setCall(null);
      }
    },
    [cleanup]
  );

  const acceptCall = useCallback(
    async (callId: string, caller: CallUser) => {
      setIncoming(null);
      setCall({ callId, isCaller: false, otherUser: caller, status: "connecting" });

      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });

      await setupPeer(callId, false);
      pollRef.current = setInterval(() => pollSignaling(callId, false), 1500);
    },
    []
  );

  const declineCall = useCallback(
    async (callId: string) => {
      await fetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "decline" }),
      });
      setIncoming(null);
    },
    []
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail as { userId: string; user: CallUser };
      startCall(detail.userId, detail.user);
    };
    window.addEventListener("voice-call-start", handler);
    return () => window.removeEventListener("voice-call-start", handler);
  }, [startCall]);

  useEffect(() => {
    const interval = setInterval(async () => {
      if (call || incoming) return;
      const res = await fetch("/api/calls");
      const data = await res.json();
      if (data.incoming) {
        setIncoming({ callId: data.incoming.id, caller: data.incoming.caller });
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [call, incoming]);

  useEffect(() => () => cleanup(), [cleanup]);

  function toggleMute() {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = muted;
    });
    setMuted(!muted);
  }

  function formatDuration(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  if (!call && !incoming) return <audio ref={remoteAudioRef} autoPlay playsInline />;

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline />

      {incoming && !call && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="glass-strong w-full max-w-sm rounded-3xl p-8 text-center">
            <div className="relative mx-auto mb-4 h-20 w-20">
              <Image
                src={incoming.caller.photoUrl}
                alt={incoming.caller.name}
                fill
                className="rounded-full object-cover ring-4 ring-rose-500/40"
                sizes="80px"
              />
            </div>
            <p className="text-sm text-slate-400">Incoming voice call</p>
            <h2 className="mb-6 text-xl font-bold text-white">{incoming.caller.name}</h2>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => declineCall(incoming.callId)}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white"
              >
                <PhoneOff className="h-6 w-6" />
              </button>
              <button
                onClick={() => acceptCall(incoming.callId, incoming.caller)}
                className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-green-500 text-white"
              >
                <Phone className="h-6 w-6" />
              </button>
            </div>
          </div>
        </div>
      )}

      {call && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-950 p-4">
          <div className="w-full max-w-sm text-center">
            <div className="relative mx-auto mb-6 h-28 w-28">
              <Image
                src={call.otherUser.photoUrl}
                alt={call.otherUser.name}
                fill
                className="rounded-full object-cover ring-4 ring-rose-500/30"
                sizes="112px"
              />
              {call.status === "active" && (
                <div className="absolute inset-0 animate-ping rounded-full border-2 border-rose-500/30" />
              )}
            </div>
            <h2 className="text-2xl font-bold text-white">{call.otherUser.name}</h2>
            <p className="mt-2 text-slate-400">
              {call.status === "active"
                ? formatDuration(duration)
                : call.status === "connecting"
                  ? "Connecting..."
                  : "Calling..."}
            </p>

            <div className="mt-10 flex items-center justify-center gap-6">
              <button
                onClick={toggleMute}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
              >
                {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </button>
              <button
                onClick={() => endCall(call.callId)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30"
              >
                <PhoneOff className="h-7 w-7" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function startVoiceCall(userId: string, user: CallUser) {
  window.dispatchEvent(
    new CustomEvent("voice-call-start", { detail: { userId, user } })
  );
}
