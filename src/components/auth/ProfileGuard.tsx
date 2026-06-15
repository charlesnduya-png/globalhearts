"use client";

import { useEffect, useState } from "react";
import { authFetch } from "@/lib/api";

export function ProfileGuard({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    authFetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) {
          window.location.href = "/login";
          return;
        }
        if (!data.user.hasProfile) {
          window.location.href = "/onboarding";
          return;
        }
        setReady(true);
      })
      .catch(() => {
        window.location.href = "/login";
      });
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-slate-400">
        Loading your account...
      </div>
    );
  }

  return <>{children}</>;
}
