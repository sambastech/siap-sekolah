import { api, apiDownload, type Paginated } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import type { Book, Borrower, LibraryConfig, LibraryDashboard, Loan } from './types';

export type BooksParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  category?: string;
  status?: string;
};

export type LoansParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: string;
  borrowerType?: string;
  from?: string;
  to?: string;
};

export const getDashboard = () => api.get<LibraryDashboard>('/library/dashboard');

export const listBooks = (p: BooksParams) =>
  api.get<Paginated<Book> & { categories: string[] }>(`/library/books${toQuery(p)}`);

export const saveBook = (id: string | undefined, body: Record<string, unknown>) =>
  id ? api.patch<Book>(`/library/books/${id}`, body) : api.post<Book>('/library/books', body);

export const listLoans = (p: LoansParams) =>
  api.get<Paginated<Loan>>(`/library/loans${toQuery(p)}`);

export const createLoan = (body: Record<string, unknown>) => api.post<Loan>('/library/loans', body);

export const returnLoan = (id: string, body: { lost?: boolean; note?: string }) =>
  api.post<Loan>(`/library/loans/${id}/return`, body);

export const searchBorrowers = (q: string) =>
  api.get<Borrower[]>(`/library/borrowers/search${toQuery({ q })}`);

export const exportLoans = (p: LoansParams) =>
  apiDownload(
    `/library/loans/export${toQuery({ ...p, page: undefined, pageSize: undefined })}`,
    'peminjaman-buku.xlsx',
  );

export const getSettings = () => api.get<LibraryConfig>('/library/settings');

export const updateSettings = (body: Partial<LibraryConfig>) =>
  api.put<LibraryConfig>('/library/settings', body);
