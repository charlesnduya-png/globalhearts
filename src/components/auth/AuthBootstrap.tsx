"use client";

import { useEffect } from "react";
import { setAuthToken } from "@/lib/api";

export function AuthBootstrap() {
  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((data) => {
        if (data.token) setAuthToken(data.token);
      })
      .catch(() => {
        // ignore bootstrap errors
      });
  }, []);

  return null;
}
