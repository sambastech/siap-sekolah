import { Body, Controller, Get, Patch, Post, Put, Query, StreamableFile } from '@nestjs/common';
import { CurrentAccess } from '../../../common/decorators/current-access.decorator.js';
import { RequireModule } from '../../../common/decorators/require-module.decorator.js';
import { RequirePermission } from '../../../common/decorators/require-permission.decorator.js';
import { excelStream } from '../../../common/excel/excel.util.js';
import { readModuleConfig, writeModuleConfig } from '../../../common/module-config/module-config.js';
import { UuidParam } from '../../../common/pipes/uuid-param.pipe.js';
import { RateLimit } from '../../../common/rate-limit/rate-limit.decorator.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { Access } from '../../access/permissions/access.js';
import { AuditService } from '../../audit/logs/audit.service.js';
import {
  BookDto,
  CreateLoanDto,
  ListBooksQueryDto,
  ListLoansQueryDto,
  ReturnLoanDto,
  SearchBorrowersQueryDto,
} from './dto/library.dto.js';
import { LibraryBooksService } from './library-books.service.js';
import { libraryConfigSchema } from '../shared/library-config.js';
import { LibraryLoansService } from '../loans/library-loans.service.js';

@RequireModule('library')
@Controller('library')
export class LibraryController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly books: LibraryBooksService,
    private readonly loans: LibraryLoansService,
  ) {}

  @RequirePermission('library.report.read')
  @Get('dashboard')
  dashboard(@CurrentAccess() access: Access) {
    return this.loans.dashboard(access);
  }

  @RequirePermission('library.book.read')
  @Get('books')
  listBooks(@CurrentAccess() access: Access, @Query() q: ListBooksQueryDto) {
    return this.books.list(access, q);
  }

  @RequirePermission('library.book.manage')
  @Post('books')
  createBook(@CurrentAccess() access: Access, @Body() dto: BookDto) {
    return this.books.create(access, dto);
  }

  @RequirePermission('library.book.manage')
  @Patch('books/:id')
  updateBook(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: BookDto) {
    return this.books.update(access, id, dto);
  }

  @RequirePermission('library.loan.read')
  @Get('loans')
  listLoans(@CurrentAccess() access: Access, @Query() q: ListLoansQueryDto) {
    return this.loans.list(access, q);
  }

  @RequirePermission('library.report.export')
  @RateLimit({ limit: 20, ttlSeconds: 5 * 60, keyBy: 'user' })
  @Get('loans/export')
  async exportLoans(
    @CurrentAccess() access: Access,
    @Query() q: ListLoansQueryDto,
  ): Promise<StreamableFile> {
    return excelStream(await this.loans.export(access, q), 'peminjaman-buku.xlsx');
  }

  @RequirePermission('library.loan.manage')
  @Get('borrowers/search')
  searchBorrowers(@CurrentAccess() access: Access, @Query() q: SearchBorrowersQueryDto) {
    return this.loans.searchBorrowers(access, q.q ?? '', q.type);
  }

  @RequirePermission('library.loan.manage')
  @Post('loans')
  createLoan(@CurrentAccess() access: Access, @Body() dto: CreateLoanDto) {
    return this.loans.create(access, dto);
  }

  @RequirePermission('library.loan.manage')
  @Post('loans/:id/return')
  returnLoan(@CurrentAccess() access: Access, @UuidParam() id: string, @Body() dto: ReturnLoanDto) {
    return this.loans.return(access, id, dto);
  }

  @RequirePermission('library.loan.read')
  @Get('settings')
  settings(@CurrentAccess() access: Access) {
    return readModuleConfig(this.prisma, access.schoolId, 'library', libraryConfigSchema);
  }

  @RequirePermission('library.settings.manage')
  @Put('settings')
  updateSettings(@CurrentAccess() access: Access, @Body() body: unknown) {
    return writeModuleConfig(
      this.prisma,
      this.audit,
      access,
      'library',
      libraryConfigSchema,
      body,
      'perpustakaan',
    );
  }
}
