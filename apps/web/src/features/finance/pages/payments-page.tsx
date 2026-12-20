import { useQuery } from '@tanstack/react-query';

import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { Ban, Check, Download, Plus, Printer, X } from 'lucide-react';

import { useCallback, useMemo, useState } from 'react';

import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { useMe } from '@/features/auth/use-me';

import { formatDateTimeWib } from '@/features/core/types';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { api, apiDownload } from '@/lib/api';

import { formatRupiah } from '@/lib/format';

import {
  useApprovals,
  useApproveRequest,
  usePayments,
  useRejectRequest,
  useVoidPayment,
} from '../hooks';

import {
  APPROVAL_STATUS_LABELS,
  type ApprovalRequest,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  type Payment,
  type PaymentMethod,
  type PaymentStatus,
} from '../types';
import { ALL } from '@/lib/select-values';
import { CreatePaymentSheet } from '../components/create-payment-sheet';
import { ReceiptDialog } from '../components/receipt-dialog';
import { VoidPaymentDialog } from '../components/void-payment-dialog';
import { PaymentFilters } from '../components/payment-filters';

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const canCreate = perms.has('finance.payment.create');
  const canVoid = perms.has('finance.payment.void');
  const canApprove = perms.has('finance.payment.approve_void');
  const canManageSettings = perms.has('finance.settings.manage');

  const { data: financeSettings } = useQuery({
    queryKey: ['finance', 'settings'],
    queryFn: () => api.get<{ allowSelfVoidApproval?: boolean }>('/finance/settings'),
    enabled: canApprove && canManageSettings,
  });
  const allowSelfVoidApproval = financeSettings?.allowSelfVoidApproval ?? false;

  const [tab, setTab] = useState('payments');
  const [search, setSearch] = useUrlSearch();
  const [status, setStatus] = useUrlState('status', ALL);
  const [method, setMethod] = useUrlState('method', ALL);
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);

  const [createOpen, setCreateOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<Payment | null>(null);
  const [voidTarget, setVoidTarget] = useState<Payment | null>(null);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const qs = new URLSearchParams();
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (status !== ALL) qs.set('status', status);
      if (method !== ALL) qs.set('method', method);
      const suffix = qs.toString() ? `?${qs.toString()}` : '';
      await apiDownload(`/finance/payments/export${suffix}`, 'daftar-pembayaran.xlsx');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengekspor data pembayaran');
    } finally {
      setExporting(false);
    }
  };

  const {
    data: paymentsRes,
    isLoading,
    isFetching,
    error,
    refetch,
  } = usePayments({
    page,
    pageSize,
    search: debouncedSearch || undefined,
    status: status !== ALL ? (status as PaymentStatus) : undefined,
    method: method !== ALL ? (method as PaymentMethod) : undefined,
  });

  const {
    data: approvalsRes,
    isLoading: loadingApprovals,
    isFetching: fetchingApprovals,
    error: approvalsError,
    refetch: refetchApprovals,
  } = useApprovals({
    page: 1,
    pageSize: 50,
  });
  const voidMut = useVoidPayment();
  const approveMut = useApproveRequest();
  const rejectMut = useRejectRequest();

  const payments = paymentsRes?.data ?? [];
  const meta = paymentsRes?.meta ?? { page: 1, pageSize, total: 0 };
  const approvals = approvalsRes?.data ?? [];
  const pendingCount = approvals.filter((a) => a.status === 'PENDING').length;

  const hasActiveFilters = !!debouncedSearch || status !== ALL || method !== ALL;
  const resetFilters = () => {
    setSearch('');
    setStatus(ALL);
    setMethod(ALL);
    setPage(1);
  };

  const schoolTimezone = me?.school.timezone;
  const { reset: resetVoid } = voidMut;
  const openVoidDialog = useCallback(
    (p: Payment) => {
      resetVoid();
      setVoidTarget(p);
    },
    [resetVoid],
  );

  const paymentColumns = useMemo<DataTableColumn<Payment>[]>(
    () => [
      {
        id: 'receiptNumber',
        header: 'No. Kwitansi',
        sortValue: (p) => p.receiptNumber,
        className: 'font-mono text-xs',
        hideable: false,
        cell: (p) => p.receiptNumber,
      },
      {
        id: 'student',
        header: 'Siswa',
        sortValue: (p) => p.student.name,
        hideable: false,
        cell: (p) => (
          <div>
            <div className="font-medium">{p.student.name}</div>
            <div className="text-xs text-muted-foreground">NIS {p.student.nis}</div>
          </div>
        ),
      },
      {
        id: 'paidAt',
        header: 'Waktu',
        sortValue: (p) => p.paidAt,
        className: 'min-w-32 text-xs text-muted-foreground tabular-nums',
        cell: (p) => formatDateTimeWib(p.paidAt, schoolTimezone),
      },
      {
        id: 'receivedBy',
        header: 'Petugas',
        sortValue: (p) => p.receivedBy.name,
        className: 'text-sm',
        cell: (p) => p.receivedBy.name,
      },
      {
        id: 'method',
        header: 'Metode',
        sortValue: (p) => PAYMENT_METHOD_LABELS[p.method],
        cell: (p) => PAYMENT_METHOD_LABELS[p.method],
      },
      {
        id: 'amount',
        header: 'Nominal',
        align: 'right',
        sortValue: (p) => Number(p.amount),
        className: 'font-medium tabular-nums',
        cell: (p) => formatRupiah(p.amount),
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (p) => PAYMENT_STATUS_LABELS[p.status],
        cell: (p) => (
          <Badge variant={p.status === 'VALID' ? 'secondary' : 'outline'}>
            {PAYMENT_STATUS_LABELS[p.status]}
          </Badge>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (p) => (
          <RowActions
            label={p.receiptNumber}
            items={[
              {
                label: 'Void',
                icon: Ban,
                destructive: true,
                hidden: !canVoid || p.status !== 'VALID',
                onSelect: () => openVoidDialog(p),
              },
            ]}
          >
            <RowActionButton icon={Printer} onClick={() => setReceiptPayment(p)}>
              Kwitansi
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [canVoid, openVoidDialog, schoolTimezone],
  );

  const currentUserId = me?.user.id;
  const { mutate: approveMutate, isPending: isApproving } = approveMut;
  const { mutate: rejectMutate, isPending: isRejecting } = rejectMut;

  const approvalColumns = useMemo<DataTableColumn<ApprovalRequest>[]>(
    () => [
      {
        id: 'requestedBy',
        header: 'Pengaju',
        sortValue: (a) => a.requestedBy.name,
        className: 'font-medium',
        hideable: false,
        cell: (a) => a.requestedBy.name,
      },
      {
        id: 'reason',
        mobile: 'full',
        header: 'Alasan',
        sortValue: (a) => a.reason,
        cell: (a) => a.reason,
      },
      {
        id: 'status',
        header: 'Status',
        sortValue: (a) => APPROVAL_STATUS_LABELS[a.status],
        cell: (a) => (
          <Badge
            variant={
              a.status === 'APPROVED'
                ? 'default'
                : a.status === 'REJECTED'
                  ? 'destructive'
                  : 'secondary'
            }
          >
            {APPROVAL_STATUS_LABELS[a.status]}
          </Badge>
        ),
      },
      {
        id: 'approvedBy',
        header: 'Keputusan',
        sortValue: (a) => a.approvedBy?.name ?? '',
        className: 'text-xs text-muted-foreground',
        cell: (a) => (a.approvedBy ? `${a.approvedBy.name}` : '—'),
      },
      ...(canApprove
        ? [
            {
              id: 'actions',
              header: 'Aksi',
              align: 'right' as const,
              hideable: false,
              cell: (a: ApprovalRequest) => {
                const isSelf = a.requestedBy.id === currentUserId;
                if (a.status !== 'PENDING') return '—';
                if (isSelf && !allowSelfVoidApproval) {
                  return (
                    <span className="text-xs text-muted-foreground">Menunggu petugas lain</span>
                  );
                }
                return (
                  <RowActions label={a.id}>
                    <RowActionButton
                      icon={Check}
                      disabled={isApproving}
                      onClick={() =>
                        approveMutate(
                          { id: a.id },
                          {
                            onSuccess: () => toast.success('Pembatalan disetujui dan dieksekusi'),
                            onError: (err) => toast.error(err.message),
                          },
                        )
                      }
                    >
                      Setujui
                    </RowActionButton>
                    <RowActionButton
                      icon={X}
                      disabled={isRejecting}
                      onClick={() =>
                        rejectMutate(
                          { id: a.id },
                          {
                            onSuccess: () => toast.success('Permintaan ditolak'),
                            onError: (err) => toast.error(err.message),
                          },
                        )
                      }
                    >
                      Tolak
                    </RowActionButton>
                  </RowActions>
                );
              },
            },
          ]
        : []),
    ],
    [
      allowSelfVoidApproval,
      approveMutate,
      canApprove,
      currentUserId,
      isApproving,
      isRejecting,
      rejectMutate,
    ],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pembayaran"
        description="Catat pembayaran, lihat kwitansi, dan kelola persetujuan pembatalan"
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
              <Button type="button" onClick={() => setCreateOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                Catat pembayaran
              </Button>
            )}
          </div>
        }
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="payments">Daftar Pembayaran</TabsTrigger>
          <TabsTrigger value="approvals">
            Persetujuan Void{pendingCount > 0 ? ` (${pendingCount})` : ''}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="payments" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={payments}
                columns={paymentColumns}
                getRowId={(p) => p.id}
                isLoading={isLoading}
                error={error}
                onRetry={() => void refetch()}
                onRefresh={() => void refetch()}
                isRefreshing={isFetching && !isLoading}
                hasActiveFilters={hasActiveFilters}
                onResetFilters={resetFilters}
                emptyAction={
                  canCreate ? (
                    <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                      <Plus className="size-4" aria-hidden="true" />
                      Catat pembayaran
                    </Button>
                  ) : undefined
                }
                emptyMessage="Belum ada data pembayaran."
                emptyFilteredMessage="Belum ada pembayaran yang sesuai filter."
                toolbar={
                  <PaymentFilters
                    method={method}
                    search={search}
                    setMethod={setMethod}
                    setPage={setPage}
                    setSearch={setSearch}
                    setStatus={setStatus}
                    status={status}
                  />
                }
                renderMobileCard={(p) => (
                  <div className="flex flex-col gap-2 rounded-lg border p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold">{p.student.name}</div>
                        <div className="font-mono text-xs text-muted-foreground">
                          {p.receiptNumber} · {PAYMENT_METHOD_LABELS[p.method]}
                        </div>
                      </div>
                      <Badge variant={p.status === 'VALID' ? 'secondary' : 'outline'}>
                        {PAYMENT_STATUS_LABELS[p.status]}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="font-bold tabular-nums">{formatRupiah(p.amount)}</span>
                      <div className="flex gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setReceiptPayment(p)}
                        >
                          Kwitansi
                        </Button>
                        {canVoid && p.status === 'VALID' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => openVoidDialog(p)}
                          >
                            Void
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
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
        </TabsContent>

        <TabsContent value="approvals" className="mt-4">
          <Card>
            <CardContent className="pt-6 max-md:pt-0">
              <DataTable
                data={approvals}
                columns={approvalColumns}
                getRowId={(a) => a.id}
                isLoading={loadingApprovals}
                error={approvalsError}
                onRetry={() => void refetchApprovals()}
                onRefresh={() => void refetchApprovals()}
                isRefreshing={fetchingApprovals && !loadingApprovals}
                emptyMessage="Belum ada permintaan persetujuan pembatalan."
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <CreatePaymentSheet
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(p) => setReceiptPayment(p)}
      />

      <ReceiptDialog payment={receiptPayment} onClose={() => setReceiptPayment(null)} />

      <VoidPaymentDialog setVoidTarget={setVoidTarget} voidMut={voidMut} voidTarget={voidTarget} />
    </div>
  );
}
