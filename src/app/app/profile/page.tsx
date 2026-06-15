"use client";

import { useEffect, useState } from "react";
import {
  MapPin,
  Languages,
  LogOut,
  Camera,
  Mail,
  Settings,
  FileText,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { SmartImage } from "@/components/ui/SmartImage";
import { ImageUpload } from "@/components/upload/ImageUpload";
import { PostCard, type PostData } from "@/components/feed/PostCard";
import { ProfileHighlights } from "@/components/highlights/ProfileHighlights";
import { ProfileFollowStats } from "@/components/profile/ProfileFollowStats";
import { authFetch, clearAuthToken } from "@/lib/api";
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

type AccountUser = {
  id: string;
  email: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [account, setAccount] = useState<AccountUser | null>(null);
  const [posts, setPosts] = useState<PostData[]>([]);
  const [stats, setStats] = useState({
    postCount: 0,
    followerCount: 0,
    followingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [showPhotoUpload, setShowPhotoUpload] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [profileRes, meRes] = await Promise.all([
          authFetch("/api/profile"),
          authFetch("/api/auth/me"),
        ]);
        const profileData = await profileRes.json();
        const meData = await meRes.json();

        setProfile(profileData.profile);

        if (meData.user) {
          setAccount({ id: meData.user.id, email: meData.user.email });

          const userRes = await authFetch(`/api/users/${meData.user.id}`);
          const userData = await userRes.json();
          if (userRes.ok && userData.user) {
            setPosts(userData.posts || []);
            setStats({
              postCount: userData.user.postCount,
              followerCount: userData.user.followerCount,
              followingCount: userData.user.followingCount,
            });
          }
        }
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  async function updatePhoto(photoUrl: string | null) {
    if (!profile || !photoUrl) return;
    setPhotoSaving(true);
    try {
      const res = await authFetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          interests: parseJsonArray(profile.interests),
          languages: parseJsonArray(profile.languages),
          photoUrl,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProfile(data.profile);
        setShowPhotoUpload(false);
      }
    } finally {
      setPhotoSaving(false);
    }
  }

  async function handleLogout() {
    await authFetch("/api/auth/logout", { method: "POST" });
    clearAuthToken();
    window.location.href = "/";
  }

  function handlePostDeleted(postId: string) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    setStats((prev) => ({
      ...prev,
      postCount: Math.max(0, prev.postCount - 1),
    }));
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
    <div className="mx-auto max-w-md space-y-6">
      <h1 className="text-2xl font-bold text-white">My Profile</h1>

      <div className="glass overflow-hidden rounded-3xl">
        <div className="relative h-64">
          <SmartImage
            src={profile.photoUrl}
            alt={profile.name}
            fill
            className="object-cover"
            sizes="(max-width: 640px) 100vw, 400px"
          />
          <button
            onClick={() => setShowPhotoUpload(!showPhotoUpload)}
            className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-black/60 px-3 py-1.5 text-xs text-white backdrop-blur-sm hover:bg-black/80"
          >
            <Camera className="h-3.5 w-3.5" />
            Change Photo
          </button>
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
          {account?.id && (
            <ProfileFollowStats
              userId={account.id}
              userName={profile.name}
              postCount={stats.postCount}
              followerCount={stats.followerCount}
              followingCount={stats.followingCount}
            />
          )}
          {showPhotoUpload && (
            <div className="rounded-xl border border-white/10 bg-white/5 p-4">
              <ImageUpload
                value={profile.photoUrl}
                onChange={(result) => result && updatePhoto(result.url)}
                kind="profile"
                label="Change photo"
                variant="compact"
              />
              {photoSaving && (
                <p className="mt-2 text-center text-xs text-rose-400">Saving...</p>
              )}
            </div>
          )}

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
        </div>
      </div>

      {account?.id && (
        <div className="glass rounded-3xl p-6">
          <ProfileHighlights userId={account.id} isSelf />
        </div>
      )}

      <div className="glass rounded-3xl p-6">
        <div className="mb-4 flex items-center gap-2">
          <Settings className="h-5 w-5 text-rose-400" />
          <h2 className="text-lg font-semibold text-white">Account</h2>
        </div>
        <div className="space-y-3">
          {account?.email && (
            <div className="flex items-center gap-3 rounded-xl bg-white/5 px-4 py-3">
              <Mail className="h-4 w-4 shrink-0 text-slate-400" />
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Email</p>
                <p className="truncate text-sm text-white">{account.email}</p>
              </div>
            </div>
          )}
          <Button
            variant="secondary"
            className="w-full"
            onClick={() => router.push("/onboarding")}
          >
            Update profile details
          </Button>
          <Button
            variant="ghost"
            className="w-full text-red-400"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Log Out
          </Button>
        </div>
      </div>

      <div>
        <div className="mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-violet-400" />
          <h2 className="text-lg font-semibold text-white">My Posts</h2>
          <span className="text-sm text-slate-500">({posts.length})</span>
        </div>

        {posts.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center">
            <p className="text-sm text-slate-400">
              You haven&apos;t posted anything yet.
            </p>
            <Button
              className="mt-4"
              variant="secondary"
              onClick={() => router.push("/app/feed")}
            >
              Go to Feed to post
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {posts.map((post) => (
              <PostCard
                key={post.id}
                post={{ ...post, isOwnPost: true }}
                onDelete={handlePostDeleted}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
