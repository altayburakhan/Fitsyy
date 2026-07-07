import type { ReactNode } from 'react';
import { cn } from '../../lib/utils';

export type BadgeTone = 'mint' | 'error' | 'warning' | 'info' | 'lime' | 'neutral';

const toneClasses: Record<BadgeTone, string> = {
  mint: 'bg-mint-500/15 text-mint-500',
  error: 'bg-error/15 text-error',
  warning: 'bg-warning/15 text-warning',
  info: 'bg-info/15 text-info',
  lime: 'bg-lime/15 text-lime',
  neutral: 'bg-surface-item text-ink-muted',
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}

export function Badge({ children, tone = 'neutral', className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-pill px-2.5 py-1 text-xs font-medium',
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
