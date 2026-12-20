import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Play, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { Paginated } from '@/lib/api';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';
import { toQuery } from '@/lib/to-query';

import { SaPlanCardsSection } from '../components/sa-plan-cards';
import { SaPlanDialog } from '../components/sa-plan-dialog';
import {
  SaEmptyState,
  SaErrorAlert,
  SaPageHeader,
  SaPagination,
  SaStatusBadge,
} from '../components/sa-ui';
import { saApi } from '../sa-api';
import {
  formatSaDate,
  type SaDailyBillingResult,
  type SaPlan,
  type SaSubscriptionRow,
} from '../sa-types';

export function SaSubscriptionsPage({ saPath }: { saPath: string }) {
  const qc = useQueryClient();
  const [planDialogOpen, setPlanDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SaPlan | null>(null);

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [planFilter, setPlanFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const plansQuery = useQuery({
    queryKey: ['sa', saPath, 'plans'],
    queryFn: ({ signal }) => saApi.get<SaPlan[]>(saPath, '/plans', signal),
  });

  const subsQuery = useQuery({
    queryKey: ['sa', saPath, 'subscriptions', { statusFilter, planFilter, search, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaSubscriptionRow>>(
        saPath,
        `/subscriptions${toQuery({
          status: statusFilter === 'ALL' ? undefined : statusFilter,
          planId: planFilter === 'ALL' ? undefined : planFilter,
          search: search.trim() || undefined,
          page,
          pageSize: 20,
        })}`,
        signal,
      ),
  });

  const deletePlanMutation = useMutation({
    mutationFn: (id: string) => saApi.delete(saPath, `/plans/${id}`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'plans'] });
      toast.success('Paket berhasil dihapus');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menghapus paket')),
  });

  const runBillingMutation = useMutation({
    mutationFn: () => saApi.post<SaDailyBillingResult>(saPath, '/subscriptions/run-billing'),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'subscriptions'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      toast.success(
        `Siklus billing selesai: ${res.invoicesCreated} invoice baru, ${res.remindersQueued} pengingat WA, ${res.markedPastDue} past due, ${res.suspendedCount} suspend, ${res.domainAlerts} alert domain.`,
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menjalankan siklus billing harian')),
  });

  const plans = plansQuery.data ?? [];
  const subs = subsQuery.data?.data ?? [];

  return (
    <div className="space-y-6">
      <SaPageHeader
        title="Paket & Langganan"
        description="Kelola katalog paket tier SaaS serta pantau seluruh langganan aktif sekolah."
        actions={
          <>
            <Button
              variant="outline"
              disabled={runBillingMutation.isPending}
              onClick={() => runBillingMutation.mutate()}
            >
              <Play className="size-4 text-indigo-600" />
              {runBillingMutation.isPending
                ? 'Menjalankan Siklus...'
                : 'Jalankan Siklus Billing Harian'}
            </Button>
            <Button
              className="bg-indigo-600 text-white hover:bg-indigo-700"
              onClick={() => {
                setEditingPlan(null);
                setPlanDialogOpen(true);
              }}
            >
              <Plus className="size-4" />
              Buat Paket Baru
            </Button>
          </>
        }
      />

      <SaPlanCardsSection
        plans={plans}
        isLoading={plansQuery.isLoading}
        isError={plansQuery.isError}
        errorMessage={errorText(plansQuery.error, 'Gagal memuat katalog paket')}
        onRetry={() => void plansQuery.refetch()}
        onEdit={(plan) => {
          setEditingPlan(plan);
          setPlanDialogOpen(true);
        }}
        onDelete={(plan) => {
          if (window.confirm(`Hapus paket "${plan.name}"?`)) {
            deletePlanMutation.mutate(plan.id);
          }
        }}
        isDeleting={deletePlanMutation.isPending}
      />

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Daftar Semua Langganan Sekolah</CardTitle>
          <CardDescription>
            Diurutkan berdasarkan masa aktif paling dekat berakhir agar mudah dipantau.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari sekolah atau slug..."
                className="pl-9"
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status Langganan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="TRIAL">Trial</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="PAST_DUE">Jatuh Tempo</SelectItem>
                <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
                <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={planFilter}
              onValueChange={(v) => {
                setPlanFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Semua Paket" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Paket</SelectItem>
                {plans.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {subsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : subsQuery.isError ? (
            <SaErrorAlert
              message={errorText(subsQuery.error, 'Gagal memuat daftar langganan')}
              onRetry={() => void subsQuery.refetch()}
            />
          ) : subs.length === 0 ? (
            <SaEmptyState title="Belum ada data langganan yang cocok" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sekolah</TableHead>
                    <TableHead>Paket & Siklus</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Siswa Aktif</TableHead>
                    <TableHead className="text-right">Tarif</TableHead>
                    <TableHead>Berakhir</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {subs.map((sub) => {
                    const maxCap = sub.maxStudentsOverride ?? sub.plan.maxStudents;
                    return (
                      <TableRow key={sub.id}>
                        <TableCell className="whitespace-normal">
                          <Link
                            to={`/${saPath}/schools/${sub.school.id}`}
                            className="font-semibold text-slate-900 hover:text-indigo-600"
                          >
                            {sub.school.name}
                          </Link>
                          {sub.school.isDemo && (
                            <Badge
                              variant="outline"
                              className="ml-1.5 border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                            >
                              DEMO
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-xs font-medium text-slate-800">{sub.plan.name}</div>
                          <div className="text-[11px] text-slate-500">
                            {sub.billingCycle === 'YEARLY' ? 'Tahunan' : 'Bulanan'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <SaStatusBadge status={sub.status} />
                        </TableCell>
                        <TableCell className="text-xs text-slate-700 tabular-nums">
                          {sub.activeStudents.toLocaleString('id-ID')}
                          {maxCap ? ` / ${maxCap.toLocaleString('id-ID')}` : ' / Tak Terbatas'}
                        </TableCell>
                        <TableCell className="text-right text-xs font-semibold text-slate-900 tabular-nums">
                          {formatRupiah(sub.priceAmount)}
                        </TableCell>
                        <TableCell className="text-xs text-slate-600 tabular-nums">
                          {formatSaDate(sub.currentPeriodEnd)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {subsQuery.data && (
                <SaPagination
                  page={subsQuery.data.meta.page}
                  pageSize={subsQuery.data.meta.pageSize}
                  total={subsQuery.data.meta.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <SaPlanDialog
        key={`${editingPlan?.id ?? 'new'}-${planDialogOpen ? 'open' : 'closed'}`}
        saPath={saPath}
        open={planDialogOpen}
        onOpenChange={setPlanDialogOpen}
        editingPlan={editingPlan}
      />
    </div>
  );
}
