import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as l from './api';

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['library'] });
}

export const useLibraryDashboard = () =>
  useQuery({ queryKey: ['library', 'dashboard'], queryFn: l.getDashboard });

export const useBooks = (p: l.BooksParams, enabled = true) =>
  useQuery({
    queryKey: ['library', 'books', p],
    queryFn: () => l.listBooks(p),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useLoans = (p: l.LoansParams, enabled = true) =>
  useQuery({
    queryKey: ['library', 'loans', p],
    queryFn: () => l.listLoans(p),
    placeholderData: keepPreviousData,
    enabled,
  });

export const useLibrarySettings = () =>
  useQuery({ queryKey: ['library', 'settings'], queryFn: l.getSettings });

export function useSaveBook() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id?: string; body: Record<string, unknown> }) => l.saveBook(v.id, v.body),
    onSuccess: invalidate,
  });
}

export function useCreateLoan() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: l.createLoan, onSuccess: invalidate });
}

export function useReturnLoan() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { id: string; lost?: boolean; note?: string }) =>
      l.returnLoan(v.id, { lost: v.lost, note: v.note }),
    onSuccess: invalidate,
  });
}

export function useSaveLibrarySettings() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: l.updateSettings, onSuccess: invalidate });
}
