"use client";

import { useState } from "react";
import Link from "next/link";
import { Heart, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [resetUrl, setResetUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResetUrl("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Request failed");
        return;
      }

      if (data.resetUrl) setResetUrl(data.resetUrl);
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
          <h1 className="text-2xl font-bold text-white">Forgot password</h1>
          <p className="mt-2 text-slate-400">
            Enter your email to get a password reset link
          </p>
        </div>

        <form onSubmit={handleSubmit} className="glass space-y-4 rounded-2xl p-6 sm:p-8">
          {error && (
            <div className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-400">
              {error}
            </div>
          )}
          {resetUrl && (
            <div className="rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-300">
              <p className="mb-2">Your reset link (valid for 1 hour):</p>
              <Link href={resetUrl} className="break-all underline">
                Reset password
              </Link>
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
          <Button type="submit" loading={loading} className="w-full gap-2 py-3.5">
            <KeyRound className="h-5 w-5" />
            Get reset link
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/login" className="text-rose-400 hover:text-rose-300">
            Back to log in
          </Link>
        </p>
      </div>
    </div>
  );
}
