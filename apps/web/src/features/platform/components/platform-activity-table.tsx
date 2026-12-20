import { useQuery } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { DataTable } from '@/components/data-table';
import { AuditDetailDialog } from '@/features/system/components/audit-detail-dialog';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { api } from '@/lib/api';
import {
  activeFilterKeys,
  EMPTY_ACTIVITY_FILTERS,
  filtersToParams,
  type ActivityFilters,
} from '../activity-filters';
import type { PlatformActivityItem, PlatformActivityOptions } from '../types';
import { PlatformActivityFilters } from './platform-activity-filters';
import { usePlatformActivityColumns } from './use-platform-activity-columns';

type PaginatedActivity = {
  data: PlatformActivityItem[];
  meta: { page: number; pageSize: number; total: number };
};

export function PlatformActivityTable({
  schoolId,
  showSchool = true,
  filters: controlled,
  onFiltersChange,
}: {
  schoolId?: string;
  showSchool?: boolean;
  filters?: ActivityFilters;
  onFiltersChange?: (next: ActivityFilters) => void;
}) {
  const [local, setLocal] = useState<ActivityFilters>(EMPTY_ACTIVITY_FILTERS);
  const filters = controlled ?? local;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [selected, setSelected] = useState<PlatformActivityItem | null>(null);
  const debounced = useDebouncedValue(filters, 300);

  const update = useCallback(
    (patch: Partial<ActivityFilters>) => {
      const next = { ...filters, ...patch };
      if (onFiltersChange) onFiltersChange(next);
      else setLocal(next);
      setPage(1);
    },
    [filters, onFiltersChange],
  );

  const options = useQuery({
    queryKey: ['platform', 'activity-options'],
    queryFn: () => api.get<PlatformActivityOptions>('/platform/activity/options'),
    staleTime: 5 * 60 * 1000,
  });

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['platform', 'activity', schoolId ?? 'all', debounced, page, pageSize],
    queryFn: () => {
      const qs = filtersToParams(schoolId ? { ...debounced, schoolId } : debounced);
      qs.set('page', String(page));
      qs.set('pageSize', String(pageSize));
      return api.get<PaginatedActivity>(`/platform/activity?${qs.toString()}`);
    },
  });

  const columns = usePlatformActivityColumns({
    showSchool,
    onTrace: update,
    onView: setSelected,
  });
  const hasActiveFilters = activeFilterKeys(filters, schoolId ? ['schoolId'] : []).length > 0;
  const meta = data?.meta ?? { page: 1, pageSize, total: 0 };

  return (
    <>
      <DataTable
        data={data?.data ?? []}
        columns={columns}
        getRowId={(a) => a.id}
        isLoading={isLoading}
        error={error}
        onRetry={() => void refetch()}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching && !isLoading}
        hasActiveFilters={hasActiveFilters}
        onResetFilters={() => update({ ...EMPTY_ACTIVITY_FILTERS })}
        emptyMessage="Belum ada aktivitas."
        emptyFilteredMessage="Tidak ada aktivitas yang sesuai filter."
        onRowClick={setSelected}
        toolbar={
          <PlatformActivityFilters
            filters={filters}
            onChange={update}
            options={options.data}
            lockSchool={Boolean(schoolId)}
          />
        }
        pagination={{
          page: meta.page,
          pageSize: meta.pageSize,
          total: meta.total,
          onPageChange: setPage,
          onPageSizeChange: (next) => {
            setPageSize(next);
            setPage(1);
          },
        }}
      />
      <p className="mt-3 text-xs text-muted-foreground">
        Klik nama sekolah, pelaku, IP, lokasi, atau ID data untuk menelusuri. Lokasi diperkirakan
        dari alamat IP.{' '}
        <a
          href="https://db-ip.com"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          IP Geolocation by DB-IP
        </a>
      </p>
      <AuditDetailDialog
        item={selected}
        schoolName={selected?.schoolName}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
