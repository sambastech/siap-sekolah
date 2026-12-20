import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  ExternalLink,
  Plus,
  Printer,
  ShieldBan,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';

import { SaInvoiceCreateDialog } from '../components/sa-invoice-create-dialog';
import {
  SaSchoolExtendDialog,
  SaSchoolSuspendDialog,
} from '../components/sa-school-action-dialogs';
import { SaSchoolDomainTab } from '../components/sa-school-domain-tab';
import { SaSchoolOverviewTab } from '../components/sa-school-overview-tab';
import { SaSchoolSubscriptionTab } from '../components/sa-school-subscription-tab';
import { SaSchoolUsersTab } from '../components/sa-school-users-tab';
import { SaEmptyState, SaErrorAlert, SaStatusBadge } from '../components/sa-ui';
import { printSaInvoice } from '../print-sa-invoice';
import { saApi } from '../sa-api';
import {
  formatSaDate,
  formatSaDateTime,
  type SaImpersonateResult,
  type SaInvoiceDetail,
  type SaPlan,
  type SaSchoolDetail,
} from '../sa-types';

export function SaSchoolDetailPage({ saPath, schoolId }: { saPath: string; schoolId: string }) {
  const qc = useQueryClient();
  const [extendOpen, setExtendOpen] = useState(false);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [invoiceOpen, setInvoiceOpen] = useState(false);

  const detailQuery = useQuery({
    queryKey: ['sa', saPath, 'school', schoolId],
    queryFn: ({ signal }) => saApi.get<SaSchoolDetail>(saPath, `/schools/${schoolId}`, signal),
  });

  const plansQuery = useQuery({
    queryKey: ['sa', saPath, 'plans'],
    queryFn: ({ signal }) => saApi.get<SaPlan[]>(saPath, '/plans', signal),
    staleTime: 60_000,
  });

  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', schoolId] });
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'subscriptions'] });
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
  };

  const impersonateMutation = useMutation({
    mutationFn: () => saApi.post<SaImpersonateResult>(saPath, `/impersonate/${schoolId}`),
    onSuccess: (res) => {
      const opened = window.open(res.handoffUrl, '_blank', 'noopener,noreferrer');
      if (opened) {
        toast.success(`Sesi impersonasi 60 menit dibuka untuk ${res.schoolName}`);
      } else {
        void navigator.clipboard.writeText(res.handoffUrl).catch(() => {});
        toast.info('Popup diblokir browser. Link impersonasi telah disalin ke clipboard.');
      }
      invalidate();
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memulai sesi impersonasi')),
  });

  const activateMutation = useMutation({
    mutationFn: () => saApi.post(saPath, `/schools/${schoolId}/activate`),
    onSuccess: () => {
      invalidate();
      toast.success('Sekolah berhasil diaktifkan kembali');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengaktifkan sekolah')),
  });

  const handlePrintInvoice = async (invoiceId: string) => {
    try {
      const detail = await saApi.get<SaInvoiceDetail>(saPath, `/invoices/${invoiceId}`);
      printSaInvoice(detail);
    } catch (err) {
      toast.error(errorText(err, 'Gagal memuat detail cetak invoice'));
    }
  };

  if (detailQuery.isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (detailQuery.isError || !detailQuery.data) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" asChild>
          <Link to={`/${saPath}/schools`}>
            <ArrowLeft className="size-4" />
            Kembali ke Daftar Sekolah
          </Link>
        </Button>
        <SaErrorAlert
          message={errorText(detailQuery.error, 'Gagal memuat detail sekolah')}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    );
  }

  const school = detailQuery.data;
  const sub = school.saasSubscription;
  const formSyncKey = `${school.id}-${school.updatedAt}-${sub?.planId ?? 'none'}-${sub?.status ?? 'none'}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Link
              to={`/${saPath}/schools`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="size-3.5" />
              Kembali ke Daftar Sekolah
            </Link>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900">{school.name}</h1>
              <SaStatusBadge status={school.status} />
              {sub && <SaStatusBadge status={sub.status} />}
              {sub && (
                <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
                  Paket {sub.planName}
                </Badge>
              )}
              {school.isDemo && (
                <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
                  DEMO
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Users className="size-3.5 text-indigo-600" />
                Kuota Siswa: {school.activeStudentsCount.toLocaleString('id-ID')}
                {school.maxStudents
                  ? ` / ${school.maxStudents.toLocaleString('id-ID')}`
                  : ' / Tak Terbatas'}
              </span>
              {sub && <span>Masa Aktif s.d. {formatSaDate(sub.currentPeriodEnd)}</span>}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              className="bg-indigo-600 text-white hover:bg-indigo-700"
              disabled={school.status !== 'ACTIVE' || impersonateMutation.isPending}
              onClick={() => impersonateMutation.mutate()}
            >
              <ExternalLink className="size-4" />
              {impersonateMutation.isPending ? 'Membuka Sesi...' : 'Masuk sebagai Admin (60 mnt)'}
            </Button>

            {sub && (
              <Button size="sm" variant="outline" onClick={() => setExtendOpen(true)}>
                <CalendarPlus className="size-4" />
                Extend Masa Aktif
              </Button>
            )}

            {school.status === 'ACTIVE' ? (
              <Button size="sm" variant="destructive" onClick={() => setSuspendOpen(true)}>
                <ShieldBan className="size-4" />
                Tangguhkan
              </Button>
            ) : (
              <Button
                size="sm"
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                disabled={activateMutation.isPending}
                onClick={() => activateMutation.mutate()}
              >
                <CheckCircle2 className="size-4" />
                {activateMutation.isPending ? 'Mengaktifkan...' : 'Aktifkan'}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList className="w-full justify-start overflow-x-auto border border-slate-200 bg-white p-1">
          <TabsTrigger value="overview">Ringkasan & PIC</TabsTrigger>
          <TabsTrigger value="subscription">Langganan & 18 Modul</TabsTrigger>
          <TabsTrigger value="invoices">Invoice ({school.saasInvoices.length})</TabsTrigger>
          <TabsTrigger value="domain">Domain & .sch.id</TabsTrigger>
          <TabsTrigger value="users">Akun Staf ({school.activeUsersCount})</TabsTrigger>
          <TabsTrigger value="audit">Riwayat ({school.saasAuditLogs.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <SaSchoolOverviewTab key={formSyncKey} saPath={saPath} school={school} />
        </TabsContent>

        <TabsContent value="subscription">
          <SaSchoolSubscriptionTab
            key={formSyncKey}
            saPath={saPath}
            school={school}
            plans={plansQuery.data ?? []}
          />
        </TabsContent>

        <TabsContent value="invoices">
          <Card className="border-slate-200 bg-white">
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Invoice Sekolah</CardTitle>
                <CardDescription>
                  Daftar tagihan langganan khusus untuk {school.name}.
                </CardDescription>
              </div>
              <Button
                size="sm"
                className="bg-indigo-600 text-white hover:bg-indigo-700"
                onClick={() => setInvoiceOpen(true)}
              >
                <Plus className="size-4" />
                Buat Invoice Cepat
              </Button>
            </CardHeader>
            <CardContent>
              {school.saasInvoices.length === 0 ? (
                <SaEmptyState title="Belum ada invoice untuk sekolah ini" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Invoice</TableHead>
                      <TableHead>Periode</TableHead>
                      <TableHead>Jatuh Tempo</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {school.saasInvoices.map((inv) => (
                      <TableRow key={inv.id}>
                        <TableCell className="font-mono text-xs font-semibold text-slate-900">
                          {inv.invoiceNumber}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 tabular-nums">
                          {formatSaDate(inv.periodStart)} s.d. {formatSaDate(inv.periodEnd)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 tabular-nums">
                          {formatSaDate(inv.dueDate)}
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(inv.totalAmount)}
                        </TableCell>
                        <TableCell>
                          <SaStatusBadge status={inv.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void handlePrintInvoice(inv.id)}
                          >
                            <Printer className="size-3.5" />
                            Cetak
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="domain">
          <SaSchoolDomainTab key={formSyncKey} saPath={saPath} school={school} />
        </TabsContent>

        <TabsContent value="users">
          <SaSchoolUsersTab saPath={saPath} schoolId={school.id} />
        </TabsContent>

        <TabsContent value="audit">
          <Card className="border-slate-200 bg-white">
            <CardHeader>
              <CardTitle className="text-base">Riwayat Audit Sekolah</CardTitle>
              <CardDescription>30 aktivitas Super Admin terbaru pada tenant ini.</CardDescription>
            </CardHeader>
            <CardContent>
              {school.saasAuditLogs.length === 0 ? (
                <SaEmptyState title="Belum ada catatan audit" />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Waktu</TableHead>
                      <TableHead>Aktor</TableHead>
                      <TableHead>Aksi</TableHead>
                      <TableHead>Entitas</TableHead>
                      <TableHead>IP</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {school.saasAuditLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="text-xs text-slate-500 tabular-nums">
                          {formatSaDateTime(log.createdAt)}
                        </TableCell>
                        <TableCell className="text-xs">
                          {log.superAdmin ? log.superAdmin.name : 'Sistem Otomatis'}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-indigo-700">
                          {log.action}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600">{log.entity}</TableCell>
                        <TableCell className="font-mono text-xs text-slate-500">
                          {log.ip ?? '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <SaSchoolExtendDialog
        saPath={saPath}
        schoolId={school.id}
        currentPeriodEnd={sub?.currentPeriodEnd}
        open={extendOpen}
        onOpenChange={setExtendOpen}
        onSuccess={invalidate}
      />

      <SaSchoolSuspendDialog
        saPath={saPath}
        schoolId={school.id}
        schoolName={school.name}
        open={suspendOpen}
        onOpenChange={setSuspendOpen}
        onSuccess={invalidate}
      />

      <SaInvoiceCreateDialog
        key={`inv-${school.id}-${invoiceOpen ? 'open' : 'closed'}`}
        saPath={saPath}
        open={invoiceOpen}
        onOpenChange={setInvoiceOpen}
        fixedSchool={{
          id: school.id,
          name: school.name,
          subscriptionId: sub?.id ?? null,
          defaultPrice: sub?.priceAmount ?? 250000,
        }}
      />
    </div>
  );
}
