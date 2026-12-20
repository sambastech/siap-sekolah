import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { SCHOOL_MODULE_LABELS, type PlatformSchoolDetail, type SubscriptionRow } from '../types';
import { useSubscriptionColumns } from './use-subscription-columns';

export function useSchoolDetailState() {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [extendTarget, setExtendTarget] = useState<string | null>(null);
  const [extendDate, setExtendDate] = useState('');
  const [identityOpen, setIdentityOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['platform', 'school', id],
    queryFn: () => api.get<PlatformSchoolDetail>(`/platform/schools/${id}`),
    enabled: !!id,
  });

  const subMutation = useMutation({
    mutationFn: (payload: {
      moduleKey: string;
      action: 'activate' | 'suspend' | 'cancel' | 'extend';
      to?: string;
    }) => api.patch(`/platform/schools/${id}/subscriptions`, payload),
    onSuccess: () => {
      toast.success('Akses modul berhasil diperbarui');
      setExtendTarget(null);
      setExtendDate('');
      void qc.invalidateQueries({ queryKey: ['platform', 'school', id] });
      void qc.invalidateQueries({ queryKey: ['platform', 'schools'] });
      void qc.invalidateQueries({ queryKey: ['platform', 'overview'] });
      void qc.invalidateQueries({ queryKey: ['platform', 'analytics'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui akses modul');
    },
  });

  const subRows = useMemo<SubscriptionRow[]>(() => {
    const subs = data?.subscriptions ?? [];
    const byKey = new Map(subs.map((s) => [s.moduleKey, s]));
    const keys = Array.from(new Set([...Object.keys(SCHOOL_MODULE_LABELS), ...byKey.keys()]));
    return keys.map((moduleKey) => {
      const existing = byKey.get(moduleKey);
      return {
        moduleKey,
        status: existing?.status ?? 'NONE',
        startsAt: existing?.startsAt ?? '',
        endsAt: existing?.endsAt ?? null,
        moduleEnabled: existing?.moduleEnabled ?? false,
      };
    });
  }, [data?.subscriptions]);

  const subColumns = useSubscriptionColumns({
    mutateSub: subMutation.mutate,
    isMutatingSub: subMutation.isPending,
    setExtendDate,
    setExtendTarget,
  });

  return {
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    subRows,
    subColumns,
    extendTarget,
    setExtendTarget,
    extendDate,
    setExtendDate,
    identityOpen,
    setIdentityOpen,
    statusOpen,
    setStatusOpen,
    mutateSub: subMutation.mutate,
    isMutatingSub: subMutation.isPending,
  };
}

export type SchoolDetailState = ReturnType<typeof useSchoolDetailState>;
