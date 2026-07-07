import type { ReactNode } from 'react';

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-card border border-dashed border-line py-16 text-center">
      {icon && <div className="text-ink-faint">{icon}</div>}
      <div className="text-sm font-medium text-ink">{title}</div>
      {description && <div className="max-w-xs text-xs text-ink-muted">{description}</div>}
      {action}
    </div>
  );
}
