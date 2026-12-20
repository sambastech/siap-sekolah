import { ArrowLeft, Lock, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/use-me';
import { useConfirm } from '@/hooks/use-confirm';
import { useUrlNumber } from '@/hooks/use-url-state';
import { formatRupiah } from '@/lib/format';

import { SavingsStatementPanel } from '../components/savings-statement-panel';
import { useTransactionColumns } from '../components/use-transaction-columns';
import { VoidSavingsDialog } from '../components/void-savings-dialog';
import { useCloseSavingsAccount, useSavingsAccount, useSavingsTransactions } from '../hooks';
import type { SavingsTransaction } from '../types';

export function Component() {
  const { studentId } = useParams();
  const confirm = useConfirm();
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canCreate = perms.has('savings.transaction.create');
  const canClose = perms.has('savings.transaction.void');

  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const account = useSavingsAccount(studentId);
  const txs = useSavingsTransactions({ studentId, page, pageSize }, !!studentId);
  const closeMut = useCloseSavingsAccount();
  const [voidTarget, setVoidTarget] = useState<SavingsTransaction | null>(null);
  const onVoid = useCallback((t: SavingsTransaction) => setVoidTarget(t), []);
  const columns = useTransactionColumns({ showStudent: false, onVoid });

  const s = account.data;
  const acc = s?.account;

  const doClose = async () => {
    if (!studentId) return;
    const ok = await confirm({
      title: `Tutup rekening tabungan ${s?.name ?? ''}?`,
      description: 'Rekening hanya bisa ditutup bila saldo 0. Setoran baru akan membukanya lagi.',
      confirmLabel: 'Tutup rekening',
      destructive: true,
    });
    if (!ok) return;
    closeMut.mutate(studentId, {
      onSuccess: () => toast.success('Rekening ditutup'),
      onError: (e) => toast.error(e.message),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={s ? s.name : 'Tabungan siswa'}
        description={
          s ? `${s.nis}${s.classroomName ? ` · ${s.classroomName}` : ''}` : 'Memuat data siswa...'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/savings/accounts">
                <ArrowLeft className="size-4" aria-hidden="true" />
                Kembali
              </Link>
            </Button>
            {canClose && acc?.status === 'ACTIVE' && (
              <Button
                variant="outline"
                onClick={() => void doClose()}
                disabled={closeMut.isPending}
              >
                <Lock className="size-4" aria-hidden="true" />
                Tutup rekening
              </Button>
            )}
            {canCreate && (
              <Button asChild>
                <Link to={`/savings/transact?student=${studentId}`}>
                  <Plus className="size-4" aria-hidden="true" />
                  Setor / tarik
                </Link>
              </Button>
            )}
          </div>
        }
      />

      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 pt-6">
          <div>
            <div className="text-sm text-muted-foreground">Saldo</div>
            <div className="text-3xl font-semibold tabular-nums">
              {formatRupiah(acc?.balance ?? '0')}
            </div>
          </div>
          {acc ? (
            <Badge variant={acc.status === 'ACTIVE' ? 'outline' : 'secondary'}>
              Rekening {acc.status === 'ACTIVE' ? 'aktif' : 'ditutup'} sejak{' '}
              {new Date(
                acc.status === 'ACTIVE' ? acc.openedAt : (acc.closedAt ?? acc.openedAt),
              ).toLocaleDateString('id-ID', { dateStyle: 'medium' })}
            </Badge>
          ) : (
            <Badge variant="secondary">Belum punya rekening</Badge>
          )}
        </CardContent>
      </Card>

      <Tabs defaultValue="history">
        <TabsList>
          <TabsTrigger value="history">Riwayat mutasi</TabsTrigger>
          <TabsTrigger value="statement">Rekening koran</TabsTrigger>
        </TabsList>
        <TabsContent value="history" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={txs.data?.data ?? []}
                columns={columns}
                getRowId={(t) => t.id}
                isLoading={txs.isLoading}
                error={txs.error}
                onRetry={() => void txs.refetch()}
                emptyMessage="Belum ada transaksi tabungan."
                pagination={{
                  page: txs.data?.meta.page ?? page,
                  pageSize: txs.data?.meta.pageSize ?? pageSize,
                  total: txs.data?.meta.total ?? 0,
                  onPageChange: setPage,
                  onPageSizeChange: setPageSize,
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="statement" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              {studentId && <SavingsStatementPanel studentId={studentId} />}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <VoidSavingsDialog target={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
}
