import { forwardRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Adds hover elevation + lift — use for genuinely clickable cards. */
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, interactive, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'rounded-xl border border-line bg-surface-card p-5 shadow-card transition-all duration-200',
          interactive && 'cursor-pointer hover:-translate-y-0.5 hover:border-mint-500/40 hover:shadow-card-hover',
          className
        )}
        {...props}
      />
    );
  }
);
Card.displayName = 'Card';
