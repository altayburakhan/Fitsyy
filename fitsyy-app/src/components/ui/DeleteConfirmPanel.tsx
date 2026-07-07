import { Trash2 } from 'lucide-react';
import { Button } from './Button';
import { ErrorBanner } from './ErrorBanner';

interface DeleteConfirmPanelProps {
  title: string;
  description?: string;
  onCancel: () => void;
  onConfirm: () => void;
  saving: boolean;
  error?: string;
}

export function DeleteConfirmPanel({
  title,
  description = 'Bu işlem geri alınamaz.',
  onCancel,
  onConfirm,
  saving,
  error,
}: DeleteConfirmPanelProps) {
  return (
    <div className="mt-2 flex flex-col gap-5">
      <div className="py-2 text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-pill border border-error/40 bg-error/20">
          <Trash2 size={24} className="text-error" />
        </div>
        <div className="mb-2 text-base font-semibold text-white">{title}</div>
        <div className="text-sm text-ink-faint">{description}</div>
      </div>
      {error && <ErrorBanner>{error}</ErrorBanner>}
      <div className="flex gap-2.5">
        <Button variant="secondary" onClick={onCancel} className="flex-1">İptal</Button>
        <Button
          variant="danger"
          onClick={onConfirm}
          disabled={saving}
          className="flex-1 border-none bg-error text-white shadow-none hover:bg-error/90"
        >
          {saving ? 'Siliniyor...' : 'Evet, Sil'}
        </Button>
      </div>
    </div>
  );
}
