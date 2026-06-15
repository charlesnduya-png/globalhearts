"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { authFetch, syncAuthToken } from "@/lib/api";
import { AudioRoomView } from "@/components/rooms/AudioRoomView";

export default function RoomPage() {
  const params = useParams();
  const roomId = params.roomId as string;
  const [myUserId, setMyUserId] = useState<string | null>(null);

  useEffect(() => {
    syncAuthToken()
      .then(() => authFetch("/api/auth/me"))
      .then((r) => r.json())
      .then((data) => {
        if (data.user?.id) setMyUserId(data.user.id);
      });
  }, []);

  if (!myUserId) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  return <AudioRoomView roomId={roomId} myUserId={myUserId} />;
}
