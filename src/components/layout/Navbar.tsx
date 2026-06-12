"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, Compass, MessageCircle, User, LogOut, Home, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

type NavbarProps = {
  user?: { name?: string; email: string } | null;
  onLogout?: () => void;
};

export function Navbar({ user, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const isApp = pathname.startsWith("/app");

  if (!isApp) {
    return (
      <header className="fixed top-0 z-50 w-full border-b border-white/5 bg-slate-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600">
              <Heart className="h-5 w-5 fill-white text-white" />
            </div>
            <span className="text-lg font-bold tracking-tight">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </Link>
          <nav className="flex items-center gap-3">
            {user ? (
              <Link href="/app/feed" className="btn-primary text-sm">
                Go to App
              </Link>
            ) : (
              <>
                <Link href="/login" className="btn-secondary hidden text-sm sm:inline-flex">
                  Log in
                </Link>
                <Link href="/register" className="btn-primary text-sm">
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
    );
  }

  const navItems = [
    { href: "/app/feed", icon: Home, label: "Feed" },
    { href: "/app/explore", icon: Globe, label: "Explore" },
    { href: "/app/discover", icon: Compass, label: "Date" },
    { href: "/app/messages", icon: MessageCircle, label: "Chat" },
    { href: "/app/profile", icon: User, label: "Profile" },
  ];

  const isActive = (href: string) => {
    if (href === "/app/feed") return pathname === "/app/feed";
    if (href === "/app/explore")
      return pathname.startsWith("/app/explore") || pathname.startsWith("/app/users");
    return pathname.startsWith(href);
  };

  return (
    <>
      <header className="fixed top-0 z-50 hidden w-full border-b border-white/5 bg-slate-950/80 backdrop-blur-xl md:block">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/app/feed" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600">
              <Heart className="h-4 w-4 fill-white text-white" />
            </div>
            <span className="font-bold">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </Link>
          <nav className="flex items-center gap-1">
            {navItems.map(({ href, icon: Icon, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition",
                  isActive(href)
                    ? "bg-rose-500/20 text-rose-300"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            ))}
          </nav>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Log out
          </button>
        </div>
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-slate-950/95 backdrop-blur-xl md:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map(({ href, icon: Icon, label }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1.5 text-[10px] transition",
                isActive(href) ? "text-rose-400" : "text-slate-500"
              )}
            >
              <Icon className="h-5 w-5" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
