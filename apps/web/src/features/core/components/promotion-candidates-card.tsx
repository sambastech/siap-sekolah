import { ArrowRight, GraduationCap } from 'lucide-react';
import { FilterBar, FilterActions, SearchFilter } from '@/components/filter-bar';
import { DataTable } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { formatRupiah } from '@/lib/format';
import { GENDER_LABELS } from '../types';
import type { PromotionState } from './use-promotion-state';

export function PromotionCandidatesCard({ promotion }: { promotion: PromotionState }) {
  const {
    arrearsSelectedCount,
    canSubmit,
    candidates,
    candidatesError,
    candidatesFetching,
    candidatesLoading,
    candidatesRes,
    columns,
    filteredCandidates,
    handleSelectionChange,
    pageSize,
    pagedCandidates,
    promoteMut,
    refetchCandidates,
    resolvedMode,
    safePage,
    search,
    selectedIds,
    setConfirmOpen,
    setExcludedIds,
    setPage,
    setPageSize,
    setSearch,
    sourceClassroomObj,
    sourceYearObj,
    targetClassroomObj,
    targetYearObj,
  } = promotion;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="tabular-nums">
              Langkah 3
            </Badge>
            <CardTitle className="text-base">
              Pilih siswa kelas {candidatesRes?.classroom.name ?? sourceClassroomObj?.name ?? ''}
            </CardTitle>
          </div>
          <CardDescription>
            {selectedIds.size} dari {candidates.length} siswa aktif dipilih
            {arrearsSelectedCount > 0 &&
              ` · ${arrearsSelectedCount} siswa terpilih masih memiliki tunggakan`}
            {resolvedMode !== 'GRADUATE' && sourceClassroomObj && targetClassroomObj && (
              <>
                {' '}
                ·{' '}
                <span className="font-medium text-foreground">
                  {sourceClassroomObj.name} ({sourceYearObj?.name}) → {targetClassroomObj.name} (
                  {targetYearObj?.name})
                </span>
              </>
            )}
          </CardDescription>
        </div>
        <Button
          type="button"
          disabled={!canSubmit || promoteMut.isPending}
          onClick={() => setConfirmOpen(true)}
        >
          {resolvedMode === 'GRADUATE' ? (
            <>
              <GraduationCap className="size-4" aria-hidden="true" />
              Luluskan ({selectedIds.size})
            </>
          ) : (
            <>
              <ArrowRight className="size-4" aria-hidden="true" />
              {resolvedMode === 'TRANSFER' ? 'Pindahkan' : 'Proses kenaikan'} ({selectedIds.size})
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent>
        <DataTable
          data={pagedCandidates}
          columns={columns}
          getRowId={(s) => s.id}
          isLoading={candidatesLoading}
          error={candidatesError}
          onRetry={() => void refetchCandidates()}
          onRefresh={() => void refetchCandidates()}
          isRefreshing={candidatesFetching}
          selectable
          selectedIds={selectedIds}
          onSelectionChange={handleSelectionChange}
          hasActiveFilters={!!search.trim()}
          onResetFilters={() => {
            setSearch('');
            setPage(1);
          }}
          emptyMessage="Tidak ada siswa yang belum diproses di kelas ini."
          emptyFilteredMessage="Tidak ada siswa yang cocok dengan pencarian."
          pagination={{
            page: safePage,
            pageSize,
            total: filteredCandidates.length,
            onPageChange: setPage,
            onPageSizeChange: (n) => {
              setPageSize(n);
              setPage(1);
            },
          }}
          toolbar={
            <FilterBar>
              <SearchFilter
                id="promotion-search"
                label="Cari siswa"
                value={search}
                onChange={(v) => {
                  setSearch(v);
                  setPage(1);
                }}
                placeholder="Nama atau NIS"
              />
              {candidates.length > 0 && (
                <FilterActions>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setExcludedIds(new Set())}
                    disabled={selectedIds.size === candidates.length}
                  >
                    Pilih semua
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setExcludedIds(new Set(candidates.map((s) => s.id)))}
                    disabled={selectedIds.size === 0}
                  >
                    Lepas semua
                  </Button>
                </FilterActions>
              )}
            </FilterBar>
          }
          renderMobileCard={(s) => {
            const hasArrears = s.unpaidCount > 0 && Number(s.unpaidAmount) > 0;
            return (
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{s.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {s.nis} · {GENDER_LABELS[s.gender]}
                  </div>
                </div>
                {hasArrears ? (
                  <Badge
                    variant="outline"
                    className="border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    {formatRupiah(s.unpaidAmount)}
                  </Badge>
                ) : (
                  <Badge variant="secondary">Lunas</Badge>
                )}
              </div>
            );
          }}
        />
      </CardContent>
    </Card>
  );
}
