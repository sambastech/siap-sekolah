import { useQuery } from '@tanstack/react-query';

import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { Plus } from 'lucide-react';

import { useMemo, useState } from 'react';

import { useNavigate } from 'react-router';

import { DataTable, type DataTableColumn } from '@/components/data-table';

import { PageHeader } from '@/components/layout/page-header';

import { Badge } from '@/components/ui/badge';

import { Button } from '@/components/ui/button';

import { Card, CardContent } from '@/components/ui/card';

import { formatDateId } from '@/features/core/types';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { api } from '@/lib/api';

import { getInstitutionOption, INSTITUTION_TYPE_OPTIONS } from '@/lib/institution';

import { formatLastActive, type SchoolStatus } from '../types';

import { SchoolStatusBadge } from '../components/school-status';

import { CreateSchoolDialog } from '../components/create-school-dialog';

type PlatformSubscriptionItem = {
  moduleKey: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  moduleEnabled: boolean;
};

type PlatformSchoolListItem = {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  timezone: string;
  institutionType: string;
  status: SchoolStatus;
  createdAt: string;
  activeStudents: number;
  lastActiveAt: string | null;
  subscriptions: PlatformSubscriptionItem[];
};

type PaginatedPlatformSchools = {
  data: PlatformSchoolListItem[];
  meta: { page: number; pageSize: number; total: number };
};

const MODULE_LABELS: Record<string, string> = {
  core: 'Data Sekolah',
  finance: 'Keuangan',
  attendance: 'Absensi',
  blog: 'Website',
  ppdb: 'SPMB',
};

const ALL_LEVELS = 'all';

const DAY_MS = 24 * 60 * 60 * 1000;

const TZ_SHORT: Record<string, string> = {
  'Asia/Jakarta': 'WIB',
  'Asia/Makassar': 'WITA',
  'Asia/Jayapura': 'WIT',
};

export function Component() {
  const navigate = useNavigate();
  const [search, setSearch] = useUrlSearch();
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debouncedSearch = useDebouncedValue(search.trim(), 300);
  const [levelFilter, setLevelFilter] = useUrlState('level', ALL_LEVELS);

  const [createOpen, setCreateOpen] = useState(false);
  const [createKey, setCreateKey] = useState(0);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['platform', 'schools', page, pageSize, debouncedSearch, levelFilter],
    queryFn: () => {
      const qs = new URLSearchParams();
      qs.set('page', String(page));
      qs.set('pageSize', String(pageSize));
      if (debouncedSearch) qs.set('search', debouncedSearch);
      if (levelFilter !== ALL_LEVELS) qs.set('institutionType', levelFilter);
      return api.get<PaginatedPlatformSchools>(`/platform/schools?${qs.toString()}`);
    },
  });

  const openCreateDialog = () => {
    setCreateKey((k) => k + 1);
    setCreateOpen(true);
  };

  const rows = data?.data ?? [];
  const meta = data?.meta ?? { page: 1, pageSize, total: 0 };

  const columns = useMemo<DataTableColumn<PlatformSchoolListItem>[]>(
    () => [
      {
        id: 'name',
        header: 'Sekolah',
        sortValue: (s) => s.name,
        hideable: false,
        cell: (s) => (
          <div>
            <div className="flex flex-wrap items-center gap-1.5 font-medium">
              {s.name}
              {s.status === 'SUSPENDED' && <SchoolStatusBadge status={s.status} />}
            </div>
            <div className="font-mono text-xs text-muted-foreground">
              {s.slug}
              {s.npsn ? ` · NPSN ${s.npsn}` : ''}
            </div>
          </div>
        ),
      },
      {
        id: 'level',
        header: 'Jenjang',
        sortValue: (s) => s.institutionType,
        cell: (s) => (
          <div className="flex flex-wrap gap-1">
            <Badge variant="secondary">{getInstitutionOption(s.institutionType).label}</Badge>
            <Badge variant="outline">{TZ_SHORT[s.timezone] ?? s.timezone}</Badge>
          </div>
        ),
      },
      {
        id: 'students',
        header: 'Siswa Aktif',
        align: 'right',
        sortValue: (s) => s.activeStudents,
        cell: (s) => (
          <span className="tabular-nums">{s.activeStudents.toLocaleString('id-ID')}</span>
        ),
      },
      {
        id: 'lastActive',
        header: 'Terakhir Aktif',
        sortValue: (s) => (s.lastActiveAt ? new Date(s.lastActiveAt).getTime() : 0),
        cell: (s) => {
          const stale =
            !s.lastActiveAt || Date.now() - new Date(s.lastActiveAt).getTime() > 14 * DAY_MS;
          return (
            <span
              className={stale ? 'text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}
            >
              {formatLastActive(s.lastActiveAt)}
            </span>
          );
        },
      },
      {
        id: 'subscriptions',
        mobile: 'full',
        header: 'Modul Aktif',
        cell: (s) => (
          <div className="flex flex-wrap gap-1">
            {s.subscriptions.map((sub) => (
              <Badge
                key={sub.moduleKey}
                variant={sub.status === 'ACTIVE' ? 'default' : 'secondary'}
                className="text-2xs"
              >
                {MODULE_LABELS[sub.moduleKey] ?? sub.moduleKey}
                {sub.endsAt ? ` · s/d ${formatDateId(sub.endsAt.slice(0, 10))}` : ''}
              </Badge>
            ))}
          </div>
        ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (s) => (
          <RowActions label={s.name}>
            <RowActionButton to={`/platform/schools/${s.id}`}>Kelola</RowActionButton>
          </RowActions>
        ),
      },
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Unit Sekolah"
        description="Semua unit sekolah yang dikelola dalam satu server: jenjang, pemakaian, dan modul aktif."
        actions={
          <Button type="button" onClick={openCreateDialog}>
            <Plus className="size-4" aria-hidden="true" />
            Tambah Sekolah
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={rows}
            columns={columns}
            getRowId={(s) => s.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            hasActiveFilters={search.trim() !== '' || levelFilter !== ALL_LEVELS}
            onResetFilters={() => {
              setSearch('');
              setLevelFilter(ALL_LEVELS);
              setPage(1);
            }}
            emptyAction={
              <Button type="button" size="sm" onClick={openCreateDialog}>
                <Plus className="size-4" aria-hidden="true" />
                Tambah sekolah
              </Button>
            }
            emptyMessage="Belum ada sekolah terdaftar."
            emptyFilteredMessage="Tidak ada sekolah yang sesuai pencarian."
            onRowClick={(s) => void navigate(`/platform/schools/${s.id}`)}
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="platform-search"
                  label="Cari sekolah"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama sekolah, slug, atau NPSN"
                />
                <SelectFilter
                  id="platform-filter-level"
                  label="Jenjang"
                  value={levelFilter}
                  onChange={(v) => {
                    setLevelFilter(v);
                    setPage(1);
                  }}
                  options={[
                    { value: ALL_LEVELS, label: 'Semua jenjang' },
                    ...INSTITUTION_TYPE_OPTIONS.map((opt) => ({
                      value: opt.id,
                      label: `${opt.label} — ${opt.description}`,
                    })),
                  ]}
                />
              </FilterBar>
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
        </CardContent>
      </Card>

      <CreateSchoolDialog key={createKey} createOpen={createOpen} setCreateOpen={setCreateOpen} />
    </div>
  );
}
