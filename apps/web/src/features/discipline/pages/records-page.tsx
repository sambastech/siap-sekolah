import { Download, Plus } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';

import { DataTable } from '@/components/data-table';
import { FilterBar, FilterField, SearchFilter, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useMe } from '@/features/auth/use-me';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useUrlNumber, useUrlSearch, useUrlState } from '@/hooks/use-url-state';

import { exportRecords } from '../api';
import { useRecordColumns } from '../components/use-record-columns';
import { VoidRecordDialog } from '../components/void-record-dialog';
import { useRecords } from '../hooks';
import type { DisciplineRecord } from '../types';

const SEVERITIES = ['ALL', 'LIGHT', 'MEDIUM', 'HEAVY'] as const;
const STATUSES = ['VALID', 'VOID', 'ALL'] as const;

export function Component() {
  const { data: me } = useMe();
  const perms = new Set(me?.permissions ?? []);
  const [search, setSearch] = useUrlSearch();
  const [severity, setSeverity] = useUrlState('severity', 'ALL', SEVERITIES);
  const [status, setStatus] = useUrlState('status', 'VALID', STATUSES);
  const [from, setFrom] = useUrlState('from', '');
  const [to, setTo] = useUrlState('to', '');
  const [page, setPage] = useUrlNumber('page', 1);
  const [pageSize, setPageSize] = useUrlNumber('size', 20);
  const debounced = useDebouncedValue(search.trim(), 300);
  const params = {
    page,
    pageSize,
    search: debounced || undefined,
    severity: severity !== 'ALL' ? severity : undefined,
    status,
    from: from || undefined,
    to: to || undefined,
  };
  const { data, isLoading, isFetching, error, refetch } = useRecords(params);
  const [voidTarget, setVoidTarget] = useState<DisciplineRecord | null>(null);
  const onVoid = useCallback((r: DisciplineRecord) => setVoidTarget(r), []);
  const columns = useRecordColumns({
    showStudent: true,
    onVoid: perms.has('discipline.record.void') ? onVoid : undefined,
  });
  const [exporting, setExporting] = useState(false);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Data pelanggaran"
        description="Semua catatan pelanggaran sesuai cakupan akses Anda"
        actions={
          <div className="flex flex-wrap gap-2">
            {perms.has('discipline.report.export') && (
              <Button
                variant="outline"
                disabled={exporting}
                onClick={() => {
                  setExporting(true);
                  exportRecords(params)
                    .catch((e: Error) => toast.error(e.message))
                    .finally(() => setExporting(false));
                }}
              >
                <Download className="size-4" aria-hidden="true" />
                Export Excel
              </Button>
            )}
            {perms.has('discipline.record.create') && (
              <Button asChild>
                <Link to="/discipline/record">
                  <Plus className="size-4" aria-hidden="true" />
                  Catat pelanggaran
                </Link>
              </Button>
            )}
          </div>
        }
      />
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
            hasActiveFilters={
              !!debounced || severity !== 'ALL' || status !== 'VALID' || !!from || !!to
            }
            onResetFilters={() => {
              setSearch('');
              setSeverity('ALL');
              setStatus('VALID');
              setFrom('');
              setTo('');
              setPage(1);
            }}
            emptyMessage="Belum ada catatan pelanggaran."
            toolbar={
              <FilterBar>
                <SearchFilter
                  id="disc-search"
                  label="Cari siswa"
                  value={search}
                  onChange={(v) => {
                    setSearch(v);
                    setPage(1);
                  }}
                  placeholder="Nama atau NIS"
                />
                <SelectFilter
                  id="disc-severity"
                  label="Kategori"
                  value={severity}
                  onChange={(v) => {
                    setSeverity(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'ALL', label: 'Semua' },
                    { value: 'LIGHT', label: 'Ringan' },
                    { value: 'MEDIUM', label: 'Sedang' },
                    { value: 'HEAVY', label: 'Berat' },
                  ]}
                />
                <SelectFilter
                  id="disc-status"
                  label="Status"
                  value={status}
                  onChange={(v) => {
                    setStatus(v);
                    setPage(1);
                  }}
                  options={[
                    { value: 'VALID', label: 'Sah' },
                    { value: 'VOID', label: 'Dibatalkan' },
                    { value: 'ALL', label: 'Semua' },
                  ]}
                />
                <FilterField id="disc-from" label="Dari">
                  <Input
                    id="disc-from"
                    type="date"
                    value={from}
                    onChange={(e) => {
                      setFrom(e.target.value);
                      setPage(1);
                    }}
                  />
                </FilterField>
                <FilterField id="disc-to" label="Sampai">
                  <Input
                    id="disc-to"
                    type="date"
                    value={to}
                    onChange={(e) => {
                      setTo(e.target.value);
                      setPage(1);
                    }}
                  />
                </FilterField>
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
      <VoidRecordDialog target={voidTarget} onClose={() => setVoidTarget(null)} />
    </div>
  );
}
