"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MapPin, Languages, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { parseJsonArray } from "@/lib/utils";

type Profile = {
  name: string;
  age: number;
  gender: string;
  lookingFor: string;
  bio: string;
  city: string;
  country: string;
  photoUrl: string;
  interests: string;
  languages: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((data) => setProfile(data.profile))
      .finally(() => setLoading(false));
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-rose-500 border-t-transparent" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center">
        <p className="text-slate-400">Profile not found.</p>
        <Button className="mt-4" onClick={() => router.push("/onboarding")}>
          Complete Profile
        </Button>
      </div>
    );
  }

  const interests = parseJsonArray(profile.interests);
  const languages = parseJsonArray(profile.languages);

  return (
    <div className="mx-auto max-w-md">
      <h1 className="mb-6 text-2xl font-bold text-white">My Profile</h1>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="relative h-64">
          <Image
            src={profile.photoUrl}
            alt={profile.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 400px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />
          <div className="absolute bottom-4 left-4">
            <h2 className="text-3xl font-bold text-white">
              {profile.name}, {profile.age}
            </h2>
            <p className="flex items-center gap-1 text-sm text-slate-300">
              <MapPin className="h-3.5 w-3.5" />
              {profile.city}, {profile.country}
            </p>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="flex gap-4 text-sm">
            <div>
              <span className="text-slate-500">Gender</span>
              <p className="font-medium text-white">{profile.gender}</p>
            </div>
            <div>
              <span className="text-slate-500">Looking for</span>
              <p className="font-medium text-white">{profile.lookingFor}</p>
            </div>
          </div>

          {profile.bio && (
            <div>
              <span className="text-sm text-slate-500">About me</span>
              <p className="mt-1 text-slate-200">{profile.bio}</p>
            </div>
          )}

          {languages.length > 0 && (
            <div>
              <span className="flex items-center gap-1 text-sm text-slate-500">
                <Languages className="h-3.5 w-3.5" />
                Languages
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {languages.map((lang) => (
                  <span
                    key={lang}
                    className="rounded-full bg-violet-500/20 px-2.5 py-0.5 text-xs text-violet-300"
                  >
                    {lang}
                  </span>
                ))}
              </div>
            </div>
          )}

          {interests.length > 0 && (
            <div>
              <span className="text-sm text-slate-500">Interests</span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {interests.map((interest) => (
                  <span
                    key={interest}
                    className="rounded-full bg-rose-500/20 px-2.5 py-0.5 text-xs text-rose-300"
                  >
                    {interest}
                  </span>
                ))}
              </div>
            </div>
          )}

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => router.push("/onboarding")}
          >
            Edit Profile
          </Button>

          <Button variant="ghost" className="w-full text-red-400" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Log Out
          </Button>
        </div>
      </div>
    </div>
  );
}
