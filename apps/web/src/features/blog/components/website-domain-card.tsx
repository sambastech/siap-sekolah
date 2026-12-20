import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/hooks/use-confirm';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  Loader2,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { SchoolDomainGuide } from '@/components/school-domain-guide';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDateTimeWib } from '@/features/core/types';
import { api } from '@/lib/api';

import {
  useWebsiteDomain,
  websiteDomainKey,
  type DnsCheck,
  type SchoolDomainStatus,
  type SchoolDomainView,
} from '../use-website-domain';
import { DomainExample, DomainProgress } from './website-domain-help';
import { errorText } from '@/lib/error-text';

function StatusBadge({ status }: { status: SchoolDomainStatus }) {
  if (status === 'ACTIVE') {
    return (
      <Badge variant="outline" className="border-emerald-300 text-emerald-700">
        <CheckCircle2 className="size-3" aria-hidden="true" />
        Aktif
      </Badge>
    );
  }
  if (status === 'NONE') return null;
  return (
    <Badge variant="outline" className="border-amber-300 text-amber-700">
      <Clock className="size-3" aria-hidden="true" />
      {status === 'REQUESTED' ? 'Diajukan' : 'Menunggu aktivasi'}
    </Badge>
  );
}

function DomainForm({ view, schoolName }: { view: SchoolDomainView; schoolName: string }) {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [domain, setDomain] = useState(view.customDomain ?? '');
  const [check, setCheck] = useState<DnsCheck | null>(null);
  const current = view.customDomain;
  const active = view.status === 'ACTIVE';

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: websiteDomainKey });
    void qc.invalidateQueries({ queryKey: ['notifications'] });
  };

  const saveMut = useMutation({
    mutationFn: (value: string | null) =>
      api.put<{ customDomain: string | null }>('/blog/website/domain', { domain: value }),
    onSuccess: (res) => {
      setCheck(null);
      toast.success(
        res.customDomain
          ? 'Domain diajukan. Admin SIAP Sekolah akan memprosesnya.'
          : 'Domain dilepas. Website kembali ke alamat bawaan.',
      );
      refresh();
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan domain')),
  });

  const checkMut = useMutation({
    mutationFn: () => api.post<DnsCheck>('/blog/website/domain/check'),
    onSuccess: (res) => setCheck(res),
    onError: (err) => toast.error(errorText(err, 'Gagal memeriksa DNS')),
  });

  const dirty = domain.trim().toLowerCase() !== (current ?? '');
  const busy = saveMut.isPending || checkMut.isPending;

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <Globe className="size-4" aria-hidden="true" />
            Domain Website
            <StatusBadge status={view.status} />
          </CardTitle>
          <CardDescription>
            Pakai domain sekolah sendiri, mis. <code>www.namasekolahanda.sch.id</code>. Saat ini
            website ada di{' '}
            <code className="break-all">
              {active && current
                ? current
                : `${view.appDomain}/site/${view.slug ?? 'alamat-sekolah'}`}
            </code>
            .
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!view.slug && (
            <Alert>
              <AlertDescription>
                Sekolah belum punya alamat website. Hubungi admin SIAP Sekolah terlebih dahulu.
              </AlertDescription>
            </Alert>
          )}

          <form
            className="flex flex-col gap-2 sm:flex-row sm:items-end"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!domain.trim()) return;
              if (
                active &&
                !(await confirm({
                  title: `Ganti domain ${current}?`,
                  description:
                    'Domain yang sedang aktif akan nonaktif sampai domain baru diaktifkan.',
                  confirmLabel: 'Ganti domain',
                }))
              ) {
                return;
              }
              saveMut.mutate(domain.trim());
            }}
          >
            <div className="flex flex-1 flex-col gap-1.5">
              <Label htmlFor="school-custom-domain">Domain</Label>
              <Input
                id="school-custom-domain"
                placeholder="www.namasekolahanda.sch.id"
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                autoComplete="off"
                spellCheck={false}
                disabled={!view.slug}
              />
            </div>
            <Button type="submit" disabled={!view.slug || !domain.trim() || !dirty || busy}>
              {saveMut.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="size-4" aria-hidden="true" />
              )}
              {current ? 'Ajukan Perubahan' : 'Ajukan Domain'}
            </Button>
          </form>

          {current && !active && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
              {view.requestedAt && <>Diajukan {formatDateTimeWib(view.requestedAt)}. </>}
              Atur DNS sesuai petunjuk di bawah, lalu klik “Cek DNS”. Admin SIAP Sekolah akan
              mengaktifkan domain dan Anda mendapat notifikasi di ikon lonceng.
            </p>
          )}

          {check && (
            <Alert variant={check.ok ? 'default' : 'destructive'}>
              {check.ok ? (
                <CheckCircle2 className="size-4" aria-hidden="true" />
              ) : (
                <Clock className="size-4" aria-hidden="true" />
              )}
              <AlertDescription>{check.message}</AlertDescription>
            </Alert>
          )}

          {current && (
            <div className="flex flex-wrap items-center gap-2">
              {!active && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => checkMut.mutate()}
                  disabled={busy}
                >
                  {checkMut.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RefreshCw className="size-4" aria-hidden="true" />
                  )}
                  Cek DNS
                </Button>
              )}
              {active && (
                <Button asChild variant="outline">
                  <a href={`https://${current}/`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" aria-hidden="true" />
                    Buka Website
                  </a>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="text-destructive"
                disabled={busy}
                onClick={async () => {
                  const ok = await confirm({
                    title: active
                      ? `Lepas domain ${current}?`
                      : `Batalkan pengajuan domain ${current}?`,
                    description: active ? 'Website kembali ke alamat bawaan.' : undefined,
                    confirmLabel: active ? 'Lepas domain' : 'Batalkan pengajuan',
                    cancelLabel: 'Kembali',
                    destructive: true,
                  });
                  if (ok) saveMut.mutate(null);
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {active ? 'Lepas Domain' : 'Batalkan Pengajuan'}
              </Button>
            </div>
          )}

          {active && view.verifiedAt && (
            <p className="text-xs text-muted-foreground">
              Aktif sejak {formatDateTimeWib(view.verifiedAt)}. Alamat lama{' '}
              <code>/site/{view.slug}</code> otomatis dialihkan ke domain ini.
            </p>
          )}
        </CardContent>
      </Card>

      {!active && <DomainExample domain={current} appDomain={view.appDomain} />}

      {!active && (
        <SchoolDomainGuide
          audience="school"
          domain={current}
          appDomain={view.appDomain}
          appDomainIps={view.appDomainIps}
          schoolName={schoolName}
        />
      )}
    </>
  );
}

export function WebsiteDomainSection({ schoolName }: { schoolName: string }) {
  const { data, isLoading, error } = useWebsiteDomain();
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }
  if (isLoading || !data) return <Skeleton className="h-40 w-full" />;
  return (
    <div className="flex flex-col gap-4">
      <DomainProgress status={data.status} />
      <DomainForm
        key={`${data.customDomain ?? ''}-${data.status}`}
        view={data}
        schoolName={schoolName}
      />
    </div>
  );
}
