import { cn } from "@/lib/utils";

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & {
  label?: string;
  error?: string;
  options: readonly string[] | { value: string; label: string }[];
};

export function Select({ label, error, options, className, id, ...props }: SelectProps) {
  const selectId = id || label?.toLowerCase().replace(/\s+/g, "-");
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={selectId} className="block text-sm font-medium text-slate-300">
          {label}
        </label>
      )}
      <select
        id={selectId}
        className={cn("input-field cursor-pointer", error && "border-red-500/50", className)}
        {...props}
      >
        {options.map((opt) =>
          typeof opt === "string" ? (
            <option key={opt} value={opt} className="bg-slate-900">
              {opt}
            </option>
          ) : (
            <option key={opt.value} value={opt.value} className="bg-slate-900">
              {opt.label}
            </option>
          )
        )}
      </select>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
