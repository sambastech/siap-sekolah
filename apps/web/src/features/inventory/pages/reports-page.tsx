import { useQuery } from '@tanstack/react-query';
import { Download, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { ExcelExportButton } from '@/components/excel-export-button';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { RowActions, type RowMenuAction } from '@/components/row-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useMe } from '@/features/auth/use-me';
import { api, apiDownload } from '@/lib/api';
import { formatRupiah } from '@/lib/format';

import {
  printConditionRecap,
  printRoomCard,
  type ConditionRecap,
  type ConditionRecapRow,
  type RoomCard,
} from '../print-inventory';

export function Component() {
  const { data: me } = useMe();
  const canExport = !!me?.permissions.includes('inventory.report.export');
  const logoUrl = me?.school.logoUrl;
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['inventory', 'conditions'],
    queryFn: () => api.get<ConditionRecap>('/inventory/reports/conditions'),
  });

  const columns = useMemo<DataTableColumn<ConditionRecapRow>[]>(() => {
    const printKir = async (locationId: string) => {
      try {
        const kir = await api.get<RoomCard>(`/inventory/reports/kir?locationId=${locationId}`);
        printRoomCard(kir, logoUrl);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Gagal memuat KIR');
      }
    };
    const count = (id: keyof ConditionRecapRow, header: string, tone?: string) => ({
      id,
      header,
      align: 'right' as const,
      className: `tabular-nums ${tone ?? ''}`,
      sortValue: (r: ConditionRecapRow) => Number(r[id]),
      cell: (r: ConditionRecapRow) => r[id],
    });
    return [
      {
        id: 'name',
        header: 'Lokasi',
        mobile: 'title',
        hideable: false,
        sortValue: (r) => r.name,
        cell: (r) => <span className="font-medium">{r.name}</span>,
      },
      count('items', 'Jenis'),
      count('quantity', 'Unit'),
      count('good', 'Baik'),
      count('minorDamage', 'Rusak ringan', 'text-amber-600'),
      count('majorDamage', 'Rusak berat', 'text-destructive'),
      {
        id: 'value',
        header: 'Nilai',
        align: 'right',
        className: 'tabular-nums whitespace-nowrap',
        sortValue: (r) => Number(r.totalValue),
        cell: (r) => formatRupiah(r.totalValue),
      },
      {
        id: 'actions',
        header: '',
        hideable: false,
        cell: (r) => {
          const locationId = r.locationId;
          if (!locationId) return null;
          const items: RowMenuAction[] = [
            { label: 'Cetak KIR', icon: Printer, onSelect: () => void printKir(locationId) },
          ];
          if (canExport)
            items.push({
              label: 'Excel KIR',
              icon: Download,
              onSelect: () =>
                void apiDownload(
                  `/inventory/reports/kir/export?locationId=${locationId}`,
                  'kir.xlsx',
                ).catch((err: unknown) =>
                  toast.error(err instanceof Error ? err.message : 'Gagal mengunduh file'),
                ),
            });
          return <RowActions label={r.name} items={items} />;
        },
      },
    ];
  }, [canExport, logoUrl]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Laporan inventaris"
        description="Rekap kondisi barang per lokasi dan Kartu Inventaris Ruangan (KIR)"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!data}
              onClick={() => data && printConditionRecap(data, logoUrl)}
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak rekap
            </Button>
            {canExport && (
              <ExcelExportButton
                path="/inventory/reports/conditions/export"
                filename="rekap-kondisi-inventaris.xlsx"
              />
            )}
          </div>
        }
      />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      <Card>
        <CardContent>
          <DataTable
            data={data?.rows ?? []}
            columns={columns}
            getRowId={(r) => r.locationId ?? 'none'}
            isLoading={isLoading}
            emptyMessage="Belum ada lokasi. Tambahkan lokasi/ruangan terlebih dulu."
          />
          {data && (
            <p className="mt-3 text-sm text-muted-foreground">
              Total {data.totals.items} jenis · {data.totals.quantity} unit · nilai{' '}
              {formatRupiah(data.totals.totalValue)}. Pilih menu di tiap baris untuk mencetak KIR
              ruangan.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
