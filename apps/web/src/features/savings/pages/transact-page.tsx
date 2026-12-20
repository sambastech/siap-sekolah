import {
  AlertCircle,
  ArrowDownCircle,
  ArrowUpCircle,
  Loader2,
  Printer,
  Search,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatRupiah } from '@/lib/format';
import { cn } from 'cn';

import {
  useCreateSavingsTransaction,
  useSavingsAccount,
  useSavingsAccounts,
  useSavingsSettings,
} from '../hooks';
import { printSavingsReceipt } from '../print-savings-receipt';
import {
  METHOD_LABELS,
  TYPE_LABELS,
  type SavingsMethod,
  type SavingsTransaction,
  type SavingsTransactionType,
} from '../types';

const MONEY_RE = /^\d{1,12}(\.\d{1,2})?$/;

export function Component() {
  const { data: me } = useMe();
  const [params, setParams] = useSearchParams();
  const studentId = params.get('student') ?? undefined;
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim(), 300);
  const results = useSavingsAccounts({ search: debounced, pageSize: 8 }, debounced.length >= 2);
  const selected = useSavingsAccount(studentId);
  const settings = useSavingsSettings();
  const createMut = useCreateSavingsTransaction();

  const [type, setType] = useState<SavingsTransactionType>('DEPOSIT');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<SavingsMethod>('CASH');
  const [note, setNote] = useState('');
  const [last, setLast] = useState<SavingsTransaction | null>(null);

  const methods = settings.data?.methods ?? ['CASH', 'TRANSFER'];
  const effectiveMethod = methods.includes(method) ? method : methods[0];
  const withdrawalClosed = settings.data?.withdrawalEnabled === false;
  const amountValid = MONEY_RE.test(amount.trim());

  const pick = (id: string) => {
    setParams({ student: id }, { replace: true });
    setSearch('');
    setLast(null);
    createMut.reset();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !amountValid) return;
    createMut.mutate(
      {
        studentId,
        type,
        amount: amount.trim(),
        method: effectiveMethod,
        note: note.trim() || undefined,
      },
      {
        onSuccess: (tx) => {
          setLast(tx);
          setAmount('');
          setNote('');
          toast.success(`${TYPE_LABELS[tx.type]} ${formatRupiah(tx.amount)} tersimpan`);
        },
      },
    );
  };

  const student = selected.data;

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Setor & tarik tabungan"
        description="Cari siswa, masukkan nominal, lalu simpan. Bukti bisa dicetak setelahnya."
      />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <Label htmlFor="savings-student-search">Cari siswa</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="savings-student-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Nama, NIS, atau NISN (min. 2 huruf)"
              className="h-11 pl-9"
              autoComplete="off"
            />
          </div>
          {debounced.length >= 2 && (
            <ul className="flex flex-col divide-y rounded-lg border">
              {results.isLoading && (
                <li className="p-3 text-sm text-muted-foreground">Mencari...</li>
              )}
              {results.data?.data.length === 0 && (
                <li className="p-3 text-sm text-muted-foreground">Siswa tidak ditemukan.</li>
              )}
              {results.data?.data.map((s) => (
                <li key={s.studentId}>
                  <button
                    type="button"
                    onClick={() => pick(s.studentId)}
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-muted"
                  >
                    <span>
                      <span className="block font-medium">{s.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {s.nis}
                        {s.classroomName ? ` · ${s.classroomName}` : ''}
                      </span>
                    </span>
                    <span className="text-sm font-semibold tabular-nums">
                      {s.account ? formatRupiah(s.account.balance) : 'Belum ada'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {studentId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-baseline justify-between gap-2 text-base">
              <span>
                {student?.name ?? 'Memuat...'}
                {student && (
                  <span className="ml-2 text-sm font-normal text-muted-foreground">
                    {student.nis}
                    {student.classroomName ? ` · ${student.classroomName}` : ''}
                  </span>
                )}
              </span>
              <Link
                to={`/savings/accounts/${studentId}`}
                className="text-sm font-normal text-primary hover:underline"
              >
                Riwayat
              </Link>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-5">
            <div className="rounded-xl bg-emerald-50 p-4 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
              <div className="text-xs">Saldo saat ini</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums">
                {student?.account ? formatRupiah(student.account.balance) : formatRupiah(0)}
              </div>
              {student?.account?.status === 'CLOSED' && (
                <div className="mt-1 text-xs">Rekening ditutup — setoran akan membukanya lagi.</div>
              )}
            </div>

            <form onSubmit={submit} className="flex flex-col gap-4">
              {createMut.error && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertDescription>{createMut.error.message}</AlertDescription>
                </Alert>
              )}
              <div
                className="grid grid-cols-2 gap-2"
                role="radiogroup"
                aria-label="Jenis transaksi"
              >
                {(['DEPOSIT', 'WITHDRAWAL'] as const).map((t) => {
                  const Icon = t === 'DEPOSIT' ? ArrowDownCircle : ArrowUpCircle;
                  const disabled = t === 'WITHDRAWAL' && withdrawalClosed;
                  return (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={type === t}
                      disabled={disabled}
                      onClick={() => setType(t)}
                      className={cn(
                        'flex min-h-12 items-center justify-center gap-2 rounded-lg border text-sm font-medium transition-colors disabled:opacity-50',
                        type === t &&
                          (t === 'DEPOSIT'
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : 'border-rose-600 bg-rose-600 text-white'),
                      )}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {TYPE_LABELS[t]}
                    </button>
                  );
                })}
              </div>
              {withdrawalClosed && (
                <p className="text-xs text-muted-foreground">Penarikan sedang ditutup sekolah.</p>
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="savings-amount">Nominal (Rp)</Label>
                <Input
                  id="savings-amount"
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))}
                  placeholder="Contoh: 10000"
                  className="h-12 text-lg tabular-nums"
                  aria-invalid={amount !== '' && !amountValid}
                />
                {amountValid && (
                  <span className="text-xs text-muted-foreground">{formatRupiah(amount)}</span>
                )}
              </div>
              {methods.length > 1 && (
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">Metode</span>
                  <div className="flex gap-2">
                    {methods.map((m) => (
                      <Button
                        key={m}
                        type="button"
                        variant={effectiveMethod === m ? 'default' : 'outline'}
                        onClick={() => setMethod(m)}
                      >
                        {METHOD_LABELS[m]}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="savings-note">Catatan (opsional)</Label>
                <Textarea
                  id="savings-note"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  maxLength={300}
                />
              </div>
              <Button
                type="submit"
                size="lg"
                disabled={!amountValid || createMut.isPending || !student}
              >
                {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Simpan {TYPE_LABELS[type].toLowerCase()}
              </Button>
            </form>

            {last && me && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed p-3 text-sm">
                <span>
                  {last.number} · {TYPE_LABELS[last.type]} {formatRupiah(last.amount)} · saldo{' '}
                  {formatRupiah(last.balanceAfter)}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => printSavingsReceipt(last, me.school)}
                >
                  <Printer className="size-4" aria-hidden="true" />
                  Cetak bukti
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
