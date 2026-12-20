import { useMutation, useQuery } from '@tanstack/react-query';
import { KeyRound } from 'lucide-react';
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
import { formatSaDate, type SaSchoolStaffUser } from '../sa-types';
import {
  SaCredentialDialog,
  SaEmptyState,
  SaErrorAlert,
  SaStatusBadge,
  type SaCredentialItem,
} from './sa-ui';

export function SaSchoolUsersTab({ saPath, schoolId }: { saPath: string; schoolId: string }) {
  const [credItems, setCredItems] = useState<SaCredentialItem[] | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);

  const usersQuery = useQuery({
    queryKey: ['sa', saPath, 'school', schoolId, 'users'],
    queryFn: ({ signal }) =>
      saApi.get<SaSchoolStaffUser[]>(saPath, `/schools/${schoolId}/users`, signal),
  });

  const resetMutation = useMutation({
    mutationFn: (schoolUserId: string) => {
      setResettingId(schoolUserId);
      return saApi.post<{ email: string; temporaryPassword: string }>(
        saPath,
        `/schools/${schoolId}/users/${schoolUserId}/reset-password`,
      );
    },
    onSuccess: (res) => {
      setCredItems([
        { label: 'Email Akun', value: res.email },
        { label: 'Kata Sandi Sementara Baru', value: res.temporaryPassword },
      ]);
      toast.success('Kata sandi akun berhasil direset dan seluruh sesi lamanya dicabut');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mereset kata sandi pengguna')),
    onSettled: () => setResettingId(null),
  });

  const rows = usersQuery.data ?? [];

  return (
    <>
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Akun Staf & Administrator Sekolah</CardTitle>
          <CardDescription>
            Reset kata sandi darurat akan mencabut sesi aktif pengguna dan mewajibkan ganti sandi
            saat login berikutnya.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {usersQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : usersQuery.isError ? (
            <SaErrorAlert
              message={errorText(usersQuery.error, 'Gagal memuat daftar akun staf')}
              onRetry={() => void usersQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState title="Belum ada akun staf terdaftar" />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama & Email</TableHead>
                  <TableHead>Peran (Role)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Dibuat</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((u) => (
                  <TableRow key={u.schoolUserId}>
                    <TableCell className="whitespace-normal">
                      <div className="font-medium text-slate-900">{u.name}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="flex flex-wrap gap-1">
                        {u.roles.length > 0 ? (
                          u.roles.map((r) => (
                            <Badge
                              key={r.id}
                              variant="outline"
                              className="border-indigo-200 bg-indigo-50 text-[11px] text-indigo-700"
                            >
                              {r.name}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">Tanpa role</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <SaStatusBadge status={u.membershipStatus} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-500 tabular-nums">
                      {formatSaDate(u.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={resetMutation.isPending && resettingId === u.schoolUserId}
                        onClick={() => resetMutation.mutate(u.schoolUserId)}
                      >
                        <KeyRound className="size-3.5" />
                        {resetMutation.isPending && resettingId === u.schoolUserId
                          ? 'Mereset...'
                          : 'Reset Kata Sandi'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <SaCredentialDialog
        open={Boolean(credItems)}
        onOpenChange={(o) => !o && setCredItems(null)}
        title="Kata Sandi Sementara Baru"
        description="Sampaikan sandi sementara ini kepada staf terkait. Pengguna akan diminta mengganti sandi saat login."
        items={credItems ?? []}
      />
    </>
  );
}
