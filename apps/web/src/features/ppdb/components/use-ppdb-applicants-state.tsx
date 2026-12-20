import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useUrlState, useUrlNumber, useUrlSearch } from '@/hooks/use-url-state';
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { useMe, usePermission } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { api } from '@/lib/api';
import {
  type PaginatedApplicants,
  type PpdbApplicantItem,
  type PpdbApplicantStatus,
  type PpdbFormOptions,
  type PpdbOverview,
} from '../types';
import { useApplicantColumns } from './use-applicant-columns';

export function usePpdbApplicantsState() {
  const qc = useQueryClient();
  const [searchParams] = useSearchParams();
  const { data: me } = useMe();
  const terms = useInstitutionTerms();
  const canWrite = usePermission('ppdb.applicant.write');
  const canVerify = usePermission('ppdb.applicant.verify');
  const canEnroll = usePermission('ppdb.applicant.enroll');
  const [periodId, setPeriodId] = useUrlState('periodId', 'ALL');
  const [statusFilter, setStatusFilter] = useUrlState('status', 'ALL');
  const [search, setSearch] = useUrlSearch();
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [createOpen, setCreateOpen] = useState(false);
  const [cPeriodId, setCPeriodId] = useState('');
  const [cTrackId, setCTrackId] = useState('NONE');
  const [cMajorId, setCMajorId] = useState('NONE');
  const [cName, setCName] = useState('');
  const [cNisn, setCNisn] = useState('');
  const [cGender, setCGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [cPrevSchool, setCPrevSchool] = useState('');
  const [cPhone, setCPhone] = useState('');
  const [cGuardianName, setCGuardianName] = useState('');
  const [cGuardianPhone, setCGuardianPhone] = useState('');
  const [detailTarget, setDetailTarget] = useState<PpdbApplicantItem | null>(null);
  const [reviewTarget, setReviewTarget] = useState<PpdbApplicantItem | null>(null);
  const [rStatus, setRStatus] = useState<Exclude<PpdbApplicantStatus, 'ENROLLED'>>('VERIFIED');
  const [rScore, setRScore] = useState('');
  const [rNote, setRNote] = useState('');
  const openReview = (a: PpdbApplicantItem) => {
    setReviewTarget(a);
    setRStatus(a.status === 'SUBMITTED' || a.status === 'ENROLLED' ? 'VERIFIED' : a.status);
    setRScore(a.score ?? '');
    setRNote(a.statusNote ?? '');
  };
  const [enrollTarget, setEnrollTarget] = useState<PpdbApplicantItem | null>(null);
  const [eNis, setENis] = useState('');
  const [eClassroomId, setEClassroomId] = useState('NONE');
  const { data: overview } = useQuery({
    queryKey: ['ppdb', 'overview'],
    queryFn: () => api.get<PpdbOverview>('/ppdb/overview'),
  });
  const { data: options } = useQuery({
    queryKey: ['ppdb', 'options'],
    queryFn: () => api.get<PpdbFormOptions>('/ppdb/options'),
  });
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['ppdb', 'applicants', page, pageSize, periodId, statusFilter, debouncedSearch],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('pageSize', String(pageSize));
      if (periodId !== 'ALL') qs.set('periodId', periodId);
      if (statusFilter !== 'ALL') qs.set('status', statusFilter);
      if (debouncedSearch) qs.set('search', debouncedSearch);
      return api.get<PaginatedApplicants>(`/ppdb/applicants?${qs.toString()}`);
    },
  });
  const createMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => api.post('/ppdb/applicants', payload),
    onSuccess: () => {
      toast.success('Pendaftar SPMB berhasil ditambahkan');
      setCreateOpen(false);
      setCName('');
      setCNisn('');
      setCPrevSchool('');
      setCPhone('');
      setCGuardianName('');
      setCGuardianPhone('');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menambah pendaftar');
    },
  });
  const reviewMut = useMutation({
    mutationFn: (payload: { id: string; status: string; score?: number; statusNote?: string }) =>
      api.patch(`/ppdb/applicants/${payload.id}/review`, {
        status: payload.status,
        score: payload.score,
        statusNote: payload.statusNote,
      }),
    onSuccess: () => {
      toast.success('Status pendaftar diperbarui');
      setReviewTarget(null);
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui status');
    },
  });
  const enrollMut = useMutation({
    mutationFn: (payload: { id: string; nis: string; classroomId?: string }) =>
      api.post<{ studentId: string; nis: string; name: string }>(
        `/ppdb/applicants/${payload.id}/enroll`,
        {
          nis: payload.nis,
          classroomId: payload.classroomId,
        },
      ),
    onSuccess: (res) => {
      toast.success(`${res.name} resmi terdaftar sebagai siswa aktif (NIS ${res.nis})`);
      setEnrollTarget(null);
      setENis('');
      setEClassroomId('NONE');
      void qc.invalidateQueries({ queryKey: ['ppdb'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal mendaftarkan siswa');
    },
  });
  const selectedPeriodTracks = useMemo(() => {
    const p = overview?.periods.find((item) => item.id === cPeriodId);
    return p?.tracks ?? [];
  }, [overview, cPeriodId]);
  const enrollClassrooms = useMemo(() => {
    if (!enrollTarget || !options) return [];
    return options.classrooms.filter(
      (c) => c.academicYearId === enrollTarget.period.academicYearId,
    );
  }, [enrollTarget, options]);
  const schoolName = me?.school.name ?? 'Sekolah';
  const schoolTz = me?.school.timezone;
  const columns = useApplicantColumns({
    canEnroll,
    canVerify,
    openReview,
    schoolName,
    schoolTz,
    setDetailTarget,
    setEClassroomId,
    setENis,
    setEnrollTarget,
  });
  const rows = data?.data ?? [];
  const meta = data?.meta ?? { page, pageSize, total: 0 };

  return {
    qc,
    searchParams,
    me,
    terms,
    canWrite,
    canVerify,
    canEnroll,
    periodId,
    setPeriodId,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    page,
    setPage,
    pageSize,
    setPageSize,
    debouncedSearch,
    createOpen,
    setCreateOpen,
    cPeriodId,
    setCPeriodId,
    cTrackId,
    setCTrackId,
    cMajorId,
    setCMajorId,
    cName,
    setCName,
    cNisn,
    setCNisn,
    cGender,
    setCGender,
    cPrevSchool,
    setCPrevSchool,
    cPhone,
    setCPhone,
    cGuardianName,
    setCGuardianName,
    cGuardianPhone,
    setCGuardianPhone,
    detailTarget,
    setDetailTarget,
    reviewTarget,
    setReviewTarget,
    rStatus,
    setRStatus,
    rScore,
    setRScore,
    rNote,
    setRNote,
    openReview,
    enrollTarget,
    setEnrollTarget,
    eNis,
    setENis,
    eClassroomId,
    setEClassroomId,
    overview,
    options,
    data,
    isLoading,
    isFetching,
    error,
    refetch,
    createMut,
    reviewMut,
    enrollMut,
    selectedPeriodTracks,
    enrollClassrooms,
    schoolName,
    schoolTz,
    columns,
    rows,
    meta,
  };
}

export type PpdbApplicantsState = ReturnType<typeof usePpdbApplicantsState>;
