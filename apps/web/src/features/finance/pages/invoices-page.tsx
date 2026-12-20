import { AlertCircle, Ban, Download, Layers, Loader2, Plus } from 'lucide-react';

import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { useMemo, useState } from 'react';

import { Link } from 'react-router';

import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { SearchableSelect } from '@/components/searchable-select';

import { Alert, AlertDescription } from '@/components/ui/alert';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { Input } from '@/components/ui/input';

import { Label } from '@/components/ui/label';

import { useMe } from '@/features/auth/use-me';

import { useClassrooms } from '@/features/core/hooks';

import { formatDateId } from '@/features/core/types';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { apiDownload } from '@/lib/api';

import { formatRupiah } from '@/lib/format';

import { useBulkVoidInvoices, useInvoices } from '../hooks';

import {
  INVOICE_STATUS_LABELS,
  invoiceBadgeVariant,
  type InvoiceListItem,
  type InvoiceStatus,
} from '../types';
import { ALL } from '@/lib/select-values';
import { BulkInvoiceSheet } from '../components/bulk-invoice-sheet';
import { CreateInvoiceSheet } from '../components/create-invoice-sheet';

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canCreate = perms.has('finance.invoice.create');
  const canVoid = perms.has('finance.invoice.void');
  const canReadClassrooms = perms.has('core.classroom.read');

  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkVoidOpen, setBulkVoidOpen] = useState(false);
  const [bulkVoidReason, setBulkVoidReason] = useState('');
  const bulkVoidMut = useBulkVoidInvoices();

  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', ALL);
  const [classroomId, setClassroomId] = useUrlState('classroom', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [singleOpen, setSingleOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (status !== ALL) qs.set('status', status);
      if (classroomId !== ALL) qs.set('classroomId', classroomId);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      await apiDownload(`/finance/invoices/export${suffix}`, 'daftar-tagihan.xlsx');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor data tagihan');
    } finally {
      setExporting(false);
    }
  };

  const { data: classroomsRes } = useClassrooms({ page: 1, pageSize: 100 }, canReadClassrooms);
  const {
    data: invoicesRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useInvoices({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: status !== ALL ? (status as InvoiceStatus) : undefined,
    classroomId: classroomId !== ALL ? classroomId : undefined,
  });

  const invoices = invoicesRes?.data ?? [];
  const meta = invoicesRes?.meta ?? { page: 1, pageSize, total: 0 };
  const hasActiveFilters = !!debouncedSearch || status !== ALL || classroomId !== ALL;

  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    setClassroomId(ALL);
    setPage(1);
  };

  const columns = useMemo<DataTableColumn<InvoiceListItem>[]>(
    () => [
      {
        id: 'number',
        header: 'No. Tagihan',
        sortValue: (inv) => inv.number,
        className: 'font-mono text-xs',
        hideable: false,
        cell: (inv) => inv.number,
      },
      {
        id: 'student',
        header: 'Siswa',
        sortValue: (inv) => inv.student.name,
        hideable: false,
        cell: (inv) => (
          <div>
            <div className="font-medium">{inv.student.name}</div>
            <div className="text-xs text-muted-foreground">NIS {inv.student.nis}</div>
          </div>
        ),
      },
      {
        id: 'issueDate',
        header: 'Tanggal terbit',
        sortValue: (inv) => inv.issueDate,
        defaultHidden: true,
        cell: (inv) => formatDateId(inv.issueDate),
      },
      {
        id: 'dueDate',
        header: 'Jatuh tempo',
        sortValue: (inv) => inv.dueDate,
        cell: (inv) => formatDateId(inv.dueDate),
      },
      {
        id: 'total',
        header: 'Total',
        align: 'right',
        sortValue: (inv) => Number(inv.total),
        className: 'tabular-nums',
        cell: (inv) => formatRupiah(inv.total),
      },
      {
        id: 'paid',
        header: 'Terbayar',
        align: 'right',
        sortValue: (inv) => Number(inv.paidAmount),
        defaultHidden: true,
        className: 'tabular-nums text-emerald-700 dark:text-emerald-400',
        cell: (inv) => formatRupiah(inv.paidAmount),
      },
      {
        id: 'remaining',
        header: 'Sisa',
        align: 'right',
        sortValue: (inv) => Number(inv.remaining),
        className: 'font-medium tabular-nums',
        cell: (inv) => formatRupiah(inv.remaining),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (inv) => INVOICE_STATUS_LABELS[inv.status],
        cell: (inv) => (
          <Badge variant={invoiceBadgeVariant(inv.status)}>
            {INVOICE_STATUS_LABELS[inv.status]}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (inv) => (
          <RowActions label={inv.number}>
            <RowActionButton to={`/finance/invoices/${inv.id}`}>Detail</RowActionButton>
          </RowActions>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Tagihan"
        description="Daftar tagihan siswa, pembuatan satuan dan massal"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExportExcel()}
              disabled={exporting}
            >
              <Download className="size-4" aria-hidden="true" />
              {exporting ? 'Mengekspor...' : 'Export Excel'}
            </Button>
            {canCreate && (
              <>
                <Button type="button" variant="outline" onClick={() => setBulkOpen(true)}>
                  <Layers className="size-4" aria-hidden="true" />
                  Buat massal
                </Button>
                <Button type="button" onClick={() => setSingleOpen(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat tagihan
                </Button>
              </>
            )}
          </div>
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={invoices}
            columns={columns}
            getRowId={(inv) => inv.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={resetFilters}
            emptyAction={
              canCreate ? (
                <Button type="button" size="sm" onClick={() => setSingleOpen(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Buat tagihan
                </Button>
              ) : undefined
            }
            emptyMessage="Belum ada tagihan."
            emptyFilteredMessage="Belum ada tagihan yang sesuai filter."
            selectable={canVoid}
            selectedIds={selectedIds}
            onSelectionChange={setSelectedIds}
            bulkActions={(selectedRows) => (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => {
                  bulkVoidMut.reset();
                  setBulkVoidReason('');
                  setBulkVoidOpen(true);
                }}
              >
                <Ban className="size-3.5" aria-hidden="true" />
                Batalkan Terpilih ({selectedRows.length})
              </Button>
            )}
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="inv-search"
                  label="Cari tagihan"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="No. tagihan, nama, atau NIS"
                />
                <SelectFilter
                  id="inv-filter-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL, label: 'Semua status' },
                    ...(['UNPAID', 'PARTIAL', 'PAID', 'VOID'] as const).map((st) => ({
                      value: st,
                      label: INVOICE_STATUS_LABELS[st],
                    })),
                  ]}
                />
                {canReadClassrooms && (
                  <FilterField id="inv-filter-class" label="Kelas">
                    <SearchableSelect
                      id="inv-filter-class"
                      value={classroomId}
                      onValueChange={(v) => {
                        setClassroomId(v);
                        setPage(1);
                      }}
                      placeholder="Semua kelas"
                      searchPlaceholder="Cari kelas..."
                      options={[
                        { value: ALL, label: 'Semua kelas' },
                        ...(classroomsRes?.data ?? []).map((c) => ({ value: c.id, label: c.name })),
                      ]}
                    />
                  </FilterField>
                )}
              </FilterBar>
            }
            renderMobileCard={(inv) => (
              <Link
                to={`/finance/invoices/${inv.id}`}
                className="flex items-start justify-between gap-3 rounded-lg border p-3.5 transition-colors hover:bg-muted/40"
              >
                <div className="min-w-0">
                  <div className="font-semibold">{inv.student.name}</div>
                  <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                    {inv.number} · JT {formatDateId(inv.dueDate)}
                  </div>
                  <div className="mt-1.5 text-sm font-medium tabular-nums">
                    Sisa {formatRupiah(inv.remaining)} / {formatRupiah(inv.total)}
                  </div>
                </div>
                <Badge variant={invoiceBadgeVariant(inv.status)}>
                  {INVOICE_STATUS_LABELS[inv.status]}
                </Badge>
              </Link>
            )}
            pagination={{
              page: meta.page,
              pageSize: meta.pageSize,
              total: meta.total,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>

      <CreateInvoiceSheet open={singleOpen} onOpenChange={setSingleOpen} />
      <BulkInvoiceSheet
        open={bulkOpen}
        onOpenChange={setBulkOpen}
        canReadClassrooms={canReadClassrooms}
      />

      <Dialog open={bulkVoidOpen} onOpenChange={setBulkVoidOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Batalkan {selectedIds.size} tagihan terpilih</DialogTitle>
            <DialogDescription>
              Hanya tagihan yang belum memiliki pembayaran (Belum Bayar) yang akan dibatalkan.
              Tagihan yang sudah memiliki pembayaran otomatis dilewati.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-3 py-2">
            {bulkVoidMut.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{bulkVoidMut.error.message}</AlertDescription>
              </Alert>
            )}
            <div className="flex flex-col gap-2">
              <Label htmlFor="bulk-void-reason">Alasan pembatalan</Label>
              <Input
                id="bulk-void-reason"
                placeholder="Contoh: Salah tarif saat buat tagihan massal"
                value={bulkVoidReason}
                onChange={(e) => setBulkVoidReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBulkVoidOpen(false)}>
              Tutup
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={!bulkVoidReason.trim() || selectedIds.size === 0 || bulkVoidMut.isPending}
              onClick={() => {
                bulkVoidMut.mutate(
                  { invoiceIds: [...selectedIds], reason: bulkVoidReason.trim() },
                  {
                    onSuccess: (res) => {
                      toast.success(
                        res.skipped.length > 0
                          ? `${res.voided} tagihan dibatalkan, ${res.skipped.length} dilewati`
                          : `${res.voided} tagihan berhasil dibatalkan`,
                      );
                      setSelectedIds(new Set());
                      setBulkVoidOpen(false);
                    },
                  },
                );
              }}
            >
              {bulkVoidMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Konfirmasi batalkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
