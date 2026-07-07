import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  /** Sticky footer rendered below a scrollable body — use for modals with long/variable-height content (e.g. a preview table) plus fixed action buttons. */
  footer?: ReactNode;
  className?: string;
}

export function Modal({ isOpen, onClose, title, description, children, footer, className }: ModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEscape);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'auto';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" role="dialog" aria-modal="true">
      <div className="flex min-h-screen items-center justify-center p-4">
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm"
          aria-hidden="true"
          onClick={onClose}
        />
        <div
          className={cn(
            'relative z-10 flex w-full max-w-lg flex-col rounded-card border border-line bg-surface-card shadow-elevate',
            footer && 'max-h-[85vh]',
            className
          )}
        >
          <button
            onClick={onClose}
            type="button"
            className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-pill bg-surface-item text-ink-muted hover:text-ink"
          >
            <span className="sr-only">Kapat</span>
            <X size={18} />
          </button>

          <div className={cn('p-6 sm:p-8', footer && 'flex-1 overflow-y-auto')}>
            {title && <h3 className="mb-1 pr-8 text-xl font-bold text-white">{title}</h3>}
            {description && <p className="mb-4 text-sm text-ink-muted">{description}</p>}
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-line p-6 sm:p-8">{footer}</div>
          )}
        </div>
      </div>
    </div>
  );
}
