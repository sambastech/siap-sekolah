import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { paginated, toPrismaPage } from '../../../common/pagination/pagination.js';
import type { LibraryBook, Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import type { BookDto, ListBooksQueryDto } from './dto/library.dto.js';

export type BookView = LibraryBook & { borrowed: number; available: number };

@Injectable()
export class LibraryBooksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async withAvailability(schoolId: string, rows: LibraryBook[]): Promise<BookView[]> {
    if (rows.length === 0) return [];
    const groups = await this.prisma.libraryLoan.groupBy({
      by: ['bookId'],
      where: { schoolId, status: 'BORROWED', bookId: { in: rows.map((r) => r.id) } },
      _count: { _all: true },
    });
    const borrowed = new Map(groups.map((g) => [g.bookId, g._count._all]));
    return rows.map((r) => {
      const b = borrowed.get(r.id) ?? 0;
      return { ...r, borrowed: b, available: Math.max(0, r.copies - b) };
    });
  }

  async list(access: Access, q: ListBooksQueryDto) {
    const search = q.search?.trim();
    const where: Prisma.LibraryBookWhereInput = {
      schoolId: access.schoolId,
      ...(q.status === 'INACTIVE'
        ? { isActive: false }
        : q.status === 'ALL'
          ? {}
          : { isActive: true }),
      ...(q.category ? { category: q.category } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { code: { contains: search, mode: 'insensitive' } },
              { author: { contains: search, mode: 'insensitive' } },
              { isbn: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    const [rows, total, categories] = await Promise.all([
      this.prisma.libraryBook.findMany({
        where,
        orderBy: [{ title: 'asc' }, { id: 'asc' }],
        ...toPrismaPage(q),
      }),
      this.prisma.libraryBook.count({ where }),
      this.prisma.libraryBook.findMany({
        where: { schoolId: access.schoolId, category: { not: null } },
        distinct: ['category'],
        select: { category: true },
        orderBy: { category: 'asc' },
      }),
    ]);
    const views = await this.withAvailability(access.schoolId, rows);
    return {
      ...paginated(views, total, q),
      categories: categories.map((c) => c.category).filter((c): c is string => !!c),
    };
  }

  private data(dto: BookDto) {
    return {
      code: dto.code,
      title: dto.title,
      author: dto.author || null,
      publisher: dto.publisher || null,
      publishYear: dto.publishYear ?? null,
      isbn: dto.isbn || null,
      category: dto.category || null,
      shelf: dto.shelf || null,
      copies: dto.copies,
    };
  }

  async create(access: Access, dto: BookDto) {
    return this.prisma.$transaction(async (tx) => {
      const dup = await tx.libraryBook.findUnique({
        where: { schoolId_code: { schoolId: access.schoolId, code: dto.code } },
        select: { id: true },
      });
      if (dup) throw new ConflictException(`Kode buku ${dto.code} sudah dipakai`);
      const row = await tx.libraryBook.create({
        data: { schoolId: access.schoolId, ...this.data(dto), isActive: dto.isActive ?? true },
      });
      await this.audit.logAccess(tx, access, {
        action: 'library.book.create',
        entity: 'library_book',
        entityId: row.id,
        after: row,
      });
      return row;
    });
  }

  async update(access: Access, id: string, dto: BookDto) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM library_books WHERE id = ${id}::uuid FOR UPDATE`;
      const before = await tx.libraryBook.findFirst({ where: { id, schoolId: access.schoolId } });
      if (!before) throw new NotFoundException('Buku tidak ditemukan');
      if (dto.code !== before.code) {
        const dup = await tx.libraryBook.findUnique({
          where: { schoolId_code: { schoolId: access.schoolId, code: dto.code } },
          select: { id: true },
        });
        if (dup) throw new ConflictException(`Kode buku ${dto.code} sudah dipakai`);
      }
      const borrowed = await tx.libraryLoan.count({
        where: { schoolId: access.schoolId, bookId: id, status: 'BORROWED' },
      });
      if (dto.copies < borrowed) {
        throw new BadRequestException(
          `Jumlah eksemplar tidak boleh kurang dari yang sedang dipinjam (${borrowed})`,
        );
      }
      const row = await tx.libraryBook.update({
        where: { id },
        data: { ...this.data(dto), ...(dto.isActive !== undefined && { isActive: dto.isActive }) },
      });
      await this.audit.logAccess(tx, access, {
        action: 'library.book.update',
        entity: 'library_book',
        entityId: id,
        before,
        after: row,
      });
      return row;
    });
  }
}
