import { forwardRef } from 'react';
import type { InputHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          'h-11 w-full rounded-pill border bg-surface-inset px-5 text-sm text-ink outline-none transition-colors placeholder:text-ink-faint',
          error
            ? 'border-error focus:ring-2 focus:ring-error/20'
            : 'border-line focus:border-mint-600 focus:ring-2 focus:ring-mint-500/20',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';
