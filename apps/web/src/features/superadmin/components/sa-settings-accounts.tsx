import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, QrCode, ShieldCheck, Trash2, UserCheck, UserX } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import {
  formatSaDateTime,
  type SaAccountStatus,
  type SaAccountView,
  type SaCreatedAccountResult,
  type SaProfile,
} from '../sa-types';
import { SaAccountCreateDialog } from './sa-settings-account-dialog';
import {
  SaCredentialDialog,
  SaEmptyState,
  SaErrorAlert,
  SaStatusBadge,
  type SaCredentialItem,
} from './sa-ui';

export function SaSettingsAccountsSection({ saPath, me }: { saPath: string; me: SaProfile }) {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [credModal, setCredModal] = useState<{
    title: string;
    description: string;
    items: SaCredentialItem[];
  } | null>(null);

  const accountsQuery = useQuery({
    queryKey: ['sa', saPath, 'accounts'],
    queryFn: ({ signal }) => saApi.get<SaAccountView[]>(saPath, '/accounts', signal),
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'accounts'] });
  };

  const handleCreated = (res: SaCreatedAccountResult) => {
    invalidate();
    setCredModal({
      title: 'Akun Super Admin Baru Dibuat',
      description:
        'Berikan kata sandi dan kode 2FA TOTP ini kepada personel internal untuk didaftarkan ke aplikasi Authenticator.',
      items: [
        { label: 'Email Login', value: res.account.email },
        { label: 'Kata Sandi Sementara', value: res.temporaryPassword },
        { label: 'TOTP Secret Key (Manual Entry)', value: res.totpSecret },
        { label: 'URI otpauth:// (Authenticator)', value: res.otpAuthUri },
      ],
    });
  };

  const toggleStatusMutation = useMutation({
    mutationFn: (payload: { id: string; status: SaAccountStatus }) =>
      saApi.patch<SaAccountView>(saPath, `/accounts/${payload.id}`, { status: payload.status }),
    onSuccess: (res) => {
      invalidate();
      toast.success(
        `Akun ${res.name} diubah ke status ${res.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}`,
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengubah status akun')),
  });

  const resetPwdMutation = useMutation({
    mutationFn: (acc: SaAccountView) =>
      saApi
        .post<{ temporaryPassword: string }>(saPath, `/accounts/${acc.id}/reset-password`)
        .then((res) => ({ acc, res })),
    onSuccess: ({ acc, res }) => {
      setCredModal({
        title: `Reset Kata Sandi (${acc.name})`,
        description: 'Seluruh sesi login lama akun ini telah dicabut.',
        items: [
          { label: 'Email Login', value: acc.email },
          { label: 'Kata Sandi Sementara Baru', value: res.temporaryPassword },
        ],
      });
      toast.success('Kata sandi akun berhasil direset');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mereset kata sandi')),
  });

  const resetTotpMutation = useMutation({
    mutationFn: (acc: SaAccountView) =>
      saApi
        .post<{ totpSecret: string; otpAuthUri: string }>(saPath, `/accounts/${acc.id}/reset-totp`)
        .then((res) => ({ acc, res })),
    onSuccess: ({ acc, res }) => {
      setCredModal({
        title: `Reset 2FA TOTP (${acc.name})`,
        description:
          'Daftarkan secret baru ini ke aplikasi Authenticator. Semua sesi login sebelumnya telah dicabut.',
        items: [
          { label: 'Email Login', value: acc.email },
          { label: 'TOTP Secret Baru', value: res.totpSecret },
          { label: 'URI otpauth:// (Authenticator)', value: res.otpAuthUri },
        ],
      });
      toast.success('Kunci 2FA TOTP berhasil direset');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mereset 2FA TOTP')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => saApi.delete<void>(saPath, `/accounts/${id}`),
    onSuccess: () => {
      invalidate();
      toast.success('Akun Super Admin berhasil dihapus');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menghapus akun Super Admin')),
  });

  const rows = accountsQuery.data ?? [];

  return (
    <>
      <Card className="border-slate-200 bg-white">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-indigo-600" />
              Akun Super Admin Internal
            </CardTitle>
            <CardDescription>
              Kelola operator internal yang memiliki akses penuh ke panel SaaS (wajib 2FA TOTP).
            </CardDescription>
          </div>
          <Button
            size="sm"
            className="bg-indigo-600 text-white hover:bg-indigo-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            Tambah Akun SA
          </Button>
        </CardHeader>
        <CardContent>
          {accountsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : accountsQuery.isError ? (
            <SaErrorAlert
              message={errorText(accountsQuery.error, 'Gagal memuat akun Super Admin')}
              onRetry={() => void accountsQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState title="Belum ada akun Super Admin" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama & Email</TableHead>
                  <TableHead>Status & 2FA</TableHead>
                  <TableHead>Login Terakhir</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((acc) => {
                  const isSelf = acc.id === me.id;
                  return (
                    <TableRow key={acc.id}>
                      <TableCell className="whitespace-normal">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{acc.name}</span>
                          {isSelf && (
                            <Badge
                              variant="outline"
                              className="border-indigo-200 bg-indigo-50 text-[10px] text-indigo-700"
                            >
                              Anda
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{acc.email}</div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <SaStatusBadge status={acc.status} />
                          <Badge
                            variant="outline"
                            className="border-slate-200 bg-slate-50 text-[11px] text-slate-600"
                          >
                            {acc.totpEnabled ? '2FA TOTP Aktif' : '2FA Off'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 tabular-nums">
                        {formatSaDateTime(acc.lastLoginAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {!isSelf && (
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={toggleStatusMutation.isPending}
                              onClick={() =>
                                toggleStatusMutation.mutate({
                                  id: acc.id,
                                  status: acc.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                })
                              }
                            >
                              {acc.status === 'ACTIVE' ? (
                                <>
                                  <UserX className="size-3.5 text-amber-600" />
                                  Nonaktifkan
                                </>
                              ) : (
                                <>
                                  <UserCheck className="size-3.5 text-emerald-600" />
                                  Aktifkan
                                </>
                              )}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={resetPwdMutation.isPending}
                            onClick={() => {
                              if (window.confirm(`Reset kata sandi akun "${acc.name}"?`)) {
                                resetPwdMutation.mutate(acc);
                              }
                            }}
                          >
                            <KeyRound className="size-3.5" />
                            Sandi
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={resetTotpMutation.isPending}
                            onClick={() => {
                              if (window.confirm(`Reset 2FA TOTP akun "${acc.name}"?`)) {
                                resetTotpMutation.mutate(acc);
                              }
                            }}
                          >
                            <QrCode className="size-3.5" />
                            2FA
                          </Button>
                          {!isSelf && (
                            <Button
                              size="icon-sm"
                              variant="ghost"
                              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                              disabled={deleteMutation.isPending}
                              onClick={() => {
                                if (
                                  window.confirm(`Hapus permanen akun Super Admin "${acc.name}"?`)
                                ) {
                                  deleteMutation.mutate(acc.id);
                                }
                              }}
                              title="Hapus Akun"
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <SaAccountCreateDialog
        saPath={saPath}
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={handleCreated}
      />

      <SaCredentialDialog
        open={Boolean(credModal)}
        onOpenChange={(o) => !o && setCredModal(null)}
        title={credModal?.title ?? ''}
        description={credModal?.description}
        items={credModal?.items ?? []}
      />
    </>
  );
}
