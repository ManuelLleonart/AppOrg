import { cn } from "@/lib/cn";

export function Progress({ value = 0, className }: { value?: number; className?: string }) {
  return (
    <div className={cn("h-2 w-full overflow-hidden rounded-full bg-white/50 dark:bg-slate-800", className)}>
      <div
        className="h-full rounded-full bg-slate-900 transition-all duration-500 dark:bg-slate-100"
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}
