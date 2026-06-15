import { getSession } from "@/lib/auth";
import { Navbar } from "@/components/layout/Navbar";
import { LandingContent } from "@/components/home/LandingContent";

export default async function HomePage() {
  const session = await getSession();

  return (
    <div className="min-h-screen">
      <Navbar user={session} />
      <LandingContent isLoggedIn={!!session} />
    </div>
  );
}
