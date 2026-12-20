import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Ban, BellRing, CheckCircle2, Copy, Link2, Plus, Printer, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Paginated } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';
import { toQuery } from '@/lib/to-query';

import {
  SaInvoiceCreateDialog,
  SaInvoiceMarkPaidDialog,
  SaInvoiceVoidDialog,
} from '../components/sa-invoice-create-dialog';
import {
  SaEmptyState,
  SaErrorAlert,
  SaPageHeader,
  SaPagination,
  SaStatusBadge,
} from '../components/sa-ui';
import { printSaInvoice } from '../print-sa-invoice';
import { saApi } from '../sa-api';
import {
  formatSaDate,
  type SaInvoiceDetail,
  type SaInvoiceRow,
  type SaSchoolListItem,
  type SaSettingsResponse,
} from '../sa-types';

type InvoiceStatusFilter = 'ALL' | 'UNPAID' | 'PAID' | 'VOID';

export function SaInvoicesPage({ saPath }: { saPath: string }) {
  const [status, setStatus] = useState<InvoiceStatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [markPaidTarget, setMarkPaidTarget] = useState<{
    id: string;
    invoiceNumber: string;
    schoolName: string;
    totalAmount: number;
  } | null>(null);
  const [voidTarget, setVoidTarget] = useState<{ id: string; invoiceNumber: string } | null>(null);
  const qc = useQueryClient();
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [remindingId, setRemindingId] = useState<string | null>(null);
  const [linkingId, setLinkingId] = useState<string | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['sa', saPath, 'invoices', { status, search, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaInvoiceRow>>(
        saPath,
        `/invoices${toQuery({
          status: status === 'ALL' ? undefined : status,
          search: search.trim() || undefined,
          page,
          pageSize: 20,
        })}`,
        signal,
      ),
  });

  const schoolsQuery = useQuery({
    queryKey: ['sa', saPath, 'schools', 'picker'],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaSchoolListItem>>(saPath, '/schools?page=1&pageSize=100', signal),
    staleTime: 60_000,
    enabled: createOpen,
  });

  const settingsQuery = useQuery({
    queryKey: ['sa', saPath, 'settings'],
    queryFn: ({ signal }) => saApi.get<SaSettingsResponse>(saPath, '/settings', signal),
    staleTime: 60_000,
    enabled: createOpen,
  });

  const remindMutation = useMutation({
    mutationFn: (id: string) => {
      setRemindingId(id);
      return saApi.post<{ queued: true; outboxId: string }>(saPath, `/invoices/${id}/remind`);
    },
    onSuccess: () => toast.success('Pengingat tagihan WhatsApp berhasil dimasukkan ke antrean'),
    onError: (err) => toast.error(errorText(err, 'Gagal mengirim pengingat WhatsApp')),
    onSettled: () => setRemindingId(null),
  });

  const paymentLinkMutation = useMutation({
    mutationFn: (id: string) => {
      setLinkingId(id);
      return saApi.post<{ paymentUrl: string; reused: boolean }>(
        saPath,
        `/invoices/${id}/payment-link`,
      );
    },
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'invoices'] });
      void navigator.clipboard?.writeText(res.paymentUrl).catch(() => undefined);
      toast.success(
        res.reused ? 'Link Zeny disalin ke clipboard' : 'Link pembayaran Zeny dibuat & disalin',
        {
          action: {
            label: 'Buka',
            onClick: () => window.open(res.paymentUrl, '_blank', 'noopener,noreferrer'),
          },
        },
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal membuat link pembayaran Zeny')),
    onSettled: () => setLinkingId(null),
  });

  const handlePaymentLink = (inv: SaInvoiceRow) => {
    if (inv.paymentUrl) {
      void navigator.clipboard?.writeText(inv.paymentUrl).catch(() => undefined);
      toast.success('Link pembayaran Zeny disalin ke clipboard', {
        action: {
          label: 'Buka',
          onClick: () => window.open(inv.paymentUrl!, '_blank', 'noopener,noreferrer'),
        },
      });
      return;
    }
    paymentLinkMutation.mutate(inv.id);
  };

  const handlePrint = async (id: string) => {
    setPrintingId(id);
    try {
      const detail = await saApi.get<SaInvoiceDetail>(saPath, `/invoices/${id}`);
      printSaInvoice(detail);
    } catch (err) {
      toast.error(errorText(err, 'Gagal menyiapkan dokumen cetak invoice'));
    } finally {
      setPrintingId(null);
    }
  };

  const rows = invoicesQuery.data?.data ?? [];
  const schoolOptions = (schoolsQuery.data?.data ?? []).map((s) => ({
    id: s.id,
    name: s.name,
    subscriptionId: s.saasSubscription?.id ?? null,
    defaultPrice: s.saasSubscription?.priceAmount ?? 250000,
  }));

  return (
    <div className="space-y-5">
      <SaPageHeader
        title="Invoice Tagihan SaaS"
        description="Terbitkan tagihan langganan, cetak PDF invoice, tandai pelunasan, dan kirim pengingat WhatsApp."
        actions={
          <Button
            className="bg-indigo-600 text-white hover:bg-indigo-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            Buat Invoice Baru
          </Button>
        }
      />

      <Card className="border-slate-200 bg-white">
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Tabs
              value={status}
              onValueChange={(v) => {
                setStatus(v as InvoiceStatusFilter);
                setPage(1);
              }}
            >
              <TabsList>
                <TabsTrigger value="ALL">Semua</TabsTrigger>
                <TabsTrigger value="UNPAID">Belum Lunas</TabsTrigger>
                <TabsTrigger value="PAID">Lunas</TabsTrigger>
                <TabsTrigger value="VOID">Batal</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari no. invoice atau sekolah..."
                className="pl-9"
              />
            </div>
          </div>

          {invoicesQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : invoicesQuery.isError ? (
            <SaErrorAlert
              message={errorText(invoicesQuery.error, 'Gagal memuat daftar invoice')}
              onRetry={() => void invoicesQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState
              title="Belum ada invoice"
              description="Terbitkan invoice manual atau jalankan siklus billing harian."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Invoice</TableHead>
                    <TableHead>Sekolah & Paket</TableHead>
                    <TableHead>Periode & Jatuh Tempo</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((inv) => {
                    const totalNum = Number(inv.totalAmount) || 0;
                    const ppnNum = Number(inv.ppnAmount) || 0;
                    return (
                      <TableRow key={inv.id}>
                        <TableCell>
                          <div className="font-mono text-xs font-semibold text-slate-900">
                            {inv.invoiceNumber}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatSaDate(inv.createdAt)}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <Link
                            to={`/${saPath}/schools/${inv.school.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {inv.school.name}
                          </Link>
                          <div className="text-xs text-slate-500">
                            {inv.subscription?.plan.name ?? 'Tagihan Manual'}
                            {inv.school.picName ? ` · PIC ${inv.school.picName}` : ''}
                          </div>
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 tabular-nums">
                          <div>
                            {formatSaDate(inv.periodStart)} s.d. {formatSaDate(inv.periodEnd)}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Jatuh tempo: {formatSaDate(inv.dueDate)}
                          </div>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          <div className="text-xs font-bold text-slate-900">
                            {formatRupiah(totalNum)}
                          </div>
                          {ppnNum > 0 && (
                            <div className="text-[11px] text-slate-500">
                              Termasuk PPN {formatRupiah(ppnNum)}
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <SaStatusBadge status={inv.status} />
                          {inv.paidAt && (
                            <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                              {formatSaDate(inv.paidAt)} ({inv.paymentMethod || 'TRANSFER'})
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={printingId === inv.id}
                              onClick={() => void handlePrint(inv.id)}
                              title="Cetak / PDF Invoice"
                            >
                              <Printer className="size-3.5" />
                              Cetak
                            </Button>
                            {inv.status === 'UNPAID' && (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                  disabled={paymentLinkMutation.isPending && linkingId === inv.id}
                                  onClick={() => handlePaymentLink(inv)}
                                  title={
                                    inv.paymentUrl
                                      ? 'Salin link pembayaran online Zeny'
                                      : 'Buat link pembayaran online Zeny'
                                  }
                                >
                                  {inv.paymentUrl ? (
                                    <>
                                      <Copy className="size-3.5" />
                                      Salin Link
                                    </>
                                  ) : (
                                    <>
                                      <Link2 className="size-3.5" />
                                      Link Zeny
                                    </>
                                  )}
                                </Button>
                                <Button
                                  size="sm"
                                  className="bg-emerald-600 text-white hover:bg-emerald-700"
                                  onClick={() =>
                                    setMarkPaidTarget({
                                      id: inv.id,
                                      invoiceNumber: inv.invoiceNumber,
                                      schoolName: inv.school.name,
                                      totalAmount: totalNum,
                                    })
                                  }
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Lunas
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="outline"
                                  disabled={remindMutation.isPending && remindingId === inv.id}
                                  onClick={() => remindMutation.mutate(inv.id)}
                                  title="Kirim Pengingat WA"
                                >
                                  <BellRing className="size-3.5 text-amber-600" />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                                  onClick={() =>
                                    setVoidTarget({
                                      id: inv.id,
                                      invoiceNumber: inv.invoiceNumber,
                                    })
                                  }
                                  title="Batalkan (VOID)"
                                >
                                  <Ban className="size-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {invoicesQuery.data && (
                <SaPagination
                  page={invoicesQuery.data.meta.page}
                  pageSize={invoicesQuery.data.meta.pageSize}
                  total={invoicesQuery.data.meta.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <SaInvoiceCreateDialog
        key={`create-inv-${createOpen ? 'open' : 'closed'}-${schoolOptions.length}`}
        saPath={saPath}
        open={createOpen}
        onOpenChange={setCreateOpen}
        schools={schoolOptions}
        defaultPpnRate={Number(settingsQuery.data?.settings.billing?.ppnRate ?? 0)}
      />

      <SaInvoiceMarkPaidDialog
        saPath={saPath}
        invoice={markPaidTarget}
        onClose={() => setMarkPaidTarget(null)}
      />

      <SaInvoiceVoidDialog
        saPath={saPath}
        invoice={voidTarget}
        onClose={() => setVoidTarget(null)}
      />
    </div>
  );
}
