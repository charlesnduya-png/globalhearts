import Link from "next/link";
import {
  Heart,
  Globe,
  MessageCircle,
  Users,
  MapPin,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";

const features = [
  {
    icon: Globe,
    title: "World Feed",
    description:
      "See posts from people in 190+ countries. Share your life, follow creators worldwide, and stay connected across time zones.",
  },
  {
    icon: Users,
    title: "Follow & Connect",
    description:
      "Build your global network. Follow interesting people, comment on their posts, and discover communities everywhere.",
  },
  {
    icon: Heart,
    title: "Date Mode",
    description:
      "Looking for romance? Switch to Date Mode to swipe, match, and chat with people who share your interests.",
  },
  {
    icon: MessageCircle,
    title: "Text & Voice Call",
    description:
      "Message anyone worldwide, follow their posts, like and comment — or jump on a voice call instantly.",
  },
];

const stats = [
  { value: "2M+", label: "Global members" },
  { value: "190+", label: "Countries" },
  { value: "1M+", label: "Posts shared" },
  { value: "4.9★", label: "User rating" },
];

export default async function HomePage() {
  const session = await getSession();

  return (
    <div className="min-h-screen">
      <Navbar user={session} />

      {/* Hero */}
      <section className="relative overflow-hidden px-4 pb-20 pt-32 sm:px-6 lg:pb-32 lg:pt-40">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-40 top-20 h-96 w-96 rounded-full bg-rose-500/10 blur-3xl" />
          <div className="absolute -right-40 top-40 h-96 w-96 rounded-full bg-violet-500/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-5xl text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-sm text-rose-300">
            <Heart className="h-4 w-4 fill-rose-400 text-rose-400" />
            Social + Dating, worldwide
          </div>

          <h1 className="mb-6 text-5xl font-extrabold leading-tight tracking-tight sm:text-6xl lg:text-7xl">
            Your Global
            <br />
            <span className="gradient-text">Social Network</span>
          </h1>

          <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-400 sm:text-xl">
            Share moments, follow people worldwide, and find love — all in one place.
            Global Hearts is where cultures connect and stories unfold.
          </p>

          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href={session ? "/app/feed" : "/register"} className="btn-primary px-8 py-4 text-base">
              {session ? "Open World Feed" : "Join Free — Go Global"}
            </Link>
            <Link href="#features" className="btn-secondary px-8 py-4 text-base">
              Learn More
            </Link>
          </div>

          <div className="mt-16 grid grid-cols-2 gap-6 sm:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="glass rounded-2xl p-4">
                <div className="text-2xl font-bold text-white sm:text-3xl">{stat.value}</div>
                <div className="mt-1 text-sm text-slate-400">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-6xl">
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
              Why <span className="gradient-text">Global Hearts</span>?
            </h2>
            <p className="mx-auto max-w-xl text-slate-400">
              Built for the modern world — where distance is just a number and
              connection is everything.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, description }) => (
              <div key={title} className="glass card-hover rounded-2xl p-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500/20 to-violet-500/20">
                  <Icon className="h-6 w-6 text-rose-400" />
                </div>
                <h3 className="mb-2 text-lg font-semibold text-white">{title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-4xl">
          <h2 className="mb-12 text-center text-3xl font-bold sm:text-4xl">
            How <span className="gradient-text">Global Hearts</span> works
          </h2>
          <div className="space-y-8">
            {[
              {
                step: "01",
                title: "Join the world feed",
                desc: "Create your profile and start posting. Share photos, thoughts, and moments visible worldwide.",
              },
              {
                step: "02",
                title: "Follow people globally",
                desc: "Explore profiles from Tokyo to Paris to Lagos. Follow who inspires you and build your network.",
              },
              {
                step: "03",
                title: "Connect & date",
                desc: "Comment, chat, and switch to Date Mode when you're ready to find someone special.",
              },
            ].map((item) => (
              <div key={item.step} className="flex gap-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-violet-600 text-sm font-bold">
                  {item.step}
                </div>
                <div>
                  <h3 className="mb-1 text-xl font-semibold text-white">{item.title}</h3>
                  <p className="text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-3xl">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-rose-600/30 via-rose-500/20 to-violet-600/30 p-10 text-center sm:p-16">
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDM0djItSDI0di0yaDEyek0zNiAyNHYySDI0di0yaDEyeiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
            <Users className="mx-auto mb-4 h-10 w-10 text-rose-300" />
            <h2 className="mb-4 text-3xl font-bold text-white sm:text-4xl">
              Ready to go global?
            </h2>
            <p className="mb-8 text-slate-300">
              Join millions sharing, connecting, and finding love across every continent.
            </p>
            <Link href="/register" className="btn-primary px-10 py-4 text-base">
              Join Global Hearts — It&apos;s Free
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 px-4 py-10 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <div className="flex items-center gap-2">
            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
            <span className="font-semibold">
              Global<span className="text-rose-400">Hearts</span>
            </span>
          </div>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5" />
            Connecting hearts across every timezone
          </p>
          <p className="text-sm text-slate-600">© 2026 Global Hearts. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
