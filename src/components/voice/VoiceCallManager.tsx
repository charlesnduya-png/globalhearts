"use client";

import { VOICE_CALL_SIGNAL_MS } from "@/lib/live-refresh";

import { useEffect, useRef, useState, useCallback } from "react";
import Image from "next/image";
import { Phone, PhoneOff, Mic, MicOff, Video, VideoOff } from "lucide-react";
import {
  createPeerConnection,
  getLocalMediaStream,
  parseIceCandidates,
  type CallType,
} from "@/lib/webrtc";
import { authFetch } from "@/lib/api";

type CallUser = { id: string; name: string; photoUrl: string };

type CallState = {
  callId: string;
  isCaller: boolean;
  otherUser: CallUser;
  callType: CallType;
  status: "ringing" | "connecting" | "active" | "ended";
};

export function VoiceCallManager() {
  const [call, setCall] = useState<CallState | null>(null);
  const [incoming, setIncoming] = useState<{
    callId: string;
    caller: CallUser;
    callType: CallType;
  } | null>(null);
  const [muted, setMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [duration, setDuration] = useState(0);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const durationRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const appliedIceRef = useRef({ caller: 0, callee: 0 });
  const callTypeRef = useRef<CallType>("voice");

  const attachRemoteStream = useCallback((stream: MediaStream) => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = stream;
      remoteAudioRef.current.play().catch(() => {});
    }
    if (remoteVideoRef.current && callTypeRef.current === "video") {
      remoteVideoRef.current.srcObject = stream;
      remoteVideoRef.current.play().catch(() => {});
    }
  }, []);

  const cleanup = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    if (durationRef.current) clearInterval(durationRef.current);
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current = null;
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
    if (localVideoRef.current) localVideoRef.current.srcObject = null;
    appliedIceRef.current = { caller: 0, callee: 0 };
    callTypeRef.current = "voice";
    setMuted(false);
    setCameraOff(false);
    setDuration(0);
  }, []);

  const endCall = useCallback(
    async (callId: string) => {
      await authFetch(`/api/calls/${callId}`, {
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
    await authFetch(`/api/calls/${callId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ice", candidate: JSON.stringify(candidate.toJSON()) }),
    });
  }

  async function setupPeer(callId: string, isCaller: boolean, callType: CallType) {
    callTypeRef.current = callType;
    const stream = await getLocalMediaStream(callType === "video");
    localStreamRef.current = stream;

    if (localVideoRef.current && callType === "video") {
      localVideoRef.current.srcObject = stream;
      localVideoRef.current.play().catch(() => {});
    }

    const pc = createPeerConnection((candidate) => sendIce(callId, candidate));
    pcRef.current = pc;

    stream.getTracks().forEach((track) => pc.addTrack(track, stream));

    pc.ontrack = (e) => {
      attachRemoteStream(e.streams[0]);
    };

    if (isCaller) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      await authFetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "offer", offer: JSON.stringify(offer) }),
      });
    }

    return pc;
  }

  async function pollSignaling(callId: string, isCaller: boolean) {
    const res = await authFetch(`/api/calls/${callId}`);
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
      await authFetch(`/api/calls/${callId}`, {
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
    async (calleeId: string, callee: CallUser, callType: CallType) => {
      try {
        const res = await authFetch("/api/calls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ calleeId, callType }),
        });
        const data = await res.json();
        if (!res.ok) return;

        setCall({
          callId: data.call.id,
          isCaller: true,
          otherUser: callee,
          callType,
          status: "connecting",
        });

        await setupPeer(data.call.id, true, callType);

        pollRef.current = setInterval(() => pollSignaling(data.call.id, true), VOICE_CALL_SIGNAL_MS);
      } catch {
        cleanup();
        setCall(null);
      }
    },
    [attachRemoteStream, cleanup]
  );

  const acceptCall = useCallback(
    async (callId: string, caller: CallUser, callType: CallType) => {
      setIncoming(null);
      setCall({ callId, isCaller: false, otherUser: caller, callType, status: "connecting" });

      await authFetch(`/api/calls/${callId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "accept" }),
      });

      await setupPeer(callId, false, callType);
      pollRef.current = setInterval(() => pollSignaling(callId, false), VOICE_CALL_SIGNAL_MS);
    },
    [attachRemoteStream]
  );

  const declineCall = useCallback(async (callId: string) => {
    await authFetch(`/api/calls/${callId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "decline" }),
    });
    setIncoming(null);
  }, []);

  useEffect(() => {
    const onVoice = (e: Event) => {
      const detail = (e as CustomEvent).detail as {
        userId: string;
        user: CallUser;
      };
      startCall(detail.userId, detail.user, "voice");
    };
    const onVideo = (e: Event) => {
      const detail = (e as CustomEvent).detail as {
        userId: string;
        user: CallUser;
      };
      startCall(detail.userId, detail.user, "video");
    };
    window.addEventListener("voice-call-start", onVoice);
    window.addEventListener("video-call-start", onVideo);
    return () => {
      window.removeEventListener("voice-call-start", onVoice);
      window.removeEventListener("video-call-start", onVideo);
    };
  }, [startCall]);

  useEffect(() => {
    const interval = setInterval(async () => {
      if (call || incoming) return;
      const res = await authFetch("/api/calls");
      const data = await res.json();
      if (data.incoming) {
        setIncoming({
          callId: data.incoming.id,
          caller: data.incoming.caller,
          callType: data.incoming.callType === "video" ? "video" : "voice",
        });
      }
    }, VOICE_CALL_SIGNAL_MS);
    return () => clearInterval(interval);
  }, [call, incoming]);

  useEffect(() => () => cleanup(), [cleanup]);

  useEffect(() => {
    if (call?.callType !== "video") return;
    if (localVideoRef.current && localStreamRef.current) {
      localVideoRef.current.srcObject = localStreamRef.current;
      localVideoRef.current.play().catch(() => {});
    }
  }, [call?.callId, call?.callType, call?.status]);

  function toggleMute() {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = muted;
    });
    setMuted(!muted);
  }

  function toggleCamera() {
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = cameraOff;
    });
    setCameraOff(!cameraOff);
  }

  function formatDuration(s: number) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  }

  const isVideo = call?.callType === "video";
  const incomingIsVideo = incoming?.callType === "video";

  if (!call && !incoming) {
    return (
      <>
        <audio ref={remoteAudioRef} autoPlay playsInline />
        <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />
        <video ref={localVideoRef} autoPlay playsInline muted className="hidden" />
      </>
    );
  }

  return (
    <>
      <audio ref={remoteAudioRef} autoPlay playsInline />
      {!isVideo && <video ref={remoteVideoRef} autoPlay playsInline className="hidden" />}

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
            <p className="flex items-center justify-center gap-2 text-sm text-slate-400">
              {incomingIsVideo ? (
                <>
                  <Video className="h-4 w-4" />
                  Incoming video call
                </>
              ) : (
                <>
                  <Phone className="h-4 w-4" />
                  Incoming voice call
                </>
              )}
            </p>
            <h2 className="mb-6 text-xl font-bold text-white">{incoming.caller.name}</h2>
            <div className="flex justify-center gap-4">
              <button
                onClick={() => declineCall(incoming.callId)}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-red-500 text-white"
              >
                <PhoneOff className="h-6 w-6" />
              </button>
              <button
                onClick={() =>
                  acceptCall(incoming.callId, incoming.caller, incoming.callType)
                }
                className="flex h-14 w-14 animate-pulse items-center justify-center rounded-full bg-green-500 text-white"
              >
                {incomingIsVideo ? (
                  <Video className="h-6 w-6" />
                ) : (
                  <Phone className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {call && isVideo && (
        <div className="fixed inset-0 z-[100] bg-black">
          <video
            ref={remoteVideoRef}
            autoPlay
            playsInline
            className="h-full w-full object-cover"
          />
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className="absolute right-4 top-20 z-10 h-36 w-28 rounded-xl border-2 border-white/20 object-cover shadow-lg sm:h-44 sm:w-32"
          />

          <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent px-4 pb-8 pt-6">
            <h2 className="text-lg font-bold text-white">{call.otherUser.name}</h2>
            <p className="text-sm text-slate-300">
              {call.status === "active"
                ? formatDuration(duration)
                : call.status === "connecting"
                  ? "Connecting..."
                  : "Calling..."}
            </p>
          </div>

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-6 pb-10 pt-16">
            <div className="flex items-center justify-center gap-5">
              <button
                onClick={toggleMute}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
              </button>
              <button
                onClick={() => endCall(call.callId)}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-red-500 text-white shadow-lg shadow-red-500/30"
              >
                <PhoneOff className="h-7 w-7" />
              </button>
              <button
                onClick={toggleCamera}
                className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition hover:bg-white/25"
              >
                {cameraOff ? (
                  <VideoOff className="h-6 w-6" />
                ) : (
                  <Video className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {call && !isVideo && (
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

export function startVideoCall(userId: string, user: CallUser) {
  window.dispatchEvent(
    new CustomEvent("video-call-start", { detail: { userId, user } })
  );
}
