
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
}

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  iconColor = "text-primary",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-5 transition-colors hover:bg-surface-secondary/40">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted">
          {title}
        </p>

        <span className={`flex h-9 w-9 items-center justify-center rounded-lg bg-surface-secondary ${iconColor}`}>
          <Icon size={18} strokeWidth={1.8} />
        </span>
      </div>

      <p className="mt-5 font-mono text-3xl font-semibold tracking-tight text-foreground">
        {value.toLocaleString()}
      </p>

      <p className="mt-2 text-xs text-muted">
        {description}
      </p>
    </div>
  );
}
