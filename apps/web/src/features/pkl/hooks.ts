import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { pklApi } from './api';
import type { PklJournalStatus, PklPlacementStatus } from './types';

export function usePklOptions(enabled = true) {
  return useQuery({
    queryKey: ['pkl', 'options'],
    queryFn: pklApi.options,
    enabled,
    staleTime: 60_000,
  });
}

export function usePklPartners(params: { search?: string; page?: number; limit?: number }) {
  return useQuery({
    queryKey: ['pkl', 'partners', params],
    queryFn: () => pklApi.listPartners(params),
  });
}

export function usePklPeriods() {
  return useQuery({
    queryKey: ['pkl', 'periods'],
    queryFn: pklApi.listPeriods,
  });
}

export function usePklPlacements(params: {
  search?: string;
  periodId?: string;
  partnerId?: string;
  status?: PklPlacementStatus;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['pkl', 'placements', params],
    queryFn: () => pklApi.listPlacements(params),
  });
}

export function usePklJournals(params: {
  search?: string;
  periodId?: string;
  placementId?: string;
  status?: PklJournalStatus;
  page?: number;
  limit?: number;
}) {
  return useQuery({
    queryKey: ['pkl', 'journals', params],
    queryFn: () => pklApi.listJournals(params),
  });
}

export function usePklMutations() {
  const qc = useQueryClient();
  const inv = (...scopes: string[]) => {
    for (const s of scopes) void qc.invalidateQueries({ queryKey: ['pkl', s] });
  };
  const onError = (err: unknown) => {
    toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan');
  };

  return {
    createPartner: useMutation({
      mutationFn: pklApi.createPartner,
      onSuccess: () => {
        toast.success('Mitra DUDI ditambahkan');
        inv('partners', 'options');
      },
      onError,
    }),
    updatePartner: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        pklApi.updatePartner(id, body),
      onSuccess: () => {
        toast.success('Mitra DUDI diperbarui');
        inv('partners', 'options');
      },
      onError,
    }),
    createPeriod: useMutation({
      mutationFn: pklApi.createPeriod,
      onSuccess: () => {
        toast.success('Periode PKL ditambahkan');
        inv('periods', 'options');
      },
      onError,
    }),
    updatePeriod: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        pklApi.updatePeriod(id, body),
      onSuccess: () => {
        toast.success('Periode PKL diperbarui');
        inv('periods', 'options');
      },
      onError,
    }),
    createPlacement: useMutation({
      mutationFn: pklApi.createPlacement,
      onSuccess: () => {
        toast.success('Penempatan PKL disimpan');
        inv('placements', 'options');
      },
      onError,
    }),
    createBulkPlacements: useMutation({
      mutationFn: pklApi.createBulkPlacements,
      onSuccess: (res) => {
        const extra = res.skippedCount > 0 ? ` (${res.skippedCount} sudah terdaftar)` : '';
        toast.success(`${res.createdCount} siswa ditempatkan${extra}`);
        inv('placements', 'options');
      },
      onError,
    }),
    updatePlacement: useMutation({
      mutationFn: ({ id, body }: { id: string; body: Record<string, unknown> }) =>
        pklApi.updatePlacement(id, body),
      onSuccess: () => {
        toast.success('Penempatan PKL diperbarui');
        inv('placements', 'options');
      },
      onError,
    }),
    gradePlacement: useMutation({
      mutationFn: ({
        id,
        body,
      }: {
        id: string;
        body: { schoolScore?: number; industryScore?: number; notes?: string };
      }) => pklApi.gradePlacement(id, body),
      onSuccess: () => {
        toast.success('Nilai PKL disimpan');
        inv('placements');
      },
      onError,
    }),
    reviewJournal: useMutation({
      mutationFn: ({
        id,
        body,
      }: {
        id: string;
        body: { status: PklJournalStatus; teacherComment?: string };
      }) => pklApi.reviewJournal(id, body),
      onSuccess: () => {
        toast.success('Jurnal PKL diperbarui');
        inv('journals');
      },
      onError,
    }),
    bulkReviewJournals: useMutation({
      mutationFn: pklApi.bulkReviewJournals,
      onSuccess: (res) => {
        toast.success(`${res.updatedCount} jurnal berhasil diperbarui`);
        inv('journals');
      },
      onError,
    }),
  };
}
