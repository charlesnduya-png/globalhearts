"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPeerConnection, getLocalAudioStream } from "@/lib/webrtc";
import { authFetch, syncAuthToken } from "@/lib/api";
import { ROOM_SIGNAL_MS, ROOM_STATE_MS } from "@/lib/live-refresh";
import { isOnStage, type RoomParticipantView } from "@/lib/rooms";

export type RoomState = {
  id: string;
  title: string;
  topic: string;
  status: string;
  isLocked: boolean;
  hostId: string;
  isHost: boolean;
  isCohost: boolean;
  canModerate: boolean;
  maxSeats: number;
  participants: RoomParticipantView[];
  takenSeats: { seatIndex: number; userId: string }[];
};

type PeerEntry = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  makingOffer: boolean;
  iceQueue: RTCIceCandidateInit[];
};

const AUDIO_SINK_ID = "room-audio-sink";

function shouldOffer(localId: string, remoteId: string) {
  return localId.localeCompare(remoteId) < 0;
}

function stagePeers(participants: RoomParticipantView[], myUserId: string) {
  return participants.filter((p) => p.userId !== myUserId && isOnStage(p));
}

function stageFingerprint(participants: RoomParticipantView[], myUserId: string) {
  const stage = stagePeers(participants, myUserId)
    .map((p) => `${p.userId}:${p.seatIndex}:${p.selfMuted}:${p.mutedByHost}`)
    .sort()
    .join("|");
  return `${stage}#${participants.length}`;
}

function mountAudioElement(audio: HTMLAudioElement) {
  audio.autoplay = true;
  audio.setAttribute("playsinline", "true");
  audio.setAttribute("webkit-playsinline", "true");
  audio.style.display = "none";
  const sink = document.getElementById(AUDIO_SINK_ID);
  if (sink && !sink.contains(audio)) {
    sink.appendChild(audio);
  }
}

