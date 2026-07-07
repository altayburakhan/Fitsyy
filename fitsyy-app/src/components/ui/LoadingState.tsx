import { Loader2 } from 'lucide-react';

export function LoadingState({ label = 'Yükleniyor...' }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-24 text-ink-muted">
      <Loader2 className="animate-spin text-mint-500" size={28} />
      <span className="text-sm">{label}</span>
    </div>
  );
}
