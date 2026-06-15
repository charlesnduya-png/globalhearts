"use client";

import { useEffect, useState } from "react";
import { Heart, ChevronRight, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { GENDERS, LOOKING_FOR, INTERESTS, LANGUAGES } from "@/lib/constants";
import { findCountry } from "@/lib/countries";
import { CountrySelect } from "@/components/ui/CountrySelect";
import { authFetch, setAuthToken } from "@/lib/api";
import { parseJsonArray } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { ImageUpload } from "@/components/upload/ImageUpload";

const PHOTO_OPTIONS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=500&fit=crop",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=500&fit=crop",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&h=500&fit=crop",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=500&fit=crop",
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=500&fit=crop",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=400&h=500&fit=crop",
];

export default function OnboardingPage() {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    age: "25",
    gender: GENDERS[0] as string,
    lookingFor: LOOKING_FOR[2] as string,
    bio: "",
    city: "",
    country: "",
    photoUrl: PHOTO_OPTIONS[0],
    interests: [] as string[],
    languages: ["English"] as string[],
  });

  useEffect(() => {
    authFetch("/api/profile")
      .then((r) => r.json())
      .then((data) => {
        if (!data.profile) return;
        const p = data.profile;
        setForm({
          name: p.name || "",
          age: String(p.age || 25),
          gender: p.gender || GENDERS[0],
          lookingFor: p.lookingFor || LOOKING_FOR[2],
          bio: p.bio || "",
          city: p.city || "",
          country: p.country || "",
          photoUrl: p.photoUrl || PHOTO_OPTIONS[0],
          interests: parseJsonArray(p.interests),
          languages: parseJsonArray(p.languages).length
            ? parseJsonArray(p.languages)
            : ["English"],
        });
      })
      .catch(() => {
        // new user — keep defaults
      });
  }, []);

  function toggleItem(field: "interests" | "languages", item: string) {
    setForm((prev) => {
      const arr = prev[field];
      return {
        ...prev,
        [field]: arr.includes(item)
          ? arr.filter((i) => i !== item)
          : [...arr, item],
      };
    });
  }

  async function handleSubmit() {
    setError("");
    setLoading(true);

    try {
      const res = await authFetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          age: parseInt(form.age),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save profile");
        return;
      }

      if (data.token) setAuthToken(data.token);

      window.location.href = "/app/feed";
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const steps = [
    {
      title: "The basics",
      subtitle: "Tell us a bit about yourself",
      content: (
        <div className="space-y-4">
          <Input
            label="Your name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="What should we call you?"
            required
          />
          <Input
            label="Age"
            type="number"
            min={18}
            max={100}
            value={form.age}
            onChange={(e) => setForm({ ...form, age: e.target.value })}
            required
          />
          <Select
            label="I am a"
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            options={[...GENDERS]}
          />
          <Select
            label="Looking for"
            value={form.lookingFor}
            onChange={(e) => setForm({ ...form, lookingFor: e.target.value })}
            options={[...LOOKING_FOR]}
          />
        </div>
      ),
      valid: form.name.length >= 2 && parseInt(form.age) >= 18,
    },
    {
      title: "Where are you?",
      subtitle: "Connect with people near and far",
      content: (
        <div className="space-y-4">
          <Input
            label="City"
            value={form.city}
            onChange={(e) => setForm({ ...form, city: e.target.value })}
            placeholder="e.g. Tokyo, Paris, New York"
            required
          />
          <CountrySelect
            value={form.country}
            onChange={(country) => setForm({ ...form, country })}
          />
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Bio
            </label>
            <textarea
              className="input-field min-h-[100px] resize-none"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Share what makes you unique — your passions, what you're looking for..."
              maxLength={500}
            />
            <p className="mt-1 text-right text-xs text-slate-500">
              {form.bio.length}/500
            </p>
          </div>
        </div>
      ),
      valid: form.city.length > 0 && !!findCountry(form.country),
    },
    {
      title: "Your photo",
      subtitle: "Upload your own photo or pick one below",
      content: (
        <div className="space-y-4">
          <ImageUpload
            value={
              !PHOTO_OPTIONS.includes(form.photoUrl as (typeof PHOTO_OPTIONS)[number])
                ? form.photoUrl
                : null
            }
            onChange={(result) =>
              result && setForm({ ...form, photoUrl: result.url })
            }
            kind="profile"
            label="Upload photo"
            variant="compact"
          />
          <p className="text-center text-xs text-slate-500">Or choose a sample photo</p>
          <div className="grid grid-cols-3 gap-3">
            {PHOTO_OPTIONS.map((url) => (
              <button
                key={url}
                type="button"
                onClick={() => setForm({ ...form, photoUrl: url })}
                className={cn(
                  "relative aspect-[3/4] overflow-hidden rounded-xl border-2 transition",
                  form.photoUrl === url
                    ? "border-rose-500 ring-2 ring-rose-500/30"
                    : "border-transparent hover:border-white/20"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="Profile option" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      ),
      valid: !!form.photoUrl,
    },
    {
      title: "Interests & languages",
      subtitle: "Help us find your perfect matches",
      content: (
        <div className="space-y-6">
          <div>
            <p className="mb-3 text-sm font-medium text-slate-300">
              Interests (pick up to 10)
            </p>
            <div className="flex flex-wrap gap-2">
              {INTERESTS.map((interest) => (
                <button
                  key={interest}
                  type="button"
                  onClick={() => toggleItem("interests", interest)}
                  disabled={
                    !form.interests.includes(interest) && form.interests.length >= 10
                  }
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition",
                    form.interests.includes(interest)
                      ? "bg-rose-500 text-white"
                      : "bg-white/10 text-slate-300 hover:bg-white/15"
                  )}
                >
                  {interest}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-3 text-sm font-medium text-slate-300">
              Languages you speak
            </p>
            <div className="flex flex-wrap gap-2">
              {LANGUAGES.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => toggleItem("languages", lang)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-sm transition",
                    form.languages.includes(lang)
                      ? "bg-violet-500 text-white"
                      : "bg-white/10 text-slate-300 hover:bg-white/15"
                  )}
                >
                  {lang}
                </button>
              ))}
            </div>
          </div>
        </div>
      ),
      valid: form.interests.length >= 3 && form.languages.length >= 1,
    },
  ];

  const current = steps[step];

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="mb-8 text-center">
          <div className="mb-4 inline-flex items-center gap-2">
            <Heart className="h-6 w-6 fill-rose-500 text-rose-500" />
            <span className="text-lg font-bold">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </div>
          <div className="mb-4 flex justify-center gap-2">
            {steps.map((_, i) => (
              <div
                key={i}
                className={cn(
                  "h-1.5 rounded-full transition-all",
                  i === step ? "w-8 bg-rose-500" : i < step ? "w-4 bg-rose-500/50" : "w-4 bg-white/10"
                )}
              />
            ))}
          </div>
          <h1 className="text-2xl font-bold text-white">{current.title}</h1>
          <p className="mt-1 text-slate-400">{current.subtitle}</p>
        </div>

        <div className="glass rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="mb-4 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}
          {current.content}

          <div className="mt-8 flex gap-3">
            {step > 0 && (
              <Button
                variant="secondary"
                onClick={() => setStep(step - 1)}
                className="flex-1"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </Button>
            )}
            {step < steps.length - 1 ? (
              <Button
                onClick={() => setStep(step + 1)}
                disabled={!current.valid}
                className="flex-1"
              >
                Continue
                <ChevronRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                loading={loading}
                disabled={!current.valid}
                className="flex-1"
              >
                Start Discovering
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
