"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Heart,
  Compass,
  MessageCircle,
  User,
  LogOut,
  Home,
  Globe,
  Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { useNavBadges } from "@/hooks/useNavBadges";

function NavBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-slate-950">
      {count > 9 ? "9+" : count}
    </span>
  );
}

type NavbarProps = {
  user?: { name?: string; email: string } | null;
  onLogout?: () => void;
};

export function Navbar({ user, onLogout }: NavbarProps) {
  const pathname = usePathname();
  const isApp = pathname.startsWith("/app");
  const { t } = useLocale();
  const { dateRequestCount, unreadMessagesCount } = useNavBadges();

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
          <nav className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher compact />
            {user ? (
              <Link href="/app/feed" className="btn-primary text-sm">
                {t("goApp")}
              </Link>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:border-rose-500/40 hover:bg-rose-500/10 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  {t("login")}
                </Link>
                <Link
                  href="/register"
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-rose-500/25 transition hover:from-rose-400 hover:to-violet-500 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  {t("register")}
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>
    );
  }

  const navItems = [
    { href: "/app/feed", icon: Home, label: t("navFeed"), badge: 0 },
    { href: "/app/search", icon: Search, label: t("navSearch"), badge: 0 },
    { href: "/app/explore", icon: Globe, label: t("navExplore"), badge: 0 },
    {
      href: "/app/discover",
      icon: Compass,
      label: t("navDate"),
      badge: dateRequestCount,
    },
    {
      href: "/app/messages",
      icon: MessageCircle,
      label: t("navChat"),
      badge: unreadMessagesCount,
    },
    { href: "/app/profile", icon: User, label: t("navProfile"), badge: 0 },
  ];

  const isActive = (href: string) => {
    if (href === "/app/feed") return pathname === "/app/feed";
    if (href === "/app/search") return pathname.startsWith("/app/search");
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
            {navItems.map(({ href, icon: Icon, label, badge }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition",
                  isActive(href)
                    ? "bg-rose-500/20 text-rose-300"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                )}
              >
                <span className="relative">
                  <Icon className="h-4 w-4" />
                  <NavBadge count={badge} />
                </span>
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <LanguageSwitcher compact />
            <button
              onClick={onLogout}
              className="flex items-center gap-2 rounded-full px-3 py-2 text-sm text-slate-400 transition hover:bg-white/5 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
              {t("logout")}
            </button>
          </div>
        </div>
      </header>

      <header className="fixed top-0 z-50 flex w-full items-center justify-between border-b border-white/5 bg-slate-950/95 px-4 py-2 backdrop-blur-xl md:hidden">
        <Link href="/app/feed" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600">
            <Heart className="h-4 w-4 fill-white text-white" />
          </div>
          <span className="text-sm font-bold">
            Global<span className="text-rose-400">Hearts</span>
          </span>
        </Link>
        <NotificationBell />
      </header>

      <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-white/10 bg-slate-950/95 backdrop-blur-xl md:hidden">
        <div className="flex items-center justify-around py-2">
          {navItems.map(({ href, icon: Icon, label, badge }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-2 py-1.5 text-[10px] transition",
                isActive(href) ? "text-rose-400" : "text-slate-500"
              )}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                <NavBadge count={badge} />
              </span>
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