export function useAudioRoom(roomId: string, myUserId: string) {
  const [room, setRoom] = useState<RoomState | null>(null);
  const [error, setError] = useState("");
  const [micError, setMicError] = useState("");
  const [connected, setConnected] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [audioActive, setAudioActive] = useState(false);

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, PeerEntry>>(new Map());
  const signalSinceRef = useRef(new Date(0).toISOString());
  const roomFingerprintRef = useRef("");
  const pollSignalsRef = useRef<(() => Promise<void>) | null>(null);

  const cleanupPeer = useCallback((userId: string) => {
    const entry = peersRef.current.get(userId);
    if (!entry) return;
    entry.pc.close();
    entry.audio.pause();
    entry.audio.srcObject = null;
    entry.audio.remove();
    peersRef.current.delete(userId);
  }, []);

  const stopMic = useCallback(() => {
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;
    setHasMic(false);
  }, []);

  const cleanupAll = useCallback(() => {
    for (const userId of [...peersRef.current.keys()]) {
      cleanupPeer(userId);
    }
    stopMic();
    setConnected(false);
    setAudioActive(false);
  }, [cleanupPeer, stopMic]);

  const sendSignal = useCallback(
    async (toUserId: string, type: "offer" | "answer" | "ice", payload: string) => {
      await authFetch(`/api/rooms/${roomId}/signal`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toUserId, type, payload }),
      });
    },
    [roomId]
  );

  const flushIce = useCallback(async (entry: PeerEntry) => {
    if (!entry.pc.remoteDescription) return;
    const queued = [...entry.iceQueue];
    entry.iceQueue = [];
    for (const candidate of queued) {
      try {
        await entry.pc.addIceCandidate(candidate);
      } catch {
        // ignore stale ICE
      }
    }
  }, []);

  const renegotiatePeer = useCallback(
    async (remoteUserId: string, entry: PeerEntry) => {
      entry.makingOffer = true;
      try {
        const offer = await entry.pc.createOffer({ iceRestart: true });
        await entry.pc.setLocalDescription(offer);
        await sendSignal(remoteUserId, "offer", JSON.stringify(offer));
      } finally {
        entry.makingOffer = false;
      }
    },
    [sendSignal]
  );

  const renegotiateAll = useCallback(async () => {
    for (const [userId, entry] of peersRef.current) {
      await renegotiatePeer(userId, entry);
    }
  }, [renegotiatePeer]);

  const ensurePeer = useCallback(
    async (remoteUserId: string, withMic: boolean) => {
      if (remoteUserId === myUserId) return;

      const stream = localStreamRef.current;
      let entry = peersRef.current.get(remoteUserId);

      if (!entry) {
        const audio = document.createElement("audio");
        mountAudioElement(audio);

        entry = {
          pc: createPeerConnection((candidate) => {
            sendSignal(remoteUserId, "ice", JSON.stringify(candidate.toJSON())).catch(() => {});
          }),
          audio,
          makingOffer: false,
          iceQueue: [],
        };

        if (stream && withMic) {
          stream.getTracks().forEach((track) => entry!.pc.addTrack(track, stream));
        } else {
          entry.pc.addTransceiver("audio", { direction: "recvonly" });
        }

        entry.pc.ontrack = (e) => {
          const remoteStream = e.streams[0];
          audio.srcObject = remoteStream;
          audio.play().then(() => setAudioActive(true)).catch(() => {});
        };

        peersRef.current.set(remoteUserId, entry);

        if (shouldOffer(myUserId, remoteUserId)) {
          await renegotiatePeer(remoteUserId, entry);
        }
        return;
      }

      if (withMic && stream) {
        const hasSender = entry.pc.getSenders().some((s) => s.track?.kind === "audio");
        if (!hasSender) {
          stream.getTracks().forEach((track) => entry!.pc.addTrack(track, stream));
          await renegotiatePeer(remoteUserId, entry);
        }
      }
    },
    [myUserId, renegotiatePeer, sendSignal]
  );

  const applyMuteState = useCallback(
    (participants: RoomParticipantView[]) => {
      const me = participants.find((p) => p.userId === myUserId);
      const stream = localStreamRef.current;
      if (!stream || !me || !me.isSeated) return;

      const shouldMute = me.mutedByHost || me.selfMuted;
      stream.getAudioTracks().forEach((track) => {
        track.enabled = !shouldMute;
      });
    },
    [myUserId]
  );

  const syncPeers = useCallback(
    async (participants: RoomParticipantView[]) => {
      const me = participants.find((p) => p.userId === myUserId);
      const targets = stagePeers(participants, myUserId);
      const targetIds = new Set(targets.map((p) => p.userId));

      for (const userId of [...peersRef.current.keys()]) {
        if (!targetIds.has(userId)) cleanupPeer(userId);
      }

      const withMic = !!(me?.isSeated && localStreamRef.current);
      for (const p of targets) {
        await ensurePeer(p.userId, withMic);
      }

      applyMuteState(participants);
    },
    [applyMuteState, cleanupPeer, ensurePeer, myUserId]
  );

  const handleSignal = useCallback(
    async (fromUserId: string, type: string, payload: string) => {
      if (fromUserId === myUserId) return;

      if (type === "offer") {
        let entry = peersRef.current.get(fromUserId);
        if (!entry) {
          await ensurePeer(fromUserId, !!localStreamRef.current);
          entry = peersRef.current.get(fromUserId);
        }
        if (!entry) return;

        const offer = JSON.parse(payload) as RTCSessionDescriptionInit;

        if (entry.makingOffer) {
          await Promise.all([
            entry.pc.setLocalDescription({ type: "rollback" }),
            entry.pc.setRemoteDescription(offer),
          ]);
        } else if (entry.pc.signalingState === "stable") {
          await entry.pc.setRemoteDescription(offer);
        } else {
          await entry.pc.setRemoteDescription(offer);
        }

        const answer = await entry.pc.createAnswer();
        await entry.pc.setLocalDescription(answer);
        await sendSignal(fromUserId, "answer", JSON.stringify(answer));
        await flushIce(entry);
        return;
      }

      const entry = peersRef.current.get(fromUserId);
      if (!entry) return;

      if (type === "answer") {
        const answer = JSON.parse(payload) as RTCSessionDescriptionInit;
        if (!entry.pc.currentRemoteDescription) {
          await entry.pc.setRemoteDescription(answer);
          await flushIce(entry);
        }
      } else if (type === "ice") {
        const candidate = JSON.parse(payload) as RTCIceCandidateInit;
        if (entry.pc.remoteDescription) {
          try {
            await entry.pc.addIceCandidate(candidate);
          } catch {
            entry.iceQueue.push(candidate);
          }
        } else {
          entry.iceQueue.push(candidate);
        }
      }
    },
    [ensurePeer, flushIce, myUserId, sendSignal]
  );

  const pollSignals = useCallback(async () => {
    const res = await authFetch(
      `/api/rooms/${roomId}/signal?since=${encodeURIComponent(signalSinceRef.current)}`
    );
    const data = await res.json();
    if (!res.ok) return;

    await Promise.all(
      (data.signals || []).map((signal: { fromUserId: string; type: string; payload: string }) =>
        handleSignal(signal.fromUserId, signal.type, signal.payload)
      )
    );

    if (data.serverTime) {
      signalSinceRef.current = data.serverTime;
    }
  }, [handleSignal, roomId]);

  pollSignalsRef.current = pollSignals;

  const burstSignals = useCallback(() => {
    const poll = pollSignalsRef.current;
    if (!poll) return;
    void poll();
    for (const delay of [120, 300, 600]) {
      setTimeout(() => void pollSignalsRef.current?.(), delay);
    }
  }, []);

  const refreshRoom = useCallback(async () => {
    const res = await authFetch(`/api/rooms/${roomId}`);
    const data = await res.json();

    if (res.status === 404) {
      setError("This room was deleted.");
      cleanupAll();
      return null;
    }

    if (!res.ok) {
      setError(data.error || "Room unavailable");
      return null;
    }

    if (data.room?.ended || data.room?.status === "ended") {
      setRoom(data.room);
      return data.room;
    }

    setRoom(data.room);

    const stillInRoom = data.room.participants?.some(
      (p: RoomParticipantView) => p.userId === myUserId
    );
    if (!stillInRoom && connected) {
      setError("You left or were removed from this room.");
      cleanupAll();
      return null;
    }

    const me = data.room.participants?.find((p: RoomParticipantView) => p.userId === myUserId);
    if (me && !me.isSeated && localStreamRef.current) {
      stopMic();
      for (const userId of [...peersRef.current.keys()]) cleanupPeer(userId);
    }

    await syncPeers(data.room.participants || []);

    const fp = stageFingerprint(data.room.participants || [], myUserId);
    if (fp !== roomFingerprintRef.current) {
      roomFingerprintRef.current = fp;
      burstSignals();
    }

    return data.room as RoomState;
  }, [burstSignals, cleanupAll, cleanupPeer, connected, myUserId, roomId, stopMic, syncPeers]);

  useEffect(() => {
    let active = true;
    let signalInterval: ReturnType<typeof setInterval> | null = null;
    let roomInterval: ReturnType<typeof setInterval> | null = null;
    signalSinceRef.current = new Date(Date.now() - 5000).toISOString();

    async function tryJoin(attempt = 0): Promise<boolean> {
      const joinRes = await authFetch(`/api/rooms/${roomId}/join`, { method: "POST" });
      const joinData = await joinRes.json();

      if (joinRes.ok) {
        if (!active) return true;
        setConnected(true);
        const roomData = joinData.room as RoomState;
        if (roomData) {
          setRoom(roomData);
          roomFingerprintRef.current = stageFingerprint(
            roomData.participants || [],
            myUserId
          );
          await Promise.all([
            syncPeers(roomData.participants),
            pollSignals(),
          ]);
          burstSignals();
        } else {
          await refreshRoom();
        }
        return true;
      }

      if (attempt < 5 && joinData.error === "Room is not live") {
        await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
        return tryJoin(attempt + 1);
      }

      if (joinRes.status === 401 && attempt < 4) {
        await syncAuthToken();
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
        return tryJoin(attempt + 1);
      }

      setError(joinData.error || "Could not join room");
      return false;
    }

    async function boot() {
      try {
        await syncAuthToken();

        const bootstrapKey = `room-bootstrap-${roomId}`;
        const cached =
          typeof window !== "undefined" ? sessionStorage.getItem(bootstrapKey) : null;
        if (cached) {
          sessionStorage.removeItem(bootstrapKey);
          const parsed = JSON.parse(cached) as RoomState;
          setRoom(parsed);
        }

        const joined = await tryJoin();
        if (!active || !joined) return;

        await pollSignals();

        signalInterval = setInterval(() => {
          void pollSignals();
        }, ROOM_SIGNAL_MS);

        roomInterval = setInterval(() => {
          refreshRoom().then((r) => {
            if (r?.status === "ended" || r?.ended) cleanupAll();
          });
        }, ROOM_STATE_MS);
      } catch (e) {
        if (active) setError("Could not join the room. Please try again.");
        console.error(e);
      }
    }

    boot();

    function onVisible() {
      if (document.visibilityState === "visible") {
        void syncAuthToken().then(() => refreshRoom());
        burstSignals();
      }
    }

    window.addEventListener("focus", burstSignals);
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      active = false;
      if (roomInterval) clearInterval(roomInterval);
      if (signalInterval) clearInterval(signalInterval);
      window.removeEventListener("focus", burstSignals);
      document.removeEventListener("visibilitychange", onVisible);
      cleanupAll();
    };
  }, [burstSignals, cleanupAll, pollSignals, refreshRoom, roomId, syncPeers, myUserId]);

  const roomAction = useCallback(
    async (action: string, extras?: { userId?: string; seatIndex?: number; emoji?: string }) => {
      const res = await authFetch(`/api/rooms/${roomId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...extras }),
      });
      const data = await res.json();
      if (res.ok && data.room) {
        setRoom(data.room);
        applyMuteState(data.room.participants);
        await syncPeers(data.room.participants);
        burstSignals();
      }
      return { ok: res.ok, error: data.error, room: data.room as RoomState | undefined };
    },
    [applyMuteState, burstSignals, roomId, syncPeers]
  );

  const startMicrophone = useCallback(async () => {
    setMicError("");
    try {
      if (!localStreamRef.current) {
        const stream = await getLocalAudioStream();
        localStreamRef.current = stream;
        setHasMic(true);
      }

      const participants = room?.participants ?? [];
      await syncPeers(participants);
      await renegotiateAll();
      burstSignals();
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Microphone unavailable";
      setMicError(msg);
      return false;
    }
  }, [burstSignals, renegotiateAll, room?.participants, syncPeers]);

  const takeSeat = useCallback(
    async (seatIndex: number) => {
      setMicError("");
      const micOk = await startMicrophone();
      if (!micOk) return { ok: false };

      const result = await roomAction("take_seat", { seatIndex });
      if (!result.ok) {
        stopMic();
      } else {
        await renegotiateAll();
        burstSignals();
      }
      return result;
    },
    [burstSignals, renegotiateAll, roomAction, startMicrophone, stopMic]
  );

  const leaveSeat = useCallback(async () => {
    stopMic();
    for (const userId of [...peersRef.current.keys()]) cleanupPeer(userId);
    return roomAction("leave_seat");
  }, [cleanupPeer, roomAction, stopMic]);

  const leaveRoom = useCallback(async () => {
    await authFetch(`/api/rooms/${roomId}/leave`, { method: "POST" });
    cleanupAll();
  }, [cleanupAll, roomId]);

  const deleteRoom = useCallback(async () => {
    await authFetch(`/api/rooms/${roomId}`, { method: "DELETE" });
    cleanupAll();
  }, [cleanupAll, roomId]);

  return {
    room,
    error,
    micError,
    connected,
    hasMic,
    audioActive,
    roomAction,
    takeSeat,
    leaveSeat,
    startMicrophone,
    leaveRoom,
    deleteRoom,
    refreshRoom,
    AUDIO_SINK_ID,
  };
}
