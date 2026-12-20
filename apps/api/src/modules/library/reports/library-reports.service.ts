import { BadRequestException, Injectable } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { schoolTimezone } from '../../../common/module-config/module-config.js';
import { addDays, parseYmd, startOfDayInZone, todayIn } from '../../../common/utils/dates.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { dec, moneyStr, ZERO } from '../../finance/shared/money.js';
import type { ListBooksQueryDto } from '../books/dto/library.dto.js';
import { LibraryBooksService } from '../books/library-books.service.js';

const NUM = '#,##0';

@Injectable()
export class LibraryReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly books: LibraryBooksService,
  ) {}

  async catalogExcel(access: Access, q: ListBooksQueryDto): Promise<Buffer> {
    const list = await this.books.list(access, { ...q, page: 1, pageSize: 50_000 });
    return buildWorkbookBuffer([
      {
        name: 'Katalog Buku',
        columns: [
          { header: 'Kode', key: 'code', width: 14 },
          { header: 'Judul', key: 'title', width: 40 },
          { header: 'Penulis', key: 'author', width: 24 },
          { header: 'Penerbit', key: 'publisher', width: 22 },
          { header: 'Tahun', key: 'year', width: 8 },
          { header: 'ISBN', key: 'isbn', width: 18 },
          { header: 'Kategori', key: 'category', width: 16 },
          { header: 'Rak', key: 'shelf', width: 10 },
          { header: 'Eksemplar', key: 'copies', width: 11 },
          { header: 'Dipinjam', key: 'borrowed', width: 10 },
          { header: 'Tersedia', key: 'available', width: 10 },
          { header: 'Status', key: 'status', width: 12 },
        ],
        rows: list.data.map((b) => ({
          code: b.code,
          title: b.title,
          author: b.author ?? '',
          publisher: b.publisher ?? '',
          year: b.publishYear ?? '',
          isbn: b.isbn ?? '',
          category: b.category ?? '',
          shelf: b.shelf ?? '',
          copies: b.copies,
          borrowed: b.borrowed,
          available: b.available,
          status: b.isActive ? 'Aktif' : 'Nonaktif',
        })),
      },
    ]);
  }

  async summary(access: Access, q: { from?: string; to?: string }) {
    const schoolId = access.schoolId;
    const [tz, school] = await Promise.all([
      schoolTimezone(this.prisma, schoolId),
      this.prisma.school.findUniqueOrThrow({ where: { id: schoolId }, select: { name: true } }),
    ]);
    const today = todayIn(tz);
    const to = q.to ?? today;
    const from = q.from ?? `${to.slice(0, 7)}-01`;
    if (from > to) throw new BadRequestException('Tanggal awal tidak boleh setelah tanggal akhir');
    const start = startOfDayInZone(from, tz);
    const end = startOfDayInZone(addDays(parseYmd(to), 1).toISOString().slice(0, 10), tz);
    const inPeriod = { gte: start, lt: end };

    const [borrowed, returned, lost, overdue, top, fines] = await Promise.all([
      this.prisma.libraryLoan.count({ where: { schoolId, borrowedAt: inPeriod } }),
      this.prisma.libraryLoan.count({
        where: { schoolId, status: 'RETURNED', returnedAt: inPeriod },
      }),
      this.prisma.libraryLoan.count({ where: { schoolId, status: 'LOST', returnedAt: inPeriod } }),
      this.prisma.libraryLoan.count({
        where: { schoolId, status: 'BORROWED', dueDate: { lt: parseYmd(today) } },
      }),
      this.prisma.libraryLoan.groupBy({
        by: ['bookId'],
        where: { schoolId, borrowedAt: inPeriod },
        _count: { _all: true },
        orderBy: { _count: { bookId: 'desc' } },
        take: 10,
      }),
      this.prisma.libraryLoan.findMany({
        where: { schoolId, returnedAt: inPeriod, fine: { gt: 0 } },
        select: {
          number: true,
          returnedAt: true,
          lateDays: true,
          fine: true,
          status: true,
          book: { select: { code: true, title: true } },
          student: { select: { nis: true, name: true } },
          teacher: { select: { nip: true, name: true } },
        },
        orderBy: [{ returnedAt: 'asc' }, { id: 'asc' }],
        take: 5000,
      }),
    ]);
    const bookRows = await this.prisma.libraryBook.findMany({
      where: { schoolId, id: { in: top.map((t) => t.bookId) } },
      select: { id: true, code: true, title: true },
    });
    const bookOf = new Map(bookRows.map((b) => [b.id, b]));
    const totalFine = fines.reduce((acc, f) => acc.add(dec(f.fine)), ZERO);
    return {
      school,
      period: { from, to },
      summary: {
        borrowed,
        returned,
        lost,
        overdueNow: overdue,
        fineCount: fines.length,
        totalFine: moneyStr(totalFine),
      },
      topBooks: top.map((t) => ({
        code: bookOf.get(t.bookId)?.code ?? '-',
        title: bookOf.get(t.bookId)?.title ?? '-',
        loans: t._count._all,
      })),
      fines: fines.map((f) => ({
        number: f.number,
        date: f.returnedAt ? f.returnedAt.toISOString() : null,
        borrower: f.student?.name ?? f.teacher?.name ?? '-',
        borrowerId: f.student?.nis ?? f.teacher?.nip ?? '',
        bookTitle: f.book.title,
        lateDays: f.lateDays,
        lost: f.status === 'LOST',
        fine: moneyStr(f.fine),
      })),
    };
  }

  async summaryExcel(access: Access, q: { from?: string; to?: string }): Promise<Buffer> {
    const s = await this.summary(access, q);
    return buildWorkbookBuffer([
      {
        name: 'Ringkasan',
        columns: [
          { header: 'Keterangan', key: 'k', width: 30 },
          { header: 'Nilai', key: 'v', width: 20 },
        ],
        rows: [
          { k: 'Periode', v: `${s.period.from} s.d. ${s.period.to}` },
          { k: 'Peminjaman baru', v: s.summary.borrowed },
          { k: 'Dikembalikan', v: s.summary.returned },
          { k: 'Hilang', v: s.summary.lost },
          { k: 'Terlambat (saat ini)', v: s.summary.overdueNow },
          { k: 'Jumlah denda', v: s.summary.fineCount },
          { k: 'Total denda (Rp)', v: Number(s.summary.totalFine) },
        ],
      },
      {
        name: 'Rekap Denda',
        columns: [
          { header: 'No. Pinjam', key: 'number', width: 18 },
          { header: 'Tanggal Kembali', key: 'date', width: 16 },
          { header: 'Peminjam', key: 'borrower', width: 26 },
          { header: 'NIS/NIP', key: 'id', width: 16 },
          { header: 'Judul Buku', key: 'book', width: 34 },
          { header: 'Terlambat (hari)', key: 'late', width: 16 },
          { header: 'Hilang', key: 'lost', width: 8 },
          { header: 'Denda (Rp)', key: 'fine', width: 14, numFmt: NUM },
        ],
        rows: s.fines.map((f) => ({
          number: f.number,
          date: f.date?.slice(0, 10) ?? '',
          borrower: f.borrower,
          id: f.borrowerId,
          book: f.bookTitle,
          late: f.lateDays,
          lost: f.lost ? 'Ya' : '',
          fine: Number(f.fine),
        })),
      },
      {
        name: 'Buku Terpopuler',
        columns: [
          { header: 'Kode', key: 'code', width: 14 },
          { header: 'Judul', key: 'title', width: 40 },
          { header: 'Jumlah Pinjam', key: 'loans', width: 14 },
        ],
        rows: s.topBooks,
      },
    ]);
  }
}
