import { cn } from 'cn';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  ShieldAlert,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

const STATUS_STYLE: Record<string, { label: string; className: string }> = {
  ACTIVE: { label: 'Aktif', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  TRIAL: { label: 'Trial', className: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  PAST_DUE: { label: 'Jatuh Tempo', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  SUSPENDED: { label: 'Ditangguhkan', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  CANCELLED: { label: 'Dibatalkan', className: 'border-slate-200 bg-slate-100 text-slate-600' },
  INACTIVE: { label: 'Nonaktif', className: 'border-slate-200 bg-slate-100 text-slate-600' },
  PENDING: { label: 'Menunggu', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  APPROVED: { label: 'Disetujui', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  REJECTED: { label: 'Ditolak', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  UNPAID: { label: 'Belum Lunas', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  PAID: { label: 'Lunas', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  VOID: { label: 'Batal', className: 'border-slate-200 bg-slate-100 text-slate-600' },
  SENDING: { label: 'Mengirim', className: 'border-sky-200 bg-sky-50 text-sky-700' },
  SENT: { label: 'Terkirim', className: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  FAILED: { label: 'Gagal', className: 'border-rose-200 bg-rose-50 text-rose-700' },
  verified: {
    label: 'Terverifikasi',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  pending_dns: { label: 'Menunggu DNS', className: 'border-amber-200 bg-amber-50 text-amber-800' },
  requested: { label: 'Diajukan', className: 'border-sky-200 bg-sky-50 text-sky-700' },
  none: { label: 'Belum Diatur', className: 'border-slate-200 bg-slate-100 text-slate-600' },
};

export function SaStatusBadge({ status, label }: { status: string; label?: string }) {
  const cfg = STATUS_STYLE[status] ?? {
    label: status,
    className: 'border-slate-200 bg-slate-100 text-slate-700',
  };
  return (
    <Badge variant="outline" className={cn('font-medium', cfg.className)}>
      {label ?? cfg.label}
    </Badge>
  );
}

export function SaPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function SaErrorAlert({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert variant="destructive" className="border-rose-200 bg-rose-50/70">
      <AlertCircle className="size-4" />
      <AlertTitle>Gagal memuat data</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>{message}</span>
        {onRetry && (
          <Button size="sm" variant="outline" onClick={onRetry}>
            Coba Lagi
          </Button>
        )}
      </AlertDescription>
    </Alert>
  );
}

export function SaEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-white px-6 py-12 text-center">
      <div className="flex size-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <Inbox className="size-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-800">{title}</p>
      {description && <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function SaPagination({
  page,
  pageSize,
  total,
  onPageChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
}) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(total, page * pageSize);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
      <span className="tabular-nums">
        Menampilkan <strong className="text-slate-700">{start}</strong> sampai{' '}
        <strong className="text-slate-700">{end}</strong> dari{' '}
        <strong className="text-slate-700">{total.toLocaleString('id-ID')}</strong> data
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="size-4" />
          Sebelumnya
        </Button>
        <span className="px-2 font-medium text-slate-700 tabular-nums">
          {page} / {totalPages}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Berikutnya
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}

export function SaToggle({
  id,
  checked,
  onCheckedChange,
  disabled,
  label,
}: {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'bg-indigo-600' : 'bg-slate-200',
      )}
    >
      <span
        className={cn(
          'pointer-events-none block size-5 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0',
        )}
      />
    </button>
  );
}

export function SaCopyField({
  label,
  value,
  mono = true,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(`${label} disalin`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Gagal menyalin ke clipboard');
    }
  };

  return (
    <div className="space-y-1">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
        <span
          className={cn(
            'min-w-0 flex-1 break-all text-sm text-slate-900',
            mono && 'font-mono text-xs',
          )}
        >
          {value}
        </span>
        <Button type="button" size="icon-xs" variant="ghost" onClick={handleCopy} title="Salin">
          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
        </Button>
      </div>
    </div>
  );
}

export interface SaCredentialItem {
  label: string;
  value: string;
  mono?: boolean;
}

export function SaCredentialDialog({
  open,
  onOpenChange,
  title,
  description,
  items,
  warning = 'Kredensial sensitif ini hanya ditampilkan satu kali. Simpan sekarang sebelum menutup jendela.',
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  items: SaCredentialItem[];
  warning?: string;
}) {
  const copyAll = async () => {
    const text = items.map((item) => `${item.label}: ${item.value}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Semua kredensial disalin');
    } catch {
      toast.error('Gagal menyalin');
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
            <ShieldAlert className="mt-0.5 size-4 shrink-0 text-amber-600" />
            <span>{warning}</span>
          </div>
          <div className="space-y-2.5">
            {items.map((item) => (
              <SaCopyField
                key={item.label}
                label={item.label}
                value={item.value}
                mono={item.mono ?? true}
              />
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={copyAll}>
            <Copy className="size-4" />
            Salin Semua
          </Button>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
