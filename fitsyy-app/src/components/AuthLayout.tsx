import type { ReactNode } from 'react';
import { Dumbbell } from 'lucide-react';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  maxWidth?: number;
  headerRight?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, maxWidth = 400, headerRight }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full" style={{ maxWidth }}>
        <div className="mb-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-lg bg-mint-500 shadow-glow-lg">
              <Dumbbell size={22} className="text-black" />
            </div>
            <div>
              <div className="text-[22px] font-bold leading-none text-white">FitSyy</div>
              <div className="mt-[3px] text-xs text-ink-faint">Spor Salonu Yönetimi</div>
            </div>
          </div>
          {headerRight}
        </div>

        <div className="rounded-card border border-line bg-surface-card p-8">
          <h1 className="mb-1.5 text-xl font-bold text-white">{title}</h1>
          <p className="mb-7 text-sm text-ink-muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
