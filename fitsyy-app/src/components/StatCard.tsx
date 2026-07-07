import type { ReactNode } from 'react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  trend?: { value: number; positive: boolean };
}

export default function StatCard({ title, value, subtitle, icon, trend }: StatCardProps) {
  return (
    <div className="rounded-card border border-line bg-surface-card p-5">
      <div className="mb-4 flex items-start justify-between">
        <div className="flex size-11 items-center justify-center rounded-md bg-mint-500/10 text-mint-500">
          {icon}
        </div>
        {trend && (
          <span
            className={
              trend.positive
                ? 'rounded-pill bg-mint-500/15 px-2 py-1 text-xs font-medium text-mint-500'
                : 'rounded-pill bg-error/15 px-2 py-1 text-xs font-medium text-error'
            }
          >
            {trend.positive ? '+' : ''}
            {trend.value}%
          </span>
        )}
      </div>
      <div className="mb-1 text-sm text-ink-muted">{title}</div>
      <div className="text-2xl font-bold leading-none text-white">{value}</div>
      {subtitle && <div className="mt-1.5 text-xs text-ink-faint">{subtitle}</div>}
    </div>
  );
}
