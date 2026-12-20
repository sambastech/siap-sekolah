import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { Copy, KeyRound, Loader2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { DataTable, type DataTableColumn } from '@/components/data-table';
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
import { Input } from '@/components/ui/input';
import { api } from '@/lib/api';
import { formatLastActive, type PlatformSchoolUser } from '../types';
import { errorText } from '@/lib/error-text';

export function SchoolUsersTable({ schoolId }: { schoolId: string }) {
  const [target, setTarget] = useState<PlatformSchoolUser | null>(null);
  const [result, setResult] = useState<{ email: string; temporaryPassword: string } | null>(null);
  const qc = useQueryClient();

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['platform', 'school', schoolId, 'users'],
    queryFn: () => api.get<PlatformSchoolUser[]>(`/platform/schools/${schoolId}/users`),
  });

  const mut = useMutation({
    mutationFn: (u: PlatformSchoolUser) =>
      api.post<{ email: string; temporaryPassword: string }>(
        `/platform/schools/${schoolId}/users/${u.schoolUserId}/reset-password`,
      ),
    onSuccess: (res) => {
      setTarget(null);
      setResult(res);
      void qc.invalidateQueries({ queryKey: ['platform', 'school', schoolId, 'users'] });
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mereset kata sandi')),
  });

  const columns = useMemo<DataTableColumn<PlatformSchoolUser>[]>(
    () => [
      {
        id: 'name',
        header: 'Pengguna',
        hideable: false,
        sortValue: (u) => u.name,
        cell: (u) => (
          <div>
            <div className="flex items-center gap-1.5 font-medium">
              {u.name}
              {u.isPlatformAdmin && <Badge variant="secondary">Pemilik Platform</Badge>}
            </div>
            <div className="text-xs text-muted-foreground">{u.email}</div>
          </div>
        ),
      },
      {
        id: 'roles',
        mobile: 'full',
        header: 'Peran',
        cell: (u) =>
          u.roles.length ? (
            <div className="flex flex-wrap gap-1">
              {u.roles.map((r) => (
                <Badge key={r} variant="outline">
                  {r}
                </Badge>
              ))}
            </div>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (u) => u.status,
        cell: (u) => (
          <div className="flex flex-col items-start gap-1">
            <Badge
              variant={u.status === 'ACTIVE' && u.userStatus === 'ACTIVE' ? 'default' : 'secondary'}
            >
              {u.status === 'ACTIVE' && u.userStatus === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
            </Badge>
            {u.mustChangePassword && (
              <span className="text-xs text-amber-700">Wajib ganti sandi</span>
            )}
          </div>
        ),
      },
      {
        id: 'lastSeen',
        header: 'Terakhir Masuk',
        sortValue: (u) => u.lastSeenAt ?? '',
        cell: (u) => (
          <span className="text-sm text-muted-foreground">{formatLastActive(u.lastSeenAt)}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (u) =>
          u.isPlatformAdmin ? null : (
            <RowActions label={u.name}>
              <RowActionButton icon={KeyRound} onClick={() => setTarget(u)}>
                Reset sandi
              </RowActionButton>
            </RowActions>
          ),
      },
    ],
    [],
  );

  return (
    <>
      <DataTable
        data={data ?? []}
        columns={columns}
        getRowId={(u) => u.schoolUserId}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching && !isLoading}
        emptyMessage="Sekolah ini belum punya akun pengguna."
      />

      <Dialog open={!!target} onOpenChange={(o) => !o && setTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Kata Sandi — {target?.name}</DialogTitle>
            <DialogDescription>
              Kata sandi sementara akan dibuat dan pengguna wajib menggantinya saat masuk. Semua
              sesi aktif akun ini diakhiri.
              {target && target.otherSchools > 0
                ? ` Akun ini juga terdaftar di ${target.otherSchools} sekolah lain; kata sandinya ikut berubah di sana.`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTarget(null)}>
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={mut.isPending}
              onClick={() => target && mut.mutate(target)}
            >
              {mut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Reset Kata Sandi
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!result} onOpenChange={(o) => !o && setResult(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Kata Sandi Sementara</DialogTitle>
            <DialogDescription>
              Berikan ke {result?.email}. Kata sandi ini hanya ditampilkan sekali.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <Input readOnly className="font-mono" value={result?.temporaryPassword ?? ''} />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Salin kata sandi"
              onClick={() => {
                if (!result) return;
                void navigator.clipboard
                  .writeText(result.temporaryPassword)
                  .then(() => toast.success('Kata sandi disalin'));
              }}
            >
              <Copy className="size-4" />
            </Button>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setResult(null)}>
              Selesai
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
