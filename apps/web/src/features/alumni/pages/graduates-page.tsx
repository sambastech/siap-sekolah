import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { FilterBar, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlState } from '@/hooks/use-url-state';
import { apiDownload } from '@/lib/api';
import { toQuery } from '@/lib/to-query';

import { useAlumniList, useAlumniOptions } from '../api';
import { RecapCard } from '../components/recap-card';
import { ACTIVITIES, ACTIVITY_LABEL, type AlumniRow } from '../types';

export function Component() {
  const options = useAlumniOptions();
  const [yearParam, setYear] = useUrlState('year', '');
  const [majorId, setMajorId] = useUrlState('major', '');
  const [activity, setActivity] = useUrlState('activity', '');
  const [search, setSearch] = useState('');
  const debounced = useDebouncedValue(search.trim());
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const [exporting, setExporting] = useState(false);
  const year = Number(yearParam || options.data?.years[0] || 0) || undefined;
  const filter = {
    year,
    majorId: majorId || undefined,
    activity: activity || undefined,
    search: debounced || undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useAlumniList({
    ...filter,
    page,
    pageSize,
  });
  const columns = useMemo<DataTableColumn<AlumniRow>[]>(
    () => [
      {
        id: 'name',
        header: 'Nama',
        mobile: 'title',
        hideable: false,
        cell: (r) => (
          <div>
            <div className="font-medium">{r.name}</div>
            <div className="text-xs text-muted-foreground">
              {r.nis}
              {r.nisn ? ` · ${r.nisn}` : ''}
            </div>
          </div>
        ),
      },
      { id: 'year', header: 'Lulus', cell: (r) => r.graduationYear ?? '-' },
      { id: 'major', header: 'Jurusan', cell: (r) => r.major?.name ?? '-' },
      {
        id: 'activity',
        header: 'Kegiatan',
        cell: (r) =>
          r.tracer ? (
            <Badge variant="outline">{ACTIVITY_LABEL[r.tracer.activity]}</Badge>
          ) : (
            <span className="text-muted-foreground">Belum mengisi</span>
          ),
      },
      {
        id: 'institution',
        header: 'Tempat',
        cell: (r) =>
          r.tracer?.institution
            ? `${r.tracer.institution}${r.tracer.position ? ` · ${r.tracer.position}` : ''}`
            : '-',
      },
      { id: 'contact', header: 'Kontak', cell: (r) => r.tracer?.phone || r.tracer?.email || '-' },
    ],
    [],
  );
  const reset = (fn: (v: string) => void) => (v: string) => {
    fn(v);
    setPage(1);
  };
  const handleExport = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `/alumni/graduates/export${toQuery(filter)}`,
        `tracer-study${year ? `-${year}` : ''}.xlsx`,
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Gagal mengekspor data alumni');
    } finally {
      setExporting(false);
    }
  };
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Data alumni"
        description="Lulusan diambil otomatis dari siswa berstatus lulus. Alumni mengisi tracer study lewat portal dengan akun portal lamanya."
        actions={
          <Button variant="outline" disabled={exporting} onClick={() => void handleExport()}>
            <Download className="size-4" aria-hidden="true" />
            {exporting ? 'Mengekspor…' : 'Ekspor Excel'}
          </Button>
        }
      />
      <RecapCard year={year} />
      <Card>
        <CardContent className="pt-6 max-md:pt-0">
          <DataTable
            data={data?.data ?? []}
            columns={columns}
            getRowId={(r) => r.id}
            isLoading={isLoading}
            error={error}
            onRetry={() => void refetch()}
            onRefresh={() => void refetch()}
            isRefreshing={isFetching && !isLoading}
            emptyMessage="Belum ada alumni."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="alumni-search"
                  label="Cari"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama, NIS, NISN"
                />
                <SelectFilter
                  id="alumni-year"
                  label="Tahun lulus"
                  value={year ? String(year) : ''}
                  onChange={reset(setYear)}
                  options={(options.data?.years ?? []).map((y) => ({
                    value: String(y),
                    label: String(y),
                  }))}
                />
                <SelectFilter
                  id="alumni-major"
                  label="Jurusan"
                  value={majorId}
                  onChange={reset(setMajorId)}
                  options={[
                    { value: '', label: 'Semua' },
                    ...(options.data?.majors ?? []).map((m) => ({ value: m.id, label: m.name })),
                  ]}
                />
                <SelectFilter
                  id="alumni-activity"
                  label="Kegiatan"
                  value={activity}
                  onChange={reset(setActivity)}
                  options={[
                    { value: '', label: 'Semua' },
                    ...ACTIVITIES.map((a) => ({ value: a, label: ACTIVITY_LABEL[a] })),
                    { value: 'NONE', label: 'Belum mengisi' },
                  ]}
                />
              </FilterBar>
            }
            pagination={{
              page: data?.meta.page ?? page,
              pageSize: data?.meta.pageSize ?? pageSize,
              total: data?.meta.total ?? 0,
              onPageChange: setPage,
              onPageSizeChange: setPageSize,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
