import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Globe, Plus, Search, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { getInstitutionOption } from '@/lib/institution';
import { APP_DOMAIN } from '@/lib/site-host';
import { toQuery } from '@/lib/to-query';

import { SaSchoolCreateDialog } from '../components/sa-school-create-dialog';
import {
  SaCredentialDialog,
  SaEmptyState,
  SaErrorAlert,
  SaPageHeader,
  SaPagination,
  SaStatusBadge,
  type SaCredentialItem,
} from '../components/sa-ui';
import { saApi } from '../sa-api';
import {
  formatSaDate,
  type SaCreateSchoolResult,
  type SaPlan,
  type SaSchoolListItem,
} from '../sa-types';

export function SaSchoolsPage({ saPath }: { saPath: string }) {
  const [status, setStatus] = useState('ALL');
  const [subscriptionStatus, setSubscriptionStatus] = useState('ALL');
  const [planId, setPlanId] = useState('ALL');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [credItems, setCredItems] = useState<SaCredentialItem[] | null>(null);

  const plansQuery = useQuery({
    queryKey: ['sa', saPath, 'plans'],
    queryFn: ({ signal }) => saApi.get<SaPlan[]>(saPath, '/plans', signal),
    staleTime: 60_000,
  });

  const schoolsQuery = useQuery({
    queryKey: ['sa', saPath, 'schools', { status, subscriptionStatus, planId, search, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaSchoolListItem>>(
        saPath,
        `/schools${toQuery({
          status: status === 'ALL' ? undefined : status,
          subscriptionStatus: subscriptionStatus === 'ALL' ? undefined : subscriptionStatus,
          planId: planId === 'ALL' ? undefined : planId,
          search: search.trim() || undefined,
          page,
          pageSize: 20,
        })}`,
        signal,
      ),
  });

  const handleCreated = (res: SaCreateSchoolResult) => {
    const items: SaCredentialItem[] = [
      { label: 'URL Login Sekolah', value: res.loginUrl },
      { label: 'Email Admin', value: res.adminEmail },
      ...(res.temporaryPassword
        ? [{ label: 'Kata Sandi Sementara', value: res.temporaryPassword }]
        : []),
    ];
    setCredItems(items);
  };

  const rows = schoolsQuery.data?.data ?? [];

  return (
    <div className="space-y-5">
      <SaPageHeader
        title="Daftar Sekolah"
        description="Kelola seluruh tenant sekolah, kuota siswa, domain .sch.id, dan akses impersonasi."
        actions={
          <Button
            className="bg-indigo-600 text-white hover:bg-indigo-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            Tambah Sekolah Manual
          </Button>
        }
      />

      <Card className="border-slate-200 bg-white">
        <CardContent className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari nama, slug, NPSN, domain..."
                className="pl-9"
              />
            </div>

            <Select
              value={status}
              onValueChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status Sekolah" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status Sekolah</SelectItem>
                <SelectItem value="ACTIVE">Aktif</SelectItem>
                <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={subscriptionStatus}
              onValueChange={(v) => {
                setSubscriptionStatus(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Status Langganan" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status Langganan</SelectItem>
                <SelectItem value="TRIAL">Trial</SelectItem>
                <SelectItem value="ACTIVE">Aktif Berbayar</SelectItem>
                <SelectItem value="PAST_DUE">Jatuh Tempo</SelectItem>
                <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
                <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={planId}
              onValueChange={(v) => {
                setPlanId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Filter Paket" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Paket</SelectItem>
                {(plansQuery.data ?? []).map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {schoolsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : schoolsQuery.isError ? (
            <SaErrorAlert
              message={errorText(schoolsQuery.error, 'Gagal memuat daftar sekolah')}
              onRetry={() => void schoolsQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState
              title="Tidak ada sekolah ditemukan"
              description="Ubah kata kunci pencarian atau tambah sekolah secara manual."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sekolah</TableHead>
                    <TableHead>Paket & Masa Aktif</TableHead>
                    <TableHead>Kuota Siswa</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((school) => {
                    const sub = school.saasSubscription;
                    const maxStudents = sub?.maxStudents ?? null;
                    const pct =
                      maxStudents && maxStudents > 0
                        ? Math.min(
                            100,
                            Math.round((school.activeStudentsCount / maxStudents) * 100),
                          )
                        : null;
                    return (
                      <TableRow key={school.id}>
                        <TableCell className="whitespace-normal">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link
                              to={`/${saPath}/schools/${school.id}`}
                              className="font-semibold text-slate-900 hover:text-indigo-600"
                            >
                              {school.name}
                            </Link>
                            {school.isDemo && (
                              <Badge
                                variant="outline"
                                className="border-amber-200 bg-amber-50 text-[10px] text-amber-800"
                              >
                                DEMO
                              </Badge>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            <span>{getInstitutionOption(school.institutionType).label}</span>
                            {school.slug && (
                              <span className="font-mono">
                                {' '}
                                · {school.slug}.{APP_DOMAIN}
                              </span>
                            )}
                            {school.npsn && <span> · NPSN {school.npsn}</span>}
                          </div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {sub ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-slate-800">
                                  {sub.planName}
                                </span>
                                <SaStatusBadge status={sub.status} />
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                s.d. {formatSaDate(sub.currentPeriodEnd)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Belum ada langganan</span>
                          )}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          <div className="flex items-center gap-1 text-xs font-medium text-slate-800">
                            <Users className="size-3.5 text-slate-400" />
                            <span>
                              {school.activeStudentsCount.toLocaleString('id-ID')}
                              {maxStudents
                                ? ` / ${maxStudents.toLocaleString('id-ID')}`
                                : ' / Tak Terbatas'}
                            </span>
                          </div>
                          {pct !== null && (
                            <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={
                                  pct >= 90
                                    ? 'h-full bg-rose-500'
                                    : pct >= 75
                                      ? 'h-full bg-amber-500'
                                      : 'h-full bg-indigo-500'
                                }
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          {school.customDomain ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-1 text-xs font-medium text-slate-800">
                                <Globe className="size-3.5 text-indigo-600" />
                                <span>{school.customDomain}</span>
                              </div>
                              <SaStatusBadge status={school.domainStatus} />
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">Subdomain standar</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <SaStatusBadge status={school.status} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button size="sm" variant="outline" asChild>
                            <Link to={`/${saPath}/schools/${school.id}`}>
                              Kelola
                              <ArrowRight className="size-3.5" />
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {schoolsQuery.data && (
                <SaPagination
                  page={schoolsQuery.data.meta.page}
                  pageSize={schoolsQuery.data.meta.pageSize}
                  total={schoolsQuery.data.meta.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <SaSchoolCreateDialog
        saPath={saPath}
        open={createOpen}
        onOpenChange={setCreateOpen}
        plans={plansQuery.data ?? []}
        onCreated={handleCreated}
      />

      <SaCredentialDialog
        open={Boolean(credItems)}
        onOpenChange={(o) => !o && setCredItems(null)}
        title="Kredensial Admin Sekolah Baru"
        description="Berikan akses login ini kepada administrator sekolah."
        items={credItems ?? []}
      />
    </div>
  );
}
