import type { ReactNode } from 'react';

export function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sm border border-error/40 bg-error/15 px-3.5 py-2.5 text-sm text-error">
      {children}
    </div>
  );
}
