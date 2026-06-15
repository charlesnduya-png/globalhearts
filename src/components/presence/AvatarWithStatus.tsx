"use client";

import { OnlineIndicator } from "./OnlineIndicator";
import { cn } from "@/lib/utils";

type AvatarWithStatusProps = {
  online?: boolean;
  children: React.ReactNode;
  className?: string;
  indicatorSize?: "sm" | "md";
};

export function AvatarWithStatus({
  online = false,
  children,
  className,
  indicatorSize = "md",
}: AvatarWithStatusProps) {
  return (
    <div className={cn("relative shrink-0", className)}>
      {children}
      <OnlineIndicator online={online} size={indicatorSize} />
    </div>
  );
}
