"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, LogIn, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { setAuthToken } from "@/lib/api";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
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
        setError(data.error || "Registration failed");
        return;
      }

      if (data.token) setAuthToken(data.token);

      window.location.href = "/onboarding";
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
          <h1 className="text-2xl font-bold text-white">Sign Up</h1>
          <p className="mt-2 text-slate-400">
            Create your free account — open to everyone worldwide
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
              {error.includes("already exists") && (
                <Link href="/login" className="mt-2 block font-medium text-rose-300 hover:underline">
                  Log in with this email instead →
                </Link>
              )}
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
            required
          />
          <Input
            label="Confirm Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat your password"
            autoComplete="new-password"
            required
          />
          <Button
            type="submit"
            loading={loading}
            className="w-full gap-2 bg-gradient-to-r from-rose-500 to-violet-600 py-3.5 text-base shadow-lg shadow-rose-500/30 hover:from-rose-400 hover:to-violet-500"
          >
            <UserPlus className="h-5 w-5" />
            Create Account
          </Button>
        </form>

        <div className="mt-8 text-center">
          <p className="mb-4 text-sm text-slate-500">Already have an account?</p>
          <Link
            href="/login"
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-6 py-3.5 text-base font-semibold text-rose-200 transition hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white active:scale-[0.98]"
          >
            <LogIn className="h-5 w-5" />
            Log In
          </Link>
        </div>
      </div>
    </div>
  );
}
