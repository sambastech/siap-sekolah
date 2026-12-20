import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { buildWorkbookBuffer } from '../../../common/excel/excel.util.js';
import { readModuleConfig, schoolTimezone } from '../../../common/module-config/module-config.js';
import { paginated, toPrismaPage, type Paginated } from '../../../common/pagination/pagination.js';
import { activeClassSelect } from '../../../common/scope/student-scope.js';
import {
  addDays,
  parseYmd,
  startOfDayInZone,
  todayIn,
  ymd,
  ymdInZone,
} from '../../../common/utils/dates.js';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import { dec, moneyStr, round2, ZERO } from '../../finance/shared/money.js';
import {
  formatSequenceNumber,
  NumberSequenceService,
} from '../../finance/sequences/number-sequence.service.js';
import type { CreateLoanDto, ListLoansQueryDto, ReturnLoanDto } from '../books/dto/library.dto.js';
import { libraryConfigSchema } from '../shared/library-config.js';

const include = {
  book: { select: { id: true, code: true, title: true } },
  student: { select: { id: true, name: true, nis: true } },
  teacher: { select: { id: true, name: true, nip: true } },
} satisfies Prisma.LibraryLoanInclude;

type Row = Prisma.LibraryLoanGetPayload<{ include: typeof include }>;

export interface LoanView {
  id: string;
  number: string;
  book: { id: string; code: string; title: string };
  borrowerType: 'STUDENT' | 'TEACHER';
  borrower: { id: string; name: string; identifier: string | null };
  borrowedAt: string;
  dueDate: string;
  returnedAt: string | null;
  status: 'BORROWED' | 'RETURNED' | 'LOST';
  isOverdue: boolean;
  lateDays: number;
  fine: string;
  note: string | null;
}

function toView(r: Row, today: string): LoanView {
  const due = ymd(r.dueDate);
  const borrower =
    r.borrowerType === 'STUDENT'
      ? { id: r.student!.id, name: r.student!.name, identifier: r.student!.nis }
      : { id: r.teacher!.id, name: r.teacher!.name, identifier: r.teacher!.nip };
  return {
    id: r.id,
    number: r.number,
    book: r.book,
    borrowerType: r.borrowerType,
    borrower,
    borrowedAt: r.borrowedAt.toISOString(),
    dueDate: due,
    returnedAt: r.returnedAt?.toISOString() ?? null,
    status: r.status,
    isOverdue: r.status === 'BORROWED' && due < today,
    lateDays: r.lateDays,
    fine: moneyStr(r.fine),
    note: r.note,
  };
}

function daysBetween(fromYmd: string, toYmd: string): number {
  return Math.round((parseYmd(toYmd).getTime() - parseYmd(fromYmd).getTime()) / 86_400_000);
}

