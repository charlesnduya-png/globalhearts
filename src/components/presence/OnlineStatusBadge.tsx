type OnlineStatusBadgeProps = {
  online?: boolean;
  className?: string;
};

export function OnlineStatusBadge({ online, className }: OnlineStatusBadgeProps) {
  if (!online) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400 ${className ?? ""}`}
    >
      <span className="h-2 w-2 rounded-full bg-emerald-500" />
      Online now
    </span>
  );
}
