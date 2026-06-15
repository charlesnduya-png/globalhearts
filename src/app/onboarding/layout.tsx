import { AuthBootstrap } from "@/components/auth/AuthBootstrap";

export default function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <AuthBootstrap />
      {children}
    </>
  );
}
