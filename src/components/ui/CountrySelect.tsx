"use client";

import { useEffect, useMemo, useState } from "react";
import { COUNTRIES } from "@/lib/countries";
import { cn } from "@/lib/utils";

type CountrySelectProps = {
  label?: string;
  value: string;
  onChange: (country: string) => void;
  error?: string;
  className?: string;
};

export function CountrySelect({
  label = "Country",
  value,
  onChange,
  error,
  className,
}: CountrySelectProps) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q)
    );
  }, [query]);

  function pick(name: string) {
    onChange(name);
    setQuery(name);
    setOpen(false);
  }

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <label className="block text-sm font-medium text-slate-300">{label}</label>
      )}
      <div className="relative">
        <input
          className={cn("input-field w-full", error && "border-red-500/50")}
          placeholder="Search your country..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            onChange(e.target.value);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          autoComplete="country-name"
          required
        />
        {open && filtered.length > 0 && (
          <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-xl border border-white/10 bg-slate-900 py-1 shadow-xl">
            {filtered.slice(0, 80).map((country) => (
              <li key={country.code}>
                <button
                  type="button"
                  className="w-full px-4 py-2 text-left text-sm text-slate-200 hover:bg-rose-500/20"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    pick(country.name);
                  }}
                >
                  {country.name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="text-xs text-slate-500">
        {COUNTRIES.length} countries worldwide — anyone can join
      </p>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
