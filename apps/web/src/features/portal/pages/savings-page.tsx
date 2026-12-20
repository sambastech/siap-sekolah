import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowDownLeft, ArrowUpRight, PiggyBank, Printer } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { printSavingsStatement } from '@/features/savings/print-savings-statement';
import type { SavingsStatement } from '@/features/savings/statement';
import { api } from '@/lib/api';

import { formatRupiah, getPortalSavings, portalKeys } from '../api';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard, softHero } from '../styles';

export function Component() {
  const [page, setPage] = useState(1);
  const [printing, setPrinting] = useState(false);
  const q = useQuery({
    queryKey: portalKeys.savings(page),
    queryFn: () => getPortalSavings(page),
    placeholderData: keepPreviousData,
  });

  if (q.isLoading) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-10 w-full rounded-lg" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }
  if (q.error || !q.data) {
    return (
      <Alert variant="destructive">
        <AlertCircle aria-hidden="true" />
        <AlertDescription>{q.error?.message ?? 'Gagal memuat tabungan'}</AlertDescription>
      </Alert>
    );
  }

  const { account, transactions } = q.data;
  const printBook = async () => {
    setPrinting(true);
    try {
      const data = await api.get<SavingsStatement>('/portal/savings/statement');
      printSavingsStatement(data, data.school);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat buku tabungan');
    } finally {
      setPrinting(false);
    }
  };
  const totalPages = Math.max(1, Math.ceil(transactions.meta.total / transactions.meta.pageSize));

  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader title="Tabungan" description="Saldo dan riwayat transaksi tabunganmu." />

      <section className={`${softHero} p-5 md:p-6`}>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="flex size-8 items-center justify-center rounded-xl bg-background text-primary shadow-xs">
            <PiggyBank className="size-4" aria-hidden="true" />
          </span>
          Saldo tabungan
        </div>
        <div className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
          {formatRupiah(account?.balance ?? '0')}
        </div>
        {!account && (
          <p className="mt-2 text-xs text-muted-foreground">
            Belum ada tabungan. Setoran dilakukan melalui petugas sekolah.
          </p>
        )}
        {account?.status === 'CLOSED' && (
          <p className="mt-2 text-xs text-muted-foreground">Rekening tabungan sudah ditutup.</p>
        )}
        {account && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            disabled={printing}
            onClick={() => void printBook()}
          >
            <Printer className="size-4" aria-hidden="true" />
            {printing ? 'Menyiapkan...' : 'Cetak buku tabungan'}
          </Button>
        )}
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="savings-history">
        <h2 id="savings-history" className="px-1 text-sm font-semibold text-foreground/90">
          Riwayat tabungan
        </h2>
        {transactions.data.length === 0 ? (
          <PortalEmpty
            icon={PiggyBank}
            title="Belum ada transaksi"
            description="Setoran dan penarikan akan tercatat di sini."
            compact
          />
        ) : (
          <Card size="sm" className={`${softCard} gap-0 py-0`}>
            <ul className="divide-y divide-border/50">
              {transactions.data.map((t) => {
                const deposit = t.type === 'DEPOSIT';
                const Icon = deposit ? ArrowDownLeft : ArrowUpRight;
                return (
                  <li
                    key={t.id}
                    className={`flex items-center gap-3 px-4 py-3 ${t.status === 'VOID' ? 'opacity-60' : ''}`}
                  >
                    <span
                      className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${deposit ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium">{deposit ? 'Setoran' : 'Penarikan'}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(t.occurredAt).toLocaleDateString('id-ID', {
                          dateStyle: 'medium',
                        })}{' '}
                        · {t.number}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-semibold tabular-nums ${t.status === 'VOID' ? 'line-through' : deposit ? 'text-emerald-600' : 'text-rose-600'}`}
                      >
                        {deposit ? '+' : '−'}
                        {formatRupiah(t.amount)}
                      </div>
                      {t.status === 'VOID' ? (
                        <Badge variant="outline" className="text-2xs">
                          Dibatalkan
                        </Badge>
                      ) : (
                        <div className="text-2xs text-muted-foreground tabular-nums">
                          Saldo {formatRupiah(t.balanceAfter)}
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              className="min-h-11"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
            >
              Sebelumnya
            </Button>
            <span className="text-sm text-muted-foreground tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              className="min-h-11"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Berikutnya
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
