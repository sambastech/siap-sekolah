import { useQueryClient } from '@tanstack/react-query';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { useMe } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import { PRIMARY_ORIGIN } from '@/lib/site-host';

function formatRemaining(expiresAt: string | null, nowMs: number): string {
  if (!expiresAt) return '';
  const diffSec = Math.max(0, Math.floor((new Date(expiresAt).getTime() - nowMs) / 1000));
  const m = Math.floor(diffSec / 60);
  const s = diffSec % 60;
  return `${m}m ${String(s).padStart(2, '0')}d`;
}

export function ImpersonationBanner() {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const active = me?.impersonation?.active === true;
  const expiresAt = me?.impersonation?.expiresAt ?? null;
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    if (!active || !expiresAt) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [active, expiresAt]);

  if (!active) return null;

  const remaining = formatRemaining(expiresAt, nowMs);

  const handleStop = async () => {
    setStopping(true);
    try {
      await api.post('/auth/impersonate/stop');
    } catch {
      // Ignore error and force redirect out of school session
    } finally {
      qc.clear();
      const isLocal =
        window.location.hostname === 'localhost' || window.location.hostname.endsWith('.localhost');
      const port = window.location.port ? `:${window.location.port}` : '';
      window.location.href = isLocal
        ? `${window.location.protocol}//localhost${port}/`
        : `${PRIMARY_ORIGIN}/`;
    }
  };

  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 bg-amber-600 px-4 py-2 text-xs font-medium text-white"
    >
      <div className="flex items-center gap-2">
        <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
        <span>
          Mode Impersonation Super Admin aktif untuk <strong>{me?.school.name}</strong>
          {remaining ? ` (sisa waktu ${remaining})` : ''}. Semua aksi dicatat pada log audit.
        </span>
      </div>
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={stopping}
        onClick={() => void handleStop()}
        className="h-7 gap-1.5 bg-white px-3 text-xs font-semibold text-amber-950 hover:bg-amber-50"
      >
        <LogOut className="size-3.5" aria-hidden="true" />
        {stopping ? 'Mengakhiri...' : 'Akhiri Impersonation'}
      </Button>
    </div>
  );
}
