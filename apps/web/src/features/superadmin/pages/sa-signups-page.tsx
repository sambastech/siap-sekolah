import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  ExternalLink,
  Globe,
  MessageCircle,
  Search,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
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
import { getInstitutionOption } from '@/lib/institution';
import { APP_DOMAIN } from '@/lib/site-host';
import { toQuery } from '@/lib/to-query';

import { SaSignupApproveDialog, SaSignupRejectDialog } from '../components/sa-signup-dialogs';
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
  formatSaDateTime,
  normalizeWaMePhone,
  type SaApproveSignupResult,
  type SaPlan,
  type SaSignupItem,
} from '../sa-types';

type StatusFilter = 'PENDING' | 'APPROVED' | 'REJECTED' | 'ALL';

export function SaSignupsPage({ saPath }: { saPath: string }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState<StatusFilter>('PENDING');
  const [search, setSearch] = useState('');
  const [needDomainOnly, setNeedDomainOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [approveTarget, setApproveTarget] = useState<SaSignupItem | null>(null);
  const [rejectTarget, setRejectTarget] = useState<SaSignupItem | null>(null);
  const [bulkRejectOpen, setBulkRejectOpen] = useState(false);
  const [credItems, setCredItems] = useState<SaCredentialItem[] | null>(null);

  const plansQuery = useQuery({
    queryKey: ['sa', saPath, 'plans'],
    queryFn: ({ signal }) => saApi.get<SaPlan[]>(saPath, '/plans', signal),
    staleTime: 60_000,
  });

  const signupsQuery = useQuery({
    queryKey: ['sa', saPath, 'signups', { status, search, needDomainOnly, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaSignupItem>>(
        saPath,
        `/signups${toQuery({
          status: status === 'ALL' ? undefined : status,
          search: search.trim() || undefined,
          needDomainAssistance: needDomainOnly ? true : undefined,
          page,
          pageSize: 20,
        })}`,
        signal,
      ),
  });

  const invalidateAll = () => {
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'signups'] });
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
    void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
  };

  const handleApproved = (res: SaApproveSignupResult) => {
    const items: SaCredentialItem[] = [
      { label: 'URL Login Sekolah', value: res.loginUrl },
      { label: 'Email Admin', value: res.adminEmail },
      ...(res.temporaryPassword
        ? [{ label: 'Kata Sandi Sementara', value: res.temporaryPassword }]
        : []),
      { label: 'Masa Trial Berakhir', value: formatSaDate(res.trialEndsAt), mono: false },
    ];
    setCredItems(items);
    setSelectedIds([]);
    invalidateAll();
  };

  const rows = signupsQuery.data?.data ?? [];
  const pendingRows = rows.filter((r) => r.status === 'PENDING');
  const allPendingSelected =
    pendingRows.length > 0 && pendingRows.every((r) => selectedIds.includes(r.id));

  return (
    <div className="space-y-5">
      <SaPageHeader
        title="Pendaftaran Sekolah"
        description="Verifikasi pendaftaran masuk, hubungi PIC via WhatsApp, dan aktifkan tenant dalam 1 klik."
        actions={
          selectedIds.length > 0 ? (
            <Button variant="destructive" onClick={() => setBulkRejectOpen(true)}>
              <Trash2 className="size-4" />
              Tolak Terpilih ({selectedIds.length})
            </Button>
          ) : undefined
        }
      />

      <Card className="border-slate-200 bg-white">
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Tabs
              value={status}
              onValueChange={(v) => {
                setStatus(v as StatusFilter);
                setPage(1);
                setSelectedIds([]);
              }}
            >
              <TabsList>
                <TabsTrigger value="PENDING">Menunggu</TabsTrigger>
                <TabsTrigger value="APPROVED">Disetujui</TabsTrigger>
                <TabsTrigger value="REJECTED">Ditolak</TabsTrigger>
                <TabsTrigger value="ALL">Semua</TabsTrigger>
              </TabsList>
            </Tabs>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <Checkbox
                  checked={needDomainOnly}
                  onCheckedChange={(v) => {
                    setNeedDomainOnly(v === true);
                    setPage(1);
                  }}
                />
                <span>Butuh bantuan .sch.id</span>
              </label>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari sekolah, slug, NPSN, PIC..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {signupsQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-14 w-full rounded-lg" />
              ))}
            </div>
          ) : signupsQuery.isError ? (
            <SaErrorAlert
              message={errorText(signupsQuery.error, 'Gagal memuat data pendaftaran')}
              onRetry={() => void signupsQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState
              title="Belum ada data pendaftaran"
              description="Pendaftaran sekolah yang cocok dengan filter akan muncul di sini."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        aria-label="Pilih semua pending"
                        checked={allPendingSelected}
                        disabled={pendingRows.length === 0}
                        onCheckedChange={(checked) => {
                          setSelectedIds(checked === true ? pendingRows.map((r) => r.id) : []);
                        }}
                      />
                    </TableHead>
                    <TableHead>Sekolah & Subdomain</TableHead>
                    <TableHead>PIC & Kontak</TableHead>
                    <TableHead>Paket & Domain</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((item) => {
                    const waPhone = normalizeWaMePhone(item.picPhone);
                    const checked = selectedIds.includes(item.id);
                    return (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Checkbox
                            aria-label={`Pilih ${item.schoolName}`}
                            disabled={item.status !== 'PENDING'}
                            checked={checked}
                            onCheckedChange={(v) => {
                              setSelectedIds((prev) =>
                                v === true
                                  ? [...prev, item.id]
                                  : prev.filter((id) => id !== item.id),
                              );
                            }}
                          />
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="font-semibold text-slate-900">{item.schoolName}</div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                            <span className="font-mono text-indigo-700">
                              {item.desiredSlug}.{APP_DOMAIN}
                            </span>
                            <span>· {getInstitutionOption(item.institutionType).label}</span>
                            {item.npsn && <span>· NPSN {item.npsn}</span>}
                            {item.city && <span>· {item.city}</span>}
                          </div>
                          {item.notes && (
                            <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                              Catatan: {item.notes}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="font-medium text-slate-800">{item.picName}</div>
                          <div className="text-xs text-slate-500">{item.picEmail}</div>
                          <div className="text-xs text-slate-500 tabular-nums">{item.picPhone}</div>
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <div className="text-xs font-medium text-slate-800">
                            {item.plan?.name ?? 'Default Starter'} (
                            {item.billingCycle === 'YEARLY' ? 'Tahunan' : 'Bulanan'})
                          </div>
                          {item.desiredCustomDomain && (
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                              <Globe className="size-3" />
                              <span>{item.desiredCustomDomain}</span>
                            </div>
                          )}
                          {item.needDomainAssistance && (
                            <Badge
                              variant="outline"
                              className="mt-1 border-amber-200 bg-amber-50 text-[11px] text-amber-800"
                            >
                              Butuh bantuan .sch.id
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell className="whitespace-normal">
                          <SaStatusBadge status={item.status} />
                          {item.status === 'REJECTED' && item.rejectionReason && (
                            <div className="mt-1 max-w-44 text-[11px] text-rose-600">
                              {item.rejectionReason}
                            </div>
                          )}
                          {item.approvedSchool && (
                            <Link
                              to={`/${saPath}/schools/${item.approvedSchool.id}`}
                              className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline"
                            >
                              Buka Sekolah
                              <ExternalLink className="size-3" />
                            </Link>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500 tabular-nums">
                          {formatSaDateTime(item.createdAt)}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {waPhone && (
                              <Button size="sm" variant="outline" asChild>
                                <a
                                  href={`https://wa.me/${waPhone}`}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  <MessageCircle className="size-3.5 text-emerald-600" />
                                  WA
                                </a>
                              </Button>
                            )}
                            {item.status === 'PENDING' && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-indigo-600 text-white hover:bg-indigo-700"
                                  onClick={() => setApproveTarget(item)}
                                >
                                  <CheckCircle2 className="size-3.5" />
                                  Setujui
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => setRejectTarget(item)}
                                >
                                  <XCircle className="size-3.5" />
                                  Tolak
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

              {signupsQuery.data && (
                <SaPagination
                  page={signupsQuery.data.meta.page}
                  pageSize={signupsQuery.data.meta.pageSize}
                  total={signupsQuery.data.meta.total}
                  onPageChange={(next) => {
                    setPage(next);
                    setSelectedIds([]);
                  }}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <SaSignupApproveDialog
        key={`approve-${approveTarget?.id ?? 'none'}`}
        saPath={saPath}
        target={approveTarget}
        plans={plansQuery.data ?? []}
        onClose={() => setApproveTarget(null)}
        onApproved={handleApproved}
      />

      <SaSignupRejectDialog
        key={`reject-${rejectTarget?.id ?? (bulkRejectOpen ? `bulk-${selectedIds.length}` : 'none')}`}
        saPath={saPath}
        target={rejectTarget}
        bulkIds={bulkRejectOpen ? selectedIds : []}
        onClose={() => {
          setRejectTarget(null);
          setBulkRejectOpen(false);
        }}
        onSuccess={() => {
          setSelectedIds([]);
          invalidateAll();
        }}
      />

      <SaCredentialDialog
        open={Boolean(credItems)}
        onOpenChange={(o) => !o && setCredItems(null)}
        title="Sekolah Berhasil Diaktifkan"
        description="Simpan dan kirim kredensial login awal ini kepada admin sekolah."
        items={credItems ?? []}
      />
    </div>
  );
}
