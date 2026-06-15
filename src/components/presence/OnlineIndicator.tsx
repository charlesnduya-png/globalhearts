import { cn } from "@/lib/utils";

type OnlineIndicatorProps = {
  online: boolean;
  size?: "sm" | "md";
  className?: string;
};

export function OnlineIndicator({
  online,
  size = "md",
  className,
}: OnlineIndicatorProps) {
  if (!online) return null;

  return (
    <span
      className={cn(
        "absolute bottom-0 right-0 rounded-full bg-emerald-500 ring-2 ring-slate-950",
        size === "sm" ? "h-2.5 w-2.5" : "h-3 w-3",
        className
      )}
      title="Online"
      aria-label="Online"
    />
  );
}
