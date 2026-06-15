"use client";

import { Globe } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { LOCALES, type Locale } from "@/lib/i18n/translations";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ compact }: { compact?: boolean }) {
  const { locale, setLocale } = useLocale();

  return (
    <div className="relative">
      <label className="sr-only">Language</label>
      <div className="relative flex items-center">
        <Globe className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-slate-400" />
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as Locale)}
          className={cn(
            "cursor-pointer appearance-none rounded-full border border-white/10 bg-white/5 py-1.5 pl-8 pr-6 text-xs text-slate-300 outline-none transition hover:bg-white/10 focus:border-rose-500/40",
            compact ? "max-w-[110px]" : "max-w-[140px]"
          )}
        >
          {LOCALES.map((l) => (
            <option key={l.code} value={l.code} className="bg-slate-900">
              {compact ? `${l.flag} ${l.code.toUpperCase()}` : `${l.flag} ${l.name}`}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