@Injectable()
export class LibraryLoansService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly sequences: NumberSequenceService,
  ) {}

  private config(schoolId: string) {
    return readModuleConfig(this.prisma, schoolId, 'library', libraryConfigSchema);
  }

  private where(access: Access, q: ListLoansQueryDto, today: string, tz: string) {
    const search = q.search?.trim();
    const where: Prisma.LibraryLoanWhereInput = {
      schoolId: access.schoolId,
      ...(q.borrowerType ? { borrowerType: q.borrowerType } : {}),
      ...(q.bookId ? { bookId: q.bookId } : {}),
      ...(q.status === 'OVERDUE'
        ? { status: 'BORROWED', dueDate: { lt: parseYmd(today) } }
        : q.status && q.status !== 'ALL'
          ? { status: q.status }
          : {}),
      ...(search
        ? {
            OR: [
              { number: { contains: search, mode: 'insensitive' } },
              { book: { title: { contains: search, mode: 'insensitive' } } },
              { book: { code: { contains: search, mode: 'insensitive' } } },
              { student: { name: { contains: search, mode: 'insensitive' } } },
              { student: { nis: { contains: search, mode: 'insensitive' } } },
              { teacher: { name: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(q.from || q.to
        ? {
            borrowedAt: {
              ...(q.from ? { gte: startOfDayInZone(q.from, tz) } : {}),
              ...(q.to ? { lt: addDays(startOfDayInZone(q.to, tz), 1) } : {}),
            },
          }
        : {}),
    };
    return where;
  }

  private async today(schoolId: string) {
    const tz = await schoolTimezone(this.prisma, schoolId);
    return { tz, today: todayIn(tz) };
  }

  async list(access: Access, q: ListLoansQueryDto): Promise<Paginated<LoanView>> {
    const { tz, today } = await this.today(access.schoolId);
    const where = this.where(access, q, today, tz);
    const [rows, total] = await Promise.all([
      this.prisma.libraryLoan.findMany({
        where,
        include,
        orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.libraryLoan.count({ where }),
    ]);
    return paginated(
      rows.map((r) => toView(r, today)),
      total,
      q,
    );
  }

  async create(access: Access, dto: CreateLoanDto): Promise<LoanView> {
    const schoolId = access.schoolId;
    const [config, { tz, today }] = await Promise.all([
      this.config(schoolId),
      this.today(schoolId),
    ]);
    const dueDate = dto.dueDate ?? ymd(addDays(parseYmd(today), config.loanDays));
    if (dueDate < today) throw new BadRequestException('Jatuh tempo tidak boleh sebelum hari ini');

    const row = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ copies: number; is_active: boolean }[]>`
        SELECT copies, is_active FROM library_books
        WHERE id = ${dto.bookId}::uuid AND school_id = ${schoolId}::uuid FOR UPDATE`;
      const book = locked[0];
      if (!book) throw new NotFoundException('Buku tidak ditemukan');
      if (!book.is_active) throw new BadRequestException('Buku sudah tidak aktif');

      let borrowerWhere: Prisma.LibraryLoanWhereInput;
      if (dto.borrowerType === 'STUDENT') {
        const student = await tx.student.findFirst({
          where: { id: dto.studentId, schoolId },
          select: { id: true, status: true },
        });
        if (!student) throw new NotFoundException('Siswa tidak ditemukan');
        if (student.status !== 'ACTIVE') {
          throw new BadRequestException('Peminjaman hanya untuk siswa aktif');
        }
        await tx.$queryRaw`SELECT id FROM students WHERE id = ${student.id}::uuid FOR UPDATE`;
        borrowerWhere = { studentId: student.id };
      } else {
        const teacher = await tx.teacher.findFirst({
          where: { id: dto.teacherId, schoolId },
          select: { id: true, status: true },
        });
        if (!teacher) throw new NotFoundException('Guru/pegawai tidak ditemukan');
        if (teacher.status !== 'ACTIVE') {
          throw new BadRequestException('Peminjaman hanya untuk pegawai aktif');
        }
        await tx.$queryRaw`SELECT id FROM teachers WHERE id = ${teacher.id}::uuid FOR UPDATE`;
        borrowerWhere = { teacherId: teacher.id };
      }

      const [borrowed, activeOfBorrower, sameBook] = await Promise.all([
        tx.libraryLoan.count({ where: { schoolId, bookId: dto.bookId, status: 'BORROWED' } }),
        tx.libraryLoan.count({ where: { schoolId, status: 'BORROWED', ...borrowerWhere } }),
        tx.libraryLoan.count({
          where: { schoolId, status: 'BORROWED', bookId: dto.bookId, ...borrowerWhere },
        }),
      ]);
      if (borrowed >= book.copies) {
        throw new BadRequestException({
          code: 'BOOK_UNAVAILABLE',
          message: 'Semua eksemplar buku ini sedang dipinjam',
        });
      }
      if (sameBook > 0) {
        throw new BadRequestException('Peminjam masih meminjam buku yang sama');
      }
      if (activeOfBorrower >= config.maxActiveLoans) {
        throw new BadRequestException({
          code: 'LOAN_LIMIT',
          message: `Peminjam sudah meminjam ${activeOfBorrower} buku (batas ${config.maxActiveLoans})`,
        });
      }

      const now = new Date();
      const local = ymdInZone(now, tz);
      const seq = await this.sequences.next(tx, schoolId, 'library', local.slice(0, 7));
      const number = formatSequenceNumber(config.numberFormat, {
        year: Number(local.slice(0, 4)),
        month: Number(local.slice(5, 7)),
        seq,
      });
      const created = await tx.libraryLoan.create({
        data: {
          schoolId,
          number,
          bookId: dto.bookId,
          borrowerType: dto.borrowerType,
          studentId: dto.borrowerType === 'STUDENT' ? dto.studentId! : null,
          teacherId: dto.borrowerType === 'TEACHER' ? dto.teacherId! : null,
          borrowedAt: now,
          dueDate: parseYmd(dueDate),
          note: dto.note || null,
          recordedById: access.userId,
        },
        include,
      });
      await this.audit.logAccess(tx, access, {
        action: 'library.loan.create',
        entity: 'library_loan',
        entityId: created.id,
        after: { number, bookId: dto.bookId, borrowerType: dto.borrowerType, dueDate },
      });
      return created;
    });
    return toView(row, today);
  }

  async return(access: Access, id: string, dto: ReturnLoanDto): Promise<LoanView> {
    const schoolId = access.schoolId;
    const [config, { today }] = await Promise.all([this.config(schoolId), this.today(schoolId)]);
    const row = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<{ id: string }[]>`
        SELECT id::text FROM library_loans
        WHERE id = ${id}::uuid AND school_id = ${schoolId}::uuid FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException('Peminjaman tidak ditemukan');
      const loan = await tx.libraryLoan.findUniqueOrThrow({ where: { id } });
      if (loan.status !== 'BORROWED') throw new BadRequestException('Buku sudah dikembalikan');
      const lateDays = Math.max(0, daysBetween(ymd(loan.dueDate), today));
      const fine = round2(dec(config.finePerDay).mul(lateDays));
      const updated = await tx.libraryLoan.update({
        where: { id },
        data: {
          status: dto.lost ? 'LOST' : 'RETURNED',
          returnedAt: new Date(),
          returnedById: access.userId,
          lateDays,
          fine,
          ...(dto.note ? { note: loan.note ? `${loan.note}\n${dto.note}` : dto.note } : {}),
        },
        include,
      });
      if (dto.lost) {
        await tx.$executeRaw`
          UPDATE library_books SET copies = GREATEST(copies - 1, 0), updated_at = NOW()
          WHERE id = ${loan.bookId}::uuid AND school_id = ${schoolId}::uuid`;
      }
      await this.audit.logAccess(tx, access, {
        action: dto.lost ? 'library.loan.lost' : 'library.loan.return',
        entity: 'library_loan',
        entityId: id,
        before: { status: 'BORROWED' },
        after: { status: updated.status, lateDays, fine: moneyStr(fine) },
      });
      return updated;
    });
    return toView(row, today);
  }

  async searchBorrowers(access: Access, term: string, type?: 'STUDENT' | 'TEACHER') {
    const q = term.trim();
    if (q.length < 2) return [];
    const schoolId = access.schoolId;
    const [students, teachers] = await Promise.all([
      type === 'TEACHER'
        ? []
        : this.prisma.student.findMany({
            where: {
              schoolId,
              status: 'ACTIVE',
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { nis: { contains: q, mode: 'insensitive' } },
                { nisn: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: { id: true, name: true, nis: true, enrollments: activeClassSelect },
            orderBy: { name: 'asc' },
            take: 8,
          }),
      type === 'STUDENT'
        ? []
        : this.prisma.teacher.findMany({
            where: {
              schoolId,
              status: 'ACTIVE',
              OR: [
                { name: { contains: q, mode: 'insensitive' } },
                { nip: { contains: q, mode: 'insensitive' } },
              ],
            },
            select: { id: true, name: true, nip: true },
            orderBy: { name: 'asc' },
            take: 5,
          }),
    ]);
    const ids = [...students.map((s) => s.id), ...teachers.map((t) => t.id)];
    const active = await this.prisma.libraryLoan.findMany({
      where: {
        schoolId,
        status: 'BORROWED',
        OR: [{ studentId: { in: ids } }, { teacherId: { in: ids } }],
      },
      select: { studentId: true, teacherId: true },
    });
    const count = (id: string) =>
      active.filter((a) => a.studentId === id || a.teacherId === id).length;
    return [
      ...students.map((s) => ({
        id: s.id,
        type: 'STUDENT' as const,
        name: s.name,
        nis: s.nis,
        classroomName: s.enrollments[0]?.classroom.name ?? null,
        activeLoans: count(s.id),
      })),
      ...teachers.map((t) => ({
        id: t.id,
        type: 'TEACHER' as const,
        name: t.name,
        nis: t.nip,
        classroomName: 'Guru/Pegawai',
        activeLoans: count(t.id),
      })),
    ];
  }

  async dashboard(access: Access) {
    const schoolId = access.schoolId;
    const { tz, today } = await this.today(schoolId);
    const dayStart = startOfDayInZone(today, tz);
    const monthStart = startOfDayInZone(`${today.slice(0, 7)}-01`, tz);
    const [books, copies, borrowed, overdue, borrowedToday, returnedToday, fines, overdueRows] =
      await Promise.all([
        this.prisma.libraryBook.count({ where: { schoolId, isActive: true } }),
        this.prisma.libraryBook.aggregate({
          where: { schoolId, isActive: true },
          _sum: { copies: true },
        }),
        this.prisma.libraryLoan.count({ where: { schoolId, status: 'BORROWED' } }),
        this.prisma.libraryLoan.count({
          where: { schoolId, status: 'BORROWED', dueDate: { lt: parseYmd(today) } },
        }),
        this.prisma.libraryLoan.count({ where: { schoolId, borrowedAt: { gte: dayStart } } }),
        this.prisma.libraryLoan.count({ where: { schoolId, returnedAt: { gte: dayStart } } }),
        this.prisma.libraryLoan.aggregate({
          where: { schoolId, returnedAt: { gte: monthStart } },
          _sum: { fine: true },
        }),
        this.prisma.libraryLoan.findMany({
          where: { schoolId, status: 'BORROWED', dueDate: { lt: parseYmd(today) } },
          include,
          orderBy: [{ dueDate: 'asc' }, { id: 'asc' }],
          take: 10,
        }),
      ]);
    return {
      today,
      books,
      copies: copies._sum.copies ?? 0,
      borrowed,
      overdue,
      borrowedToday,
      returnedToday,
      finesThisMonth: moneyStr(fines._sum.fine ?? ZERO),
      overdueLoans: overdueRows.map((r) => toView(r, today)),
    };
  }

  async export(access: Access, q: ListLoansQueryDto): Promise<Buffer> {
    const { tz, today } = await this.today(access.schoolId);
    const rows = await this.prisma.libraryLoan.findMany({
      where: this.where(access, q, today, tz),
      include,
      orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
      take: 50_000,
    });
    const fmt = new Intl.DateTimeFormat('id-ID', { timeZone: tz, dateStyle: 'medium' });
    const STATUS: Record<string, string> = {
      BORROWED: 'Dipinjam',
      RETURNED: 'Dikembalikan',
      LOST: 'Hilang',
    };
    return buildWorkbookBuffer([
      {
        name: 'Peminjaman',
        columns: [
          { header: 'Nomor', key: 'number', width: 22 },
          { header: 'Tanggal pinjam', key: 'borrowedAt', width: 16 },
          { header: 'Jatuh tempo', key: 'dueDate', width: 14 },
          { header: 'Kode buku', key: 'code' },
          { header: 'Judul', key: 'title', width: 36 },
          { header: 'Peminjam', key: 'borrower', width: 28 },
          { header: 'NIS/NIP', key: 'identifier', width: 18 },
          { header: 'Status', key: 'status' },
          { header: 'Tanggal kembali', key: 'returnedAt', width: 16 },
          { header: 'Terlambat (hari)', key: 'lateDays', width: 14 },
          { header: 'Denda', key: 'fine', numFmt: '#,##0' },
        ],
        rows: rows.map((r) => {
          const v = toView(r, today);
          return {
            number: v.number,
            borrowedAt: fmt.format(r.borrowedAt),
            dueDate: v.dueDate,
            code: v.book.code,
            title: v.book.title,
            borrower: v.borrower.name,
            identifier: v.borrower.identifier,
            status: v.isOverdue ? 'Terlambat' : STATUS[v.status],
            returnedAt: r.returnedAt ? fmt.format(r.returnedAt) : '',
            lateDays: v.lateDays,
            fine: Number(v.fine),
          };
        }),
      },
    ]);
  }

  async portal(schoolId: string, studentId: string) {
    const { today } = await this.today(schoolId);
    const rows = await this.prisma.libraryLoan.findMany({
      where: { schoolId, studentId },
      include,
      orderBy: [{ borrowedAt: 'desc' }, { id: 'desc' }],
      take: 50,
    });
    const views = rows.map((r) => toView(r, today));
    return {
      active: views.filter((v) => v.status === 'BORROWED'),
      history: views.filter((v) => v.status !== 'BORROWED'),
    };
  }
}
