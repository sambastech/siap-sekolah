import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PPDB_APPLICANT_STATUS_LABELS, type PpdbApplicantStatus } from '../types';
import type { PpdbApplicantsState } from './use-ppdb-applicants-state';

export function ApplicantFilters({ applicants }: { applicants: PpdbApplicantsState }) {
  const {
    overview,
    periodId,
    search,
    setPage,
    setPeriodId,
    setSearch,
    setStatusFilter,
    statusFilter,
  } = applicants;

  return (
    <FilterBar>
      <SearchFilter
        id="ppdb-applicant-search"
        label="Cari pendaftar"
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Nama, no. daftar, atau NISN"
      />
      <SelectFilter
        id="ppdb-applicant-period"
        label="Gelombang"
        value={periodId}
        onChange={(v) => {
          setPeriodId(v);
          setPage(1);
        }}
        options={[
          { value: 'ALL', label: 'Semua gelombang' },
          ...(overview?.periods ?? []).map((p) => ({ value: p.id, label: p.name })),
        ]}
      />
      <SelectFilter
        id="ppdb-applicant-status"
        label="Status"
        value={statusFilter}
        onChange={(v) => {
          setStatusFilter(v);
          setPage(1);
        }}
        options={[
          { value: 'ALL', label: 'Semua status' },
          ...(Object.keys(PPDB_APPLICANT_STATUS_LABELS) as PpdbApplicantStatus[]).map((st) => ({
            value: st,
            label: PPDB_APPLICANT_STATUS_LABELS[st],
          })),
        ]}
      />
    </FilterBar>
  );
}
