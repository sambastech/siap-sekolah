import { Copy, ExternalLink } from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import type { FormField } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { SettingsForm } from '@/components/settings-form';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useGuestbookSettings, useSaveGuestbookSettings } from '../hooks';
import type { GuestbookConfig } from '../types';

const FIELDS: FormField[] = [
  {
    name: 'publicFormEnabled',
    label: 'Aktifkan form buku tamu online (tamu mengisi sendiri lewat HP)',
    type: 'checkbox',
  },
  {
    name: 'welcomeMessage',
    label: 'Pesan sambutan di form online',
    wide: true,
    maxLength: 300,
  },
];

const toValues = (c: GuestbookConfig) => ({
  publicFormEnabled: c.publicFormEnabled,
  welcomeMessage: c.welcomeMessage,
});

export function Component() {
  const { data, error, refetch } = useGuestbookSettings();
  const save = useSaveGuestbookSettings();
  const path = data?.schoolSlug ? `/site/${data.schoolSlug}/guestbook` : null;
  const url = path ? `${window.location.origin}${path}` : null;

  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader title="Pengaturan buku tamu" description="Form online untuk tamu" />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      <Card>
        <CardContent className="pt-6">
          {data ? (
            <SettingsForm
              fields={FIELDS}
              initial={toValues(data)}
              onSave={async (v) => {
                const res = await save.mutateAsync({
                  publicFormEnabled: v.publicFormEnabled === true,
                  welcomeMessage: String(v.welcomeMessage),
                });
                toast.success('Pengaturan buku tamu disimpan');
                return toValues(res);
              }}
            />
          ) : (
            <Skeleton className="h-32 w-full" />
          )}
        </CardContent>
      </Card>
      {data?.publicFormEnabled && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alamat form online</CardTitle>
            <CardDescription>
              Cetak alamat ini sebagai QR code dan tempel di meja piket atau pos satpam.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {url && path ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <code className="min-w-0 flex-1 truncate rounded-md bg-muted px-3 py-2 text-sm">
                  {url}
                </code>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() =>
                      void navigator.clipboard
                        .writeText(url)
                        .then(() => toast.success('Alamat disalin'))
                    }
                  >
                    <Copy className="size-4" aria-hidden="true" />
                    Salin
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to={path} target="_blank" rel="noreferrer">
                      <ExternalLink className="size-4" aria-hidden="true" />
                      Buka
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Sekolah belum punya alamat website (slug). Hubungi pengelola platform.
              </p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
