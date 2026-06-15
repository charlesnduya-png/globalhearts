import Link from "next/link";
import { LogIn, UserPlus } from "lucide-react";
import { cn } from "@/lib/utils";

type AuthButtonsProps = {
  loginLabel?: string;
  signUpLabel?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
  layout?: "row" | "stack";
};

const sizes = {
  sm: {
    login: "px-4 py-2 text-sm",
    signUp: "px-4 py-2 text-sm",
    icon: "h-4 w-4",
  },
  md: {
    login: "px-5 py-2.5 text-sm",
    signUp: "px-5 py-2.5 text-sm",
    icon: "h-4 w-4",
  },
  lg: {
    login: "px-6 py-3.5 text-base",
    signUp: "px-6 py-3.5 text-base",
    icon: "h-5 w-5",
  },
};

export function AuthButtons({
  loginLabel = "Log In",
  signUpLabel = "Sign Up",
  size = "md",
  className,
  layout = "row",
}: AuthButtonsProps) {
  const s = sizes[size];

  return (
    <div
      className={cn(
        "flex gap-3",
        layout === "stack" ? "w-full flex-col" : "flex-row items-center",
        className
      )}
    >
      <Link
        href="/login"
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 font-semibold text-rose-200 transition-all hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white active:scale-[0.98]",
          s.login,
          layout === "stack" && "w-full"
        )}
      >
        <LogIn className={s.icon} />
        {loginLabel}
      </Link>
      <Link
        href="/register"
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 font-semibold text-white shadow-lg shadow-rose-500/30 transition-all hover:from-rose-400 hover:to-violet-500 hover:shadow-rose-500/40 active:scale-[0.98]",
          s.signUp,
          layout === "stack" && "w-full"
        )}
      >
        <UserPlus className={s.icon} />
        {signUpLabel}
      </Link>
    </div>
  );
}
