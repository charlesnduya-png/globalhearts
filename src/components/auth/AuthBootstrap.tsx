"use client";

import { useEffect } from "react";
import { syncAuthToken } from "@/lib/api";

export function AuthBootstrap() {
  useEffect(() => {
    syncAuthToken().catch(() => {});
  }, []);

  return null;
}
