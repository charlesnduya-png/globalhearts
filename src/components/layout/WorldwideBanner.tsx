"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function WorldwideBanner() {
  const { t } = useLocale();

  return (
    <div className="border-b border-emerald-500/20 bg-emerald-500/10 px-4 py-2 text-center text-xs text-emerald-300 sm:text-sm">
      {t("worldwideBanner")}
    </div>
  );
}
