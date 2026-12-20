import { AlertCircle, BookPlus, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { StudentPicker, type PickedPerson } from '@/components/student-picker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatDate } from '@/lib/format';

import { searchBorrowers } from '../api';
import { useLoanColumns } from '../components/use-loan-columns';
import { useBooks, useCreateLoan, useLoans } from '../hooks';
import type { Borrower } from '../types';

type Picked = PickedPerson & { type: Borrower['type'] };

export function Component() {
  const [borrower, setBorrower] = useState<Picked | null>(null);
  const [bookTerm, setBookTerm] = useState('');
  const [bookId, setBookId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const debounced = useDebouncedValue(bookTerm.trim(), 300);
  const books = useBooks({ pageSize: 20, search: debounced || undefined, status: 'ACTIVE' });
  const create = useCreateLoan();
  const columns = useLoanColumns(true);
  const loans = useLoans({ pageSize: 20, status: 'BORROWED', search: borrower?.name }, !!borrower);
  const activeOfBorrower = (loans.data?.data ?? []).filter((l) => l.borrower.id === borrower?.id);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!borrower || !bookId) return;
    create.mutate(
      {
        bookId,
        borrowerType: borrower.type,
        studentId: borrower.type === 'STUDENT' ? borrower.id : undefined,
        teacherId: borrower.type === 'TEACHER' ? borrower.id : undefined,
        dueDate: dueDate || undefined,
      },
      {
        onSuccess: (loan) => {
          setBookId('');
          setBookTerm('');
          toast.success(`${loan.book.title} dipinjam sampai ${formatDate(loan.dueDate)}`);
        },
      },
    );
  };

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Sirkulasi"
        description="Pilih peminjam, lalu pilih buku yang dipinjam. Pengembalian ada di daftar di bawah."
      />
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="flex flex-col gap-5">
            {create.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{create.error.message}</AlertDescription>
              </Alert>
            )}
            <StudentPicker
              id="library-borrower"
              label="Cari peminjam"
              placeholder="Nama siswa/guru, NIS, atau NIP"
              queryKey={['library', 'borrowers']}
              search={async (q) =>
                (await searchBorrowers(q)).map((b) => ({
                  ...b,
                  extra: `${b.activeLoans} pinjaman aktif`,
                }))
              }
              value={borrower}
              onChange={(v) => setBorrower(v as Picked | null)}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="library-book-search">Cari buku</Label>
              <Input
                id="library-book-search"
                value={bookTerm}
                onChange={(e) => setBookTerm(e.target.value)}
                placeholder="Judul, kode, pengarang, atau ISBN"
              />
              <SearchableSelect
                id="library-book"
                value={bookId}
                onValueChange={setBookId}
                placeholder="Pilih buku"
                searchPlaceholder="Saring..."
                options={(books.data?.data ?? []).map((b) => ({
                  value: b.id,
                  label: `${b.title} (${b.code})`,
                  description:
                    b.available > 0
                      ? `Tersedia ${b.available}/${b.copies}`
                      : 'Sedang dipinjam semua',
                }))}
              />
            </div>
            <div className="flex flex-col gap-2 sm:max-w-xs">
              <Label htmlFor="library-due">Jatuh tempo (opsional)</Label>
              <Input
                id="library-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
              <span className="text-xs text-muted-foreground">
                Kosong = sesuai lama pinjam di pengaturan
              </span>
            </div>
            <Button type="submit" size="lg" disabled={!borrower || !bookId || create.isPending}>
              {create.isPending ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <BookPlus className="size-4" aria-hidden="true" />
              )}
              Pinjamkan
            </Button>
          </form>
        </CardContent>
      </Card>
      {borrower && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pinjaman aktif {borrower.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable
              data={activeOfBorrower}
              columns={columns}
              getRowId={(l) => l.id}
              isLoading={loans.isLoading}
              emptyMessage="Tidak ada pinjaman aktif."
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
}
