
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
  valueColor?: string;
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor = "text-primary",
  valueColor = "text-foreground",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <span
          className={`flex h-10 w-10 items-center justify-center rounded-lg bg-surface-secondary ${iconColor}`}
        >
          <Icon size={20} strokeWidth={1.8} />
        </span>
      </div>

      <p
        className={`mt-5 font-mono text-3xl font-semibold tracking-tight ${valueColor}`}
      >
        {value.toLocaleString()}
      </p>

      <p className="mt-2 text-xs text-muted">
        {description}
      </p>
    </div>
  );
}
