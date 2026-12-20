import { useQuery } from '@tanstack/react-query';
import { Download, Eye, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { toQuery } from '@/lib/to-query';

import { SaEmptyState, SaErrorAlert, SaPageHeader, SaPagination } from '../components/sa-ui';
import { saApi } from '../sa-api';
import { formatSaDateTime, type SaAuditLogView } from '../sa-types';

export function SaAuditPage({ saPath }: { saPath: string }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [action, setAction] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [exporting, setExporting] = useState(false);
  const [detailLog, setDetailLog] = useState<SaAuditLogView | null>(null);

  const queryParams = {
    from: from || undefined,
    to: to || undefined,
    action: action.trim() || undefined,
    search: search.trim() || undefined,
  };

  const auditQuery = useQuery({
    queryKey: ['sa', saPath, 'audit-logs', { ...queryParams, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaAuditLogView>>(
        saPath,
        `/audit-logs${toQuery({ ...queryParams, page, pageSize: 25 })}`,
        signal,
      ),
  });

  const handleExport = async () => {
    setExporting(true);
    try {
      await saApi.download(
        saPath,
        `/audit-logs/export${toQuery(queryParams)}`,
        'saas-audit-logs.csv',
      );
      toast.success('Ekspor CSV audit log berhasil diunduh');
    } catch (err) {
      toast.error(errorText(err, 'Gagal mengekspor CSV audit log'));
    } finally {
      setExporting(false);
    }
  };

  const rows = auditQuery.data?.data ?? [];

  return (
    <div className="space-y-5">
      <SaPageHeader
        title="Audit Log Super Admin"
        description="Jejak audit lengkap seluruh perubahan paket, invoice, impersonasi, dan pengaturan platform."
        actions={
          <Button variant="outline" disabled={exporting} onClick={() => void handleExport()}>
            <Download className="size-4" />
            {exporting ? 'Menyiapkan CSV...' : 'Ekspor CSV'}
          </Button>
        }
      />

      <Card className="border-slate-200 bg-white">
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-1">
              <Label htmlFor="au-from" className="text-xs text-slate-500">
                Dari Tanggal
              </Label>
              <Input
                id="au-from"
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="au-to" className="text-xs text-slate-500">
                Sampai Tanggal
              </Label>
              <Input
                id="au-to"
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="au-action" className="text-xs text-slate-500">
                Filter Aksi
              </Label>
              <Input
                id="au-action"
                value={action}
                onChange={(e) => {
                  setAction(e.target.value);
                  setPage(1);
                }}
                placeholder="sa.school.suspend, sa.impersonate..."
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="au-search" className="text-xs text-slate-500">
                Pencarian Umum
              </Label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="au-search"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Email SA, sekolah, IP..."
                  className="pl-9"
                />
              </div>
            </div>
          </div>

          {auditQuery.isLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : auditQuery.isError ? (
            <SaErrorAlert
              message={errorText(auditQuery.error, 'Gagal memuat audit log')}
              onRetry={() => void auditQuery.refetch()}
            />
          ) : rows.length === 0 ? (
            <SaEmptyState title="Tidak ada catatan audit pada rentang filter ini" />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Aktor Super Admin</TableHead>
                    <TableHead>Sekolah</TableHead>
                    <TableHead>Aksi</TableHead>
                    <TableHead>Entitas</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead className="text-right">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-xs text-slate-500 tabular-nums">
                        {formatSaDateTime(log.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {log.superAdmin ? (
                          <div>
                            <div className="text-xs font-semibold text-slate-800">
                              {log.superAdmin.name}
                            </div>
                            <div className="text-[11px] text-slate-500">{log.superAdmin.email}</div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">Sistem Otomatis</span>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-normal">
                        {log.school ? (
                          <Link
                            to={`/${saPath}/schools/${log.school.id}`}
                            className="text-xs font-medium text-indigo-600 hover:underline"
                          >
                            {log.school.name}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium text-indigo-700">
                        {log.action}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{log.entity}</TableCell>
                      <TableCell className="font-mono text-xs text-slate-500">
                        {log.ip ?? '-'}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="icon-sm"
                          variant="ghost"
                          onClick={() => setDetailLog(log)}
                          title="Lihat detail perubahan"
                        >
                          <Eye className="size-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {auditQuery.data && (
                <SaPagination
                  page={auditQuery.data.meta.page}
                  pageSize={auditQuery.data.meta.pageSize}
                  total={auditQuery.data.meta.total}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(detailLog)} onOpenChange={(o) => !o && setDetailLog(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-mono text-sm">{detailLog?.action}</DialogTitle>
            <DialogDescription>
              {detailLog
                ? `${formatSaDateTime(detailLog.createdAt)} · ${detailLog.entity} (${detailLog.entityId ?? '-'})`
                : ''}
            </DialogDescription>
          </DialogHeader>
          {detailLog && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-600">Before</div>
                <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
                  {detailLog.before ? JSON.stringify(detailLog.before, null, 2) : 'null'}
                </pre>
              </div>
              <div className="space-y-1">
                <div className="text-xs font-semibold text-slate-600">After</div>
                <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-700">
                  {detailLog.after ? JSON.stringify(detailLog.after, null, 2) : 'null'}
                </pre>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
