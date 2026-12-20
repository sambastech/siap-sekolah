import { ArrowDownCircle, ArrowUpCircle, PiggyBank, Plus, Users } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { formatRupiah } from '@/lib/format';

import { useTransactionColumns } from '../components/use-transaction-columns';
import { VoidSavingsDialog } from '../components/void-savings-dialog';
import { useSavingsDashboard } from '../hooks';
import type { SavingsTransaction } from '../types';

export function Component() {
  const { data: me } = useMe();
  const canCreate = !!me?.permissions.includes('savings.transaction.create');
  const { data, isLoading, error, refetch } = useSavingsDashboard();
  const [voidTarget, setVoidTarget] = useState<SavingsTransaction | null>(null);
  const onVoid = useCallback((t: SavingsTransaction) => setVoidTarget(t), []);
  const columns = useTransactionColumns({ showStudent: true, onVoid });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tabungan Siswa"
        description="Ringkasan saldo, setoran, dan penarikan tabungan siswa"
        actions={
          canCreate ? (
            <Button asChild>
              <Link to="/savings/transact">
                <Plus className="size-4" aria-hidden="true" />
                Setor / tarik
              </Link>
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Total saldo"
          value={data ? formatRupiah(data.totalBalance) : '—'}
          subtitle={data ? `${data.activeSavers} penabung aktif` : undefined}
          icon={PiggyBank}
          color="emerald"
          to="/savings/accounts"
        />
        <StatCard
          title="Setoran hari ini"
          value={data ? formatRupiah(data.todayFlow.deposit) : '—'}
          subtitle={data ? `${data.todayFlow.depositCount} transaksi` : undefined}
          icon={ArrowDownCircle}
          color="blue"
        />
        <StatCard
          title="Penarikan hari ini"
          value={data ? formatRupiah(data.todayFlow.withdrawal) : '—'}
          subtitle={data ? `${data.todayFlow.withdrawalCount} transaksi` : undefined}
          icon={ArrowUpCircle}
          color="rose"
        />
        <StatCard
          title="Bersih bulan ini"
          value={data ? formatRupiah(data.monthFlow.net) : '—'}
          subtitle={
            data
              ? `Setor ${formatRupiah(data.monthFlow.deposit)} · Tarik ${formatRupiah(data.monthFlow.withdrawal)}`
              : undefined
          }
          icon={Users}
          color="violet"
          to="/savings/reports"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">Transaksi terakhir</CardTitle>
          <Button asChild variant="outline" size="sm">
            <Link to="/savings/reports">Lihat semua</Link>
          </Button>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.recent ?? []}
            columns={columns}
            getRowId={(t) => t.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            emptyMessage="Belum ada transaksi tabungan."
          />
        </CardContent>
      </Card>

      <VoidSavingsDialog target={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
}
