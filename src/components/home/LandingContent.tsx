"use client";

import Link from "next/link";
import { Heart, Globe, MessageCircle, Users, MapPin, LogIn } from "lucide-react";
import { AuthButtons } from "@/components/ui/AuthButtons";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { WorldwideBanner } from "@/components/layout/WorldwideBanner";

const stats = [
  { value: "2M+", label: "Global members" },
  { value: "190+", label: "Countries" },
  { value: "1M+", label: "Posts shared" },
  { value: "24/7", label: "Worldwide" },
];

export function LandingContent({ isLoggedIn }: { isLoggedIn: boolean }) {
  const { t } = useLocale();

  const features = [
    {
      icon: Globe,
      title: t("worldFeed"),
      description: t("worldFeedDesc"),
    },
    {
      icon: Users,
      title: t("navExplore"),
      description: t("exploreDesc"),
    },
    {
      icon: Heart,
      title: t("navDate"),
      description: "Swipe, match, and date people worldwide.",
    },
    {
      icon: MessageCircle,
      title: t("messagesTitle"),
      description: t("messagesDesc"),
    },
  ];

  return (
    <>
      <WorldwideBanner />

      <section className="relative overflow-hidden px-4 pb-20 pt-32 sm:px-6 lg:pb-32 lg:pt-40">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-rose-500/10 blur-3xl" />
          <div className="absolute -right-40 top-40 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-sm text-rose-300">
            <Globe className="h-4 w-4" />
            {t("tagline")}
          </div>

          <h1 className="mb-6 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            {t("heroTitle1")}
            <br />
            <span className="gradient-text">{t("heroTitle2")}</span>
          </h1>

          <p className="mx-auto mb-4 max-w-2xl text-lg text-slate-400 sm:text-xl">
            {t("heroDesc")}
          </p>
          <p className="mb-10 text-sm font-medium text-emerald-400/90">
            {t("availableWorldwide")}
          </p>

          <div className="flex flex-col items-center justify-center gap-4">
            {isLoggedIn ? (
              <Link href="/app/feed" className="btn-primary px-8 py-4 text-base">
                {t("ctaApp")}
              </Link>
            ) : (
              <AuthButtons
                loginLabel={t("login")}
                signUpLabel={t("register")}
                size="lg"
                className="justify-center"
              />
            )}
            <Link href="#features" className="btn-secondary px-8 py-3 text-sm">
              {t("ctaLearn")}
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="glass rounded-2xl p-4">
                <div className="text-2xl font-bold text-white sm:text-3xl">{stat.value}</div>
                <div className="mt-1 text-sm text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
              Global <span className="gradient-text">Hearts</span>
            </h2>
            <p className="mx-auto max-w-xl text-slate-400">{t("availableWorldwide")}</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="glass card-hover rounded-2xl p-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-violet-500/20">
                  <Icon className="h-6 w-6 text-rose-400" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600/30 via-rose-500/20 to-violet-600/30 p-10 text-center sm:p-16">
            <Globe className="mx-auto mb-4 h-10 w-10 text-rose-300" />
            <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">
              Join Global Hearts
            </h2>
            <p className="mb-8 text-slate-300">
              Sign up to create an account, or log in if you already have one
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-full bg-white px-10 py-4 text-base font-semibold text-rose-600 shadow-lg transition hover:bg-rose-50 active:scale-[0.98]"
              >
                {t("register")}
              </Link>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full border border-white/40 px-10 py-4 text-base font-semibold text-white transition hover:bg-white/10 active:scale-[0.98]"
              >
                <LogIn className="h-5 w-5" />
                {t("login")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/5 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
            <span className="font-semibold">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </div>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            {t("availableWorldwide")}
          </p>
          <p className="text-sm text-slate-600">© 2026 Global Hearts</p>
        </div>
      </footer>
    </>
  );
}
