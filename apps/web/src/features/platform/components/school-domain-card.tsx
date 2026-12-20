import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useConfirm } from '@/hooks/use-confirm';
import { CheckCircle2, Clock, ExternalLink, Globe, Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatDateTimeWib } from '@/features/core/types';
import { api } from '@/lib/api';
import { errorText } from '@/lib/error-text';

export type SchoolDomainInfo = {
  id: string;
  slug: string | null;
  customDomain: string | null;
  customDomainVerifiedAt: string | null;
  customDomainRequestedAt: string | null;
  appDomain: string;
};

export function SchoolDomainCard({ school }: { school: SchoolDomainInfo }) {
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [domain, setDomain] = useState(school.customDomain ?? '');
  const refresh = () => qc.invalidateQueries({ queryKey: ['platform', 'school', school.id] });

  const saveMut = useMutation({
    mutationFn: (value: string | null) =>
      api.put<{ customDomain: string | null; customDomainVerifiedAt: string | null }>(
        `/platform/schools/${school.id}/domain`,
        {
          domain: value,
        },
      ),
    onSuccess: (res) => {
      setDomain(res.customDomain ?? '');
      toast.success(
        !res.customDomain
          ? 'Domain dilepas'
          : res.customDomainVerifiedAt
            ? 'Domain disimpan dan DNS sudah benar. Domain langsung aktif.'
            : 'Domain disimpan. DNS belum mengarah ke aplikasi; atur DNS lalu klik Cek DNS.',
      );
      void refresh();
      void qc.invalidateQueries({ queryKey: ['platform', 'activity'] });
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan domain')),
  });

  const verifyMut = useMutation({
    mutationFn: () => api.post(`/platform/schools/${school.id}/domain/verify`),
    onSuccess: () => {
      toast.success('DNS sudah benar. Domain aktif dan sekolah sudah diberi notifikasi.');
      void refresh();
      void qc.invalidateQueries({ queryKey: ['platform', 'activity'] });
    },
    onError: (err) => toast.error(errorText(err, 'DNS belum siap')),
  });

  const current = school.customDomain;
  const verified = !!current && !!school.customDomainVerifiedAt;
  const requestedAt = current && !verified ? school.customDomainRequestedAt : null;
  const dirty = domain.trim().toLowerCase() !== (current ?? '');
  const busy = saveMut.isPending || verifyMut.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <Globe className="size-4" aria-hidden="true" />
          Domain Kustom Website
          {current &&
            (verified ? (
              <Badge variant="outline" className="border-emerald-300 text-emerald-700">
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Aktif
              </Badge>
            ) : (
              <Badge variant="outline" className="border-amber-300 text-amber-700">
                <Clock className="size-3" aria-hidden="true" />
                {requestedAt ? 'Diajukan sekolah' : 'Menunggu DNS'}
              </Badge>
            ))}
        </CardTitle>
        <CardDescription>
          Website sekolah bisa dibuka di domain sendiri, mis.{' '}
          <code>www.namasekolahanda.sch.id</code>. Tanpa domain kustom, website ada di{' '}
          <code>
            {school.appDomain}/site/{school.slug ?? 'slug'}
          </code>
          .
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {!school.slug && (
          <Alert>
            <AlertDescription>
              Sekolah belum punya slug. Isi slug lewat “Ubah Identitas” terlebih dahulu.
            </AlertDescription>
          </Alert>
        )}

        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            if (!domain.trim()) return;
            saveMut.mutate(domain.trim());
          }}
        >
          <div className="flex flex-1 flex-col gap-1.5">
            <Label htmlFor="custom-domain">Domain</Label>
            <Input
              id="custom-domain"
              placeholder="www.namasekolahanda.sch.id"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              disabled={!school.slug}
            />
          </div>
          <Button type="submit" disabled={!school.slug || !domain.trim() || !dirty || busy}>
            {saveMut.isPending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            Simpan Domain
          </Button>
        </form>

        {current && (
          <>
            {!verified && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                {requestedAt && <>Diajukan sekolah {formatDateTimeWib(requestedAt)}. </>}
                Langkah berikutnya: pastikan DNS <strong>CNAME</strong> <code>{current}</code> →{' '}
                <code>{school.appDomain}</code>, pasang domain di server aplikasi, lalu klik “Cek
                DNS &amp; Aktifkan”. Rinciannya ada di Petunjuk Domain Kustom di bawah.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={verified ? 'outline' : 'default'}
                onClick={() => verifyMut.mutate()}
                disabled={busy}
              >
                {verifyMut.isPending ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RefreshCw className="size-4" aria-hidden="true" />
                )}
                {verified ? 'Cek DNS' : 'Cek DNS & Aktifkan'}
              </Button>
              {verified && (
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
                    title: `Lepas domain ${current}?`,
                    description: 'Website kembali ke alamat /site.',
                    confirmLabel: 'Lepas domain',
                    destructive: true,
                  });
                  if (ok) saveMut.mutate(null);
                }}
              >
                <Trash2 className="size-4" aria-hidden="true" />
                Lepas Domain
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              {verified
                ? `Terverifikasi ${formatDateTimeWib(school.customDomainVerifiedAt!)}. Alamat lama /site/${school.slug ?? ''} otomatis dialihkan ke domain ini.`
                : 'Domain belum dipakai sampai DNS terverifikasi; website tetap tersedia di alamat /site.'}
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
