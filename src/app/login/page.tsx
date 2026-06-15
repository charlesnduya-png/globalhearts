"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, LogIn } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { setAuthToken } from "@/lib/api";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
        credentials: "include",
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Login failed");
        return;
      }

      if (data.token) setAuthToken(data.token);

      window.location.href = data.hasProfile ? "/app/feed" : "/onboarding";
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="mb-6 inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600">
              <Heart className="h-5 w-5 fill-white text-white" />
            </div>
            <span className="text-xl font-bold">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-white">Log In</h1>
          <p className="mt-2 text-slate-400">
            Already have an account? Enter your email and password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            autoComplete="current-password"
            required
          />
          <Button
            type="submit"
            loading={loading}
            className="w-full gap-2 py-3.5 text-base shadow-lg shadow-rose-500/30"
          >
            <LogIn className="h-5 w-5" />
            Log In
          </Button>
          <p className="text-center text-sm">
            <Link href="/forgot-password" className="text-rose-400 hover:text-rose-300">
              Forgot your password?
            </Link>
          </p>
        </form>

        <div className="mt-8 text-center">
          <p className="mb-4 text-sm text-slate-500">Don&apos;t have an account yet?</p>
          <Link
            href="/register"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-rose-500 to-violet-600 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-rose-500/30 transition hover:from-rose-400 hover:to-violet-500 active:scale-[0.98]"
          >
            Sign Up — Create Account
          </Link>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Demo account: demo@globalhearts.com / password123
        </p>
      </div>
    </div>
  );
}
