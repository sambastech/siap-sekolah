import { useQuery } from '@tanstack/react-query';
import { BookOpen } from 'lucide-react';

import { Card } from '@/components/ui/card';
import { formatDate, formatRupiah } from '@/lib/format';

import { getPortalLibrary, type PortalLoan } from '../portal-modules-api';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalEmpty, PortalPageHeader } from '../components/portal-ui';
import { softCard } from '../styles';

function LoanList({ loans, empty }: { loans: PortalLoan[]; empty: string }) {
  if (loans.length === 0) return <PortalEmpty icon={BookOpen} title={empty} compact />;
  return (
    <Card size="sm" className={`${softCard} gap-0 py-0`}>
      <ul className="divide-y divide-border/50">
        {loans.map((l) => (
          <li key={l.id} className="flex items-start gap-3 px-4 py-3.5">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/8 text-primary">
              <BookOpen className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium">{l.book.title}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">
                Dipinjam {formatDate(l.borrowedAt)}
                {l.status === 'BORROWED'
                  ? ` · kembali paling lambat ${formatDate(l.dueDate)}`
                  : l.status === 'LOST'
                    ? ' · hilang'
                    : ` · dikembalikan ${formatDate(l.returnedAt)}`}
              </div>
              {Number(l.fine) > 0 && (
                <div className="mt-0.5 text-xs text-rose-600">
                  Denda {formatRupiah(l.fine)} ({l.lateDays} hari)
                </div>
              )}
            </div>
            {l.isOverdue && (
              <span className="shrink-0 rounded-full bg-rose-50 px-2 py-0.5 text-2xs font-medium text-rose-600">
                Terlambat
              </span>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Component() {
  const q = useQuery({ queryKey: ['portal', 'library'], queryFn: getPortalLibrary });
  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat data" />;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Perpustakaan"
        description="Buku yang sedang kamu pinjam dan riwayat peminjaman."
        backTo="/portal"
      />
      <section className="flex flex-col gap-3">
        <h2 className="px-1 text-sm font-semibold">
          Sedang dipinjam
          <span className="ml-1.5 font-normal text-muted-foreground">({q.data.active.length})</span>
        </h2>
        <LoanList loans={q.data.active} empty="Tidak ada buku yang sedang dipinjam." />
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="px-1 text-sm font-semibold">Riwayat</h2>
        <LoanList loans={q.data.history} empty="Belum ada riwayat peminjaman." />
      </section>
    </div>
  );
}
