"use client";

import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { VoiceCallManager } from "@/components/voice/VoiceCallManager";
import { PresenceHeartbeat } from "@/components/presence/PresenceHeartbeat";
import { LiveRefresh } from "@/components/layout/LiveRefresh";
import { AuthBootstrap } from "@/components/auth/AuthBootstrap";
import { ProfileGuard } from "@/components/auth/ProfileGuard";
import { authFetch, clearAuthToken } from "@/lib/api";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  async function handleLogout() {
    await authFetch("/api/auth/logout", { method: "POST" });
    clearAuthToken();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen pb-20 pt-14 md:pb-0 md:pt-16">
      <AuthBootstrap />
      <PresenceHeartbeat />
      <LiveRefresh />
      <Navbar onLogout={handleLogout} />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <ProfileGuard>{children}</ProfileGuard>
      </main>
      <VoiceCallManager />
    </div>
  );
}
