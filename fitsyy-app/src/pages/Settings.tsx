import { Settings as SettingsIcon } from 'lucide-react';
import { Card } from '../components/ui/Card';

export default function Settings() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-2xl font-bold text-white">Ayarlar</h2>
        <p className="mt-1 text-sm text-ink-muted">Salon ve hesap ayarları</p>
      </div>

      <Card className="flex flex-col items-center gap-3 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-pill bg-mint-500/15 text-mint-500">
          <SettingsIcon size={26} />
        </div>
        <div className="text-base font-semibold text-white">Çok yakında</div>
        <p className="max-w-xs text-sm text-ink-faint">
          Salon profili, bildirim tercihleri ve hesap ayarları burada yakında yer alacak.
        </p>
      </Card>
    </div>
  );
}
