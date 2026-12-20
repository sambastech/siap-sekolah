import { Module } from '@nestjs/common';
import { NumberSequencesModule } from '../finance/sequences/number-sequences.module.js';
import { LibraryController } from './books/library.controller.js';
import { LibraryBooksImportService } from './books/library-books-import.service.js';
import { LibraryFilesController } from './books/library-files.controller.js';
import { LibraryBooksService } from './books/library-books.service.js';
import { LibraryLoansService } from './loans/library-loans.service.js';
import { LibraryReportsService } from './reports/library-reports.service.js';

@Module({
  imports: [NumberSequencesModule],
  controllers: [LibraryController, LibraryFilesController],
  providers: [
    LibraryBooksService,
    LibraryLoansService,
    LibraryBooksImportService,
    LibraryReportsService,
  ],
  exports: [LibraryLoansService],
})
export class LibraryModule {}
