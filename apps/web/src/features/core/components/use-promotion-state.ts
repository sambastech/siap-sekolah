import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import {
  useAcademicYears,
  useBulkPromoteStudents,
  useClassrooms,
  useGradeLevels,
  usePromotionCandidates,
  usePromotionClassrooms,
} from '../hooks';
import { todayYmd } from '../types';
import { usePromotionColumns } from './use-promotion-columns';

export function usePromotionState() {
  const { data: yearsRes } = useAcademicYears({ page: 1, pageSize: 100 });
  const years = useMemo(() => yearsRes?.data ?? [], [yearsRes?.data]);
  const { data: gradesRes } = useGradeLevels({ page: 1, pageSize: 100 });
  const terms = useInstitutionTerms();
  const gradeNames = useMemo(() => {
    const own = [...(gradesRes?.data ?? [])].sort((a, b) => a.order - b.order).map((g) => g.name);
    return own.length >= 2 ? own : terms.gradeExamples.split(',').map((g) => g.trim());
  }, [gradesRes?.data, terms.gradeExamples]);
  const topGrade = gradeNames[gradeNames.length - 1] ?? '';
  const secondGrade = gradeNames[gradeNames.length - 2] ?? '';
  const gradeOrderById = useMemo(() => {
    const map = new Map<string, number>();
    for (const g of gradesRes?.data ?? []) map.set(g.id, g.order);
    return map;
  }, [gradesRes?.data]);
  const maxGradeOrder = useMemo(() => {
    let max = 0;
    for (const order of gradeOrderById.values()) {
      if (order > max) max = order;
    }
    return max;
  }, [gradeOrderById]);
  const [sourceYearId, setSourceYearId] = useState('');
  const [sourceClassroomId, setSourceClassroomId] = useState('');
  const [mode, setMode] = useState<UiActionMode>('PROMOTE');
  const [targetYearId, setTargetYearId] = useState('');
  const [targetClassroomId, setTargetClassroomId] = useState('');
  const [startDate, setStartDate] = useState(() => todayYmd());
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const defaultSourceYearId = useMemo(
    () => (years.find((y) => y.isActive) ?? years[0])?.id ?? '',
    [years],
  );
  const resolvedSourceYearId = sourceYearId || defaultSourceYearId;
  const sourceYearObj = years.find((y) => y.id === resolvedSourceYearId);
  const newerYears = useMemo(() => {
    if (!sourceYearObj) return [];
    return years
      .filter((y) => y.startDate > sourceYearObj.startDate)
      .sort((a, b) => a.startDate.localeCompare(b.startDate));
  }, [years, sourceYearObj]);
  const { data: sourceClassrooms = [] } = usePromotionClassrooms(resolvedSourceYearId);
  const sourceClassroomObj = sourceClassrooms.find((c) => c.id === sourceClassroomId);
  const sourceGradeOrder = sourceClassroomObj
    ? (gradeOrderById.get(sourceClassroomObj.gradeLevel.id) ?? null)
    : null;
  const isFinalGrade =
    sourceGradeOrder !== null && maxGradeOrder > 0 && sourceGradeOrder >= maxGradeOrder;
  const resolvedMode: UiActionMode =
    isFinalGrade && mode === 'PROMOTE'
      ? 'GRADUATE'
      : !isFinalGrade && mode === 'GRADUATE'
        ? 'PROMOTE'
        : mode;
  const availableTargetYears = resolvedMode === 'PROMOTE' ? newerYears : years;
  const resolvedTargetYearId = useMemo(() => {
    if (availableTargetYears.some((y) => y.id === targetYearId)) return targetYearId;
    return availableTargetYears[0]?.id ?? '';
  }, [availableTargetYears, targetYearId]);
  const { data: targetClassroomsRes } = useClassrooms(
    { page: 1, pageSize: 100, academicYearId: resolvedTargetYearId || undefined },
    !!resolvedTargetYearId && resolvedMode !== 'GRADUATE',
  );
  const targetClassrooms = useMemo(() => {
    const list = (targetClassroomsRes?.data ?? []).filter((c) => c.id !== sourceClassroomId);
    if (resolvedMode !== 'PROMOTE' || !sourceClassroomObj || sourceGradeOrder === null) {
      return list;
    }
    return list.filter((c) => {
      const targetOrder = gradeOrderById.get(c.gradeLevel.id);
      const nextGradeMatch = targetOrder === sourceGradeOrder + 1;
      const majorMatch = sourceClassroomObj.major
        ? c.major?.id === sourceClassroomObj.major.id
        : !c.major;
      return nextGradeMatch && majorMatch;
    });
  }, [
    targetClassroomsRes?.data,
    sourceClassroomId,
    resolvedMode,
    sourceClassroomObj,
    sourceGradeOrder,
    gradeOrderById,
  ]);
  const resolvedTargetClassroomId = targetClassrooms.some((c) => c.id === targetClassroomId)
    ? targetClassroomId
    : '';
  const targetClassroomObj = targetClassrooms.find((c) => c.id === resolvedTargetClassroomId);
  const targetYearObj = years.find((y) => y.id === resolvedTargetYearId);
  const {
    data: candidatesRes,
    isLoading: candidatesLoading,
    isFetching: candidatesFetching,
    error: candidatesError,
    refetch: refetchCandidates,
  } = usePromotionCandidates(sourceClassroomId);
  const candidates = useMemo(() => candidatesRes?.students ?? [], [candidatesRes?.students]);
  const blockingHigherGrade =
    resolvedMode === 'PROMOTE' ? (candidatesRes?.blockingHigherGrade ?? null) : null;
  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter(
      (s) => s.name.toLowerCase().includes(q) || s.nis.toLowerCase().includes(q),
    );
  }, [candidates, search]);
  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedCandidates = useMemo(
    () => filteredCandidates.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredCandidates, safePage, pageSize],
  );
  const selectedIds = useMemo(
    () => new Set(candidates.filter((s) => !excludedIds.has(s.id)).map((s) => s.id)),
    [candidates, excludedIds],
  );
  const arrearsSelectedCount = useMemo(
    () =>
      candidates.filter(
        (s) => selectedIds.has(s.id) && s.unpaidCount > 0 && Number(s.unpaidAmount) > 0,
      ).length,
    [candidates, selectedIds],
  );
  const handleSelectionChange = (nextSelectedOnPage: Set<string>) => {
    const visibleIds = new Set(pagedCandidates.map((s) => s.id));
    setExcludedIds((prev) => {
      const next = new Set(prev);
      for (const id of visibleIds) {
        if (nextSelectedOnPage.has(id)) next.delete(id);
        else next.add(id);
      }
      return next;
    });
  };
  const promoteMut = useBulkPromoteStudents();
  const canSubmit =
    !!sourceClassroomId &&
    selectedIds.size > 0 &&
    !!startDate &&
    !(resolvedMode === 'PROMOTE' && blockingHigherGrade) &&
    !(resolvedMode === 'GRADUATE' && !isFinalGrade) &&
    !(resolvedMode === 'PROMOTE' && isFinalGrade) &&
    (resolvedMode === 'GRADUATE' || !!resolvedTargetClassroomId);
  const handleExecute = () => {
    promoteMut.mutate(
      {
        sourceClassroomId,
        mode: resolvedMode,
        ...(resolvedMode !== 'GRADUATE' ? { targetClassroomId: resolvedTargetClassroomId } : {}),
        startDate,
        studentIds: [...selectedIds],
      },
      {
        onSuccess: (res) => {
          setConfirmOpen(false);
          const skippedInfo =
            res.skippedCount > 0
              ? ` (${res.skippedCount} siswa dilewati karena sudah terdaftar)`
              : '';
          if (res.mode === 'GRADUATE') {
            toast.success(`${res.processedCount} siswa berhasil diluluskan${skippedInfo}`);
          } else {
            toast.success(`${res.processedCount} siswa berhasil dipindahkan${skippedInfo}`);
          }
        },
        onError: (err) => {
          toast.error(err.message);
        },
      },
    );
  };
  const columns = usePromotionColumns();

  return {
    yearsRes,
    years,
    gradesRes,
    terms,
    gradeNames,
    topGrade,
    secondGrade,
    gradeOrderById,
    maxGradeOrder,
    sourceYearId,
    setSourceYearId,
    sourceClassroomId,
    setSourceClassroomId,
    mode,
    setMode,
    targetYearId,
    setTargetYearId,
    targetClassroomId,
    setTargetClassroomId,
    startDate,
    setStartDate,
    search,
    setSearch,
    page,
    setPage,
    pageSize,
    setPageSize,
    excludedIds,
    setExcludedIds,
    confirmOpen,
    setConfirmOpen,
    defaultSourceYearId,
    resolvedSourceYearId,
    sourceYearObj,
    newerYears,
    sourceClassrooms,
    sourceClassroomObj,
    sourceGradeOrder,
    isFinalGrade,
    resolvedMode,
    availableTargetYears,
    resolvedTargetYearId,
    targetClassroomsRes,
    targetClassrooms,
    resolvedTargetClassroomId,
    targetClassroomObj,
    targetYearObj,
    candidatesRes,
    candidatesLoading,
    candidatesFetching,
    candidatesError,
    refetchCandidates,
    candidates,
    blockingHigherGrade,
    filteredCandidates,
    totalPages,
    safePage,
    pagedCandidates,
    selectedIds,
    arrearsSelectedCount,
    handleSelectionChange,
    promoteMut,
    canSubmit,
    handleExecute,
    columns,
  };
}

export type PromotionState = ReturnType<typeof usePromotionState>;

export type UiActionMode = 'PROMOTE' | 'TRANSFER' | 'GRADUATE';
