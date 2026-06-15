import Image from "next/image";
import { cn } from "@/lib/utils";

export function RoomAvatar({
  name,
  photoUrl,
  size = "md",
  className,
}: {
  name: string;
  photoUrl: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const sizes = { sm: "h-12 w-12", md: "h-16 w-16", lg: "h-24 w-24" };
  const px = { sm: "48px", md: "64px", lg: "96px" };

  if (!photoUrl) {
    return (
      <div
        className={cn(
          "flex items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-rose-500 font-bold text-white ring-2 ring-slate-800",
          sizes[size],
          className
        )}
      >
        {name.charAt(0).toUpperCase()}
      </div>
    );
  }

  return (
    <div className={cn("relative overflow-hidden rounded-full ring-2 ring-slate-800", sizes[size], className)}>
      <Image src={photoUrl} alt={name} fill className="object-cover" sizes={px[size]} />
    </div>
  );
}
