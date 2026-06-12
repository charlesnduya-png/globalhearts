"use client";

import { useRouter } from "next/navigation";
import { Navbar } from "@/components/layout/Navbar";
import { VoiceCallManager } from "@/components/voice/VoiceCallManager";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <div className="min-h-screen pb-20 md:pb-0 md:pt-16">
      <Navbar onLogout={handleLogout} />
      <main className="mx-auto max-w-5xl px-4 py-6">{children}</main>
      <VoiceCallManager />
    </div>
  );
}
