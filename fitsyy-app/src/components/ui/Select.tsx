import { forwardRef } from 'react';
import type { SelectHTMLAttributes } from 'react';
import { cn } from '../../lib/utils';

type SelectProps = SelectHTMLAttributes<HTMLSelectElement>;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, ...props }, ref) => {
    return (
      <select
        ref={ref}
        className={cn(
          'h-11 w-full cursor-pointer rounded-pill border border-line bg-surface-inset px-5 text-sm text-ink outline-none transition-colors focus:border-mint-600 focus:ring-2 focus:ring-mint-500/20',
          className
        )}
        {...props}
      />
    );
  }
);
Select.displayName = 'Select';
