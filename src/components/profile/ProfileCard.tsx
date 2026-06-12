"use client";

import Image from "next/image";
import { MapPin, Globe, Languages } from "lucide-react";
import { parseJsonArray } from "@/lib/utils";

export type ProfileData = {
  id: string;
  name: string;
  age: number;
  bio: string;
  city: string;
  country: string;
  photoUrl: string;
  interests: string;
  languages: string;
  distance?: string;
};

export function ProfileCard({ profile }: { profile: ProfileData }) {
  const interests = parseJsonArray(profile.interests);
  const languages = parseJsonArray(profile.languages);

  return (
    <div className="relative mx-auto h-[min(70vh,600px)] w-full max-w-sm overflow-hidden rounded-3xl shadow-2xl shadow-black/50">
      <Image
        src={profile.photoUrl}
        alt={profile.name}
        fill
        className="object-cover"
        sizes="(max-width: 640px) 100vw, 400px"
        priority
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <div className="mb-2 flex items-baseline gap-2">
          <h2 className="text-3xl font-bold text-white">
            {profile.name}, {profile.age}
          </h2>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-3 text-sm text-slate-300">
          <span className="flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-rose-400" />
            {profile.city}, {profile.country}
          </span>
          {profile.distance && (
            <span className="flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-violet-400" />
              {profile.distance}
            </span>
          )}
        </div>
        {profile.bio && (
          <p className="mb-3 line-clamp-2 text-sm text-slate-200">{profile.bio}</p>
        )}
        {languages.length > 0 && (
          <div className="mb-3 flex items-center gap-1.5 text-xs text-slate-400">
            <Languages className="h-3.5 w-3.5" />
            {languages.join(" · ")}
          </div>
        )}
        {interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {interests.slice(0, 5).map((interest) => (
              <span
                key={interest}
                className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium text-white backdrop-blur-sm"
              >
                {interest}
              </span>
            ))}
            {interests.length > 5 && (
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-300">
                +{interests.length - 5}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
