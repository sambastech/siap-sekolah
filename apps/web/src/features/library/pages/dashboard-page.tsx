import { AlarmClock, ArrowLeftRight, BookCopy, BookOpen, Coins } from 'lucide-react';
import { Link } from 'react-router';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { StatCard } from '@/components/stat-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { formatRupiah } from '@/lib/format';

import { useLoanColumns } from '../components/use-loan-columns';
import { useLibraryDashboard } from '../hooks';

export function Component() {
  const { data: me } = useMe();
  const canManage = !!me?.permissions.includes('library.loan.manage');
  const { data, isLoading, error, refetch } = useLibraryDashboard();
  const columns = useLoanColumns(canManage);

  if (error) return <QueryError error={error} onRetry={() => void refetch()} />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Perpustakaan"
        description="Ringkasan koleksi, peminjaman, dan keterlambatan"
        actions={
          canManage ? (
            <Button asChild>
              <Link to="/library/circulation">
                <ArrowLeftRight className="size-4" aria-hidden="true" />
                Sirkulasi
              </Link>
            </Button>
          ) : undefined
        }
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          title="Judul buku"
          value={data?.books ?? '—'}
          subtitle={data ? `${data.copies} eksemplar` : undefined}
          icon={BookOpen}
          color="blue"
          to="/library/books"
        />
        <StatCard
          title="Sedang dipinjam"
          value={data?.borrowed ?? '—'}
          subtitle={
            data
              ? `Hari ini: ${data.borrowedToday} pinjam · ${data.returnedToday} kembali`
              : undefined
          }
          icon={BookCopy}
          color="violet"
          to="/library/loans"
        />
        <StatCard
          title="Terlambat"
          value={data?.overdue ?? '—'}
          icon={AlarmClock}
          color="rose"
          to="/library/loans?status=OVERDUE"
        />
        <StatCard
          title="Denda bulan ini"
          value={data ? formatRupiah(data.finesThisMonth) : '—'}
          icon={Coins}
          color="amber"
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pinjaman terlambat</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable
            data={data?.overdueLoans ?? []}
            columns={columns}
            getRowId={(l) => l.id}
            isLoading={isLoading}
            emptyMessage="Tidak ada pinjaman terlambat."
          />
        </CardContent>
      </Card>
    </div>
  );
}
