import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { useInstitutionTerms, useTermText } from '@/features/auth/use-institution-terms';
import { usePermission } from '@/features/auth/use-me';
import { api } from '@/lib/api';
import {
  defaultRequirementsForLevel,
  type PpdbFormOptions,
  type PpdbOverview,
  type PpdbPeriodItem,
  type PpdbPeriodStatus,
  type PpdbTrackKind,
} from '../types';
import { todayIso, addDaysIso } from '../ppdb-constants';

export function usePpdbDashboardState() {
  const qc = useQueryClient();
  const canManagePeriod = usePermission('ppdb.period.manage');
  const terms = useInstitutionTerms();
  const t = useTermText();
  const canReadApplicants = usePermission('ppdb.applicant.read');
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['ppdb', 'overview'],
    queryFn: () => api.get<PpdbOverview>('/ppdb/overview'),
  });
  const { data: options } = useQuery({
    queryKey: ['ppdb', 'options'],
    queryFn: () => api.get<PpdbFormOptions>('/ppdb/options'),
    enabled: canManagePeriod,
  });
  const [periodOpen, setPeriodOpen] = useState(false);
  const [pAcademicYearId, setPAcademicYearId] = useState('');
  const [pName, setPName] = useState('');
  const [pDesc, setPDesc] = useState('');
  const [pStart, setPStart] = useState(todayIso);
  const [pEnd, setPEnd] = useState(() => addDaysIso(30));
  const [pAnnounce, setPAnnounce] = useState(() => addDaysIso(35));
  const [pStatus, setPStatus] = useState<PpdbPeriodStatus>('OPEN');
  const [pPublic, setPPublic] = useState(true);
  const [pRequirements, setPRequirements] = useState(() =>
    defaultRequirementsForLevel(terms.level),
  );
  const [trackTarget, setTrackTarget] = useState<PpdbPeriodItem | null>(null);
  const [tName, setTName] = useState('');
  const [tQuota, setTQuota] = useState('');
  const [tKind, setTKind] = useState<PpdbTrackKind>('OTHER');
  const [tDesc, setTDesc] = useState('');
  const createPeriodMut = useMutation({
    mutationFn: (payload: {
      academicYearId: string;
      name: string;
      description?: string;
      registrationStart: string;
      registrationEnd: string;
      announcementDate?: string;
      status: PpdbPeriodStatus;
      isPublicOpen: boolean;
      requirements: string[];
    }) => api.post('/ppdb/periods', payload),
    onSuccess: () => {
      toast.success('Gelombang SPMB berhasil dibuat');
      setPeriodOpen(false);
      setPName('');
      setPDesc('');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal membuat gelombang SPMB');
    },
  });
  const updateStatusMut = useMutation({
    mutationFn: (payload: { id: string; status: PpdbPeriodStatus }) =>
      api.patch(`/ppdb/periods/${payload.id}`, { status: payload.status }),
    onSuccess: () => {
      toast.success('Status gelombang diperbarui');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah status');
    },
  });
  const createTrackMut = useMutation({
    mutationFn: (payload: {
      periodId: string;
      name: string;
      kind: PpdbTrackKind;
      quota?: number;
      description?: string;
    }) => api.post('/ppdb/tracks', payload),
    onSuccess: () => {
      toast.success('Jalur pendaftaran ditambahkan');
      setTrackTarget(null);
      setTName('');
      setTQuota('');
      setTKind('OTHER');
      setTDesc('');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah jalur');
    },
  });
  const deleteTrackMut = useMutation({
    mutationFn: (trackId: string) => api.delete(`/ppdb/tracks/${trackId}`),
    onSuccess: () => {
      toast.success('Jalur pendaftaran dihapus');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menghapus jalur');
    },
  });
  function openCreatePeriod() {
    const activeAy = options?.academicYears.find((a) => a.isActive) ?? options?.academicYears[0];
    setPAcademicYearId(activeAy?.id ?? '');
    setPeriodOpen(true);
  }

  return {
    qc,
    canManagePeriod,
    terms,
    t,
    canReadApplicants,
    data,
    isLoading,
    error,
    refetch,
    options,
    periodOpen,
    setPeriodOpen,
    pAcademicYearId,
    setPAcademicYearId,
    pName,
    setPName,
    pDesc,
    setPDesc,
    pStart,
    setPStart,
    pEnd,
    setPEnd,
    pAnnounce,
    setPAnnounce,
    pStatus,
    setPStatus,
    pPublic,
    setPPublic,
    pRequirements,
    setPRequirements,
    trackTarget,
    setTrackTarget,
    tName,
    setTName,
    tQuota,
    setTQuota,
    tKind,
    setTKind,
    tDesc,
    setTDesc,
    createPeriodMut,
    updateStatusMut,
    createTrackMut,
    deleteTrackMut,
    openCreatePeriod,
  };
}

export type PpdbDashboardState = ReturnType<typeof usePpdbDashboardState>;
