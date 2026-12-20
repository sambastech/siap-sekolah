import { Download } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { apiDownload } from '@/lib/api';

export function ExcelExportButton({
  path,
  filename,
  label = 'Export Excel',
  size,
}: {
  path: string;
  filename: string;
  label?: string;
  size?: 'sm' | 'default';
}) {
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try {
      await apiDownload(path, filename);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunduh file');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Button type="button" variant="outline" size={size} disabled={busy} onClick={() => void run()}>
      <Download className="size-4" aria-hidden="true" />
      {busy ? 'Mengunduh...' : label}
    </Button>
  );
}
