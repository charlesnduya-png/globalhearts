"use client";

import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
};

export function Button({
  className,
  variant = "primary",
  loading,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const variants = {
    primary: "btn-primary",
    secondary: "btn-secondary",
    ghost:
      "inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 font-medium text-slate-300 transition hover:bg-white/10 hover:text-white",
    danger:
      "inline-flex items-center justify-center gap-2 rounded-full bg-red-500/20 px-6 py-3 font-semibold text-red-400 transition hover:bg-red-500/30",
  };

  return (
    <button
      className={cn(
        variants[variant],
        "disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}
