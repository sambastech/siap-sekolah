import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { toQuery } from '@/lib/to-query';

import { saApi } from '../sa-api';
import { formatSaDateTime, type SaWaOutboxRow } from '../sa-types';
import { SaEmptyState, SaErrorAlert, SaPagination, SaStatusBadge } from './sa-ui';

export function SaWaOutboxTab({ saPath }: { saPath: string }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);

  const outboxQuery = useQuery({
    queryKey: ['sa', saPath, 'wa-outbox', { status, page }],
    queryFn: ({ signal }) =>
      saApi.get<Paginated<SaWaOutboxRow>>(
        saPath,
        `/whatsapp/outbox${toQuery({
          status: status === 'ALL' ? undefined : status,
          page,
          pageSize: 20,
        })}`,
        signal,
      ),
  });

  const flushMutation = useMutation({
    mutationFn: () =>
      saApi.post<{ claimed: number; sent: number; failed: number; mode: string }>(
        saPath,
        '/whatsapp/flush',
      ),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'wa-outbox'] });
      toast.success(
        `Flush selesai (${res.mode}): ${res.claimed} diambil, ${res.sent} terkirim, ${res.failed} gagal.`,
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memproses antrean outbox')),
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => saApi.post(saPath, `/whatsapp/outbox/${id}/retry`),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'wa-outbox'] });
      toast.success('Pesan dikembalikan ke antrean PENDING');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengulang pengiriman pesan')),
  });

  const rows = outboxQuery.data?.data ?? [];

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base">Antrean Outbox WhatsApp</CardTitle>
          <CardDescription>
            Worker otomatis memproses antrean tiap 1 menit dengan exponential backoff.
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={status}
            onValueChange={(v) => {
              setStatus(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Semua Status</SelectItem>
              <SelectItem value="PENDING">Menunggu</SelectItem>
              <SelectItem value="SENDING">Mengirim</SelectItem>
              <SelectItem value="SENT">Terkirim</SelectItem>
              <SelectItem value="FAILED">Gagal</SelectItem>
            </SelectContent>
          </Select>
          <Button
            className="bg-indigo-600 text-white hover:bg-indigo-700"
            disabled={flushMutation.isPending}
            onClick={() => flushMutation.mutate()}
          >
            <RefreshCw className={`size-4 ${flushMutation.isPending ? 'animate-spin' : ''}`} />
            Flush Sekarang
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {outboxQuery.isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : outboxQuery.isError ? (
          <SaErrorAlert
            message={errorText(outboxQuery.error, 'Gagal memuat antrean outbox WA')}
            onRetry={() => void outboxQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <SaEmptyState title="Antrean outbox WhatsApp kosong" />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Waktu</TableHead>
                  <TableHead>Tujuan & Sekolah</TableHead>
                  <TableHead>Template & Isi</TableHead>
                  <TableHead>Status & Percobaan</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="text-xs text-slate-500 tabular-nums">
                      {formatSaDateTime(row.createdAt)}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      <div className="font-mono text-xs font-semibold text-slate-800">
                        {row.phone}
                      </div>
                      <div className="text-xs text-slate-500">
                        {row.school?.name ?? 'Pesan Global / Uji'}
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs whitespace-normal">
                      {row.templateKey && (
                        <Badge variant="outline" className="mb-1 font-mono text-[10px]">
                          {row.templateKey}
                        </Badge>
                      )}
                      <p className="line-clamp-2 text-xs text-slate-600">{row.payloadText}</p>
                      {row.lastError && (
                        <p className="mt-1 text-[11px] text-rose-600">{row.lastError}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <SaStatusBadge status={row.status} />
                      <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        Percobaan {row.attempts}/{row.maxAttempts}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {row.status === 'FAILED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={retryMutation.isPending}
                          onClick={() => retryMutation.mutate(row.id)}
                        >
                          <RotateCcw className="size-3.5" />
                          Retry
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {outboxQuery.data && (
              <SaPagination
                page={outboxQuery.data.meta.page}
                pageSize={outboxQuery.data.meta.pageSize}
                total={outboxQuery.data.meta.total}
                onPageChange={setPage}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
