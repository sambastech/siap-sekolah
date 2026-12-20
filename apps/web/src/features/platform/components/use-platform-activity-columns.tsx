import { Eye } from 'lucide-react';
import { RowActions, RowActionButton } from '@/components/row-actions';
import { useMemo } from 'react';
import type { DataTableColumn } from '@/components/data-table';
import { formatDateTimeWib } from '@/features/core/types';
import { getEntityLabel, summarizeAuditRow } from '@/features/system/audit-labels';
import { activityActionLabel, type ActivityFilters } from '../activity-filters';
import type { PlatformActivityItem } from '../types';
import { TraceButton } from './trace-button';

type Trace = (patch: Partial<ActivityFilters>) => void;

export function usePlatformActivityColumns({
  showSchool,
  onTrace,
  onView,
}: {
  showSchool: boolean;
  onTrace: Trace;
  onView: (item: PlatformActivityItem) => void;
}) {
  return useMemo<DataTableColumn<PlatformActivityItem>[]>(
    () => [
      {
        id: 'time',
        header: 'Waktu',
        hideable: false,
        cell: (a) => (
          <span className="text-sm whitespace-nowrap">{formatDateTimeWib(a.createdAt)}</span>
        ),
      },
      {
        id: 'action',
        mobile: 'title',
        header: 'Aktivitas',
        cell: (a) => (
          <div className="flex min-w-0 flex-col">
            <span className="font-medium">{activityActionLabel(a.action)}</span>
            <span className="max-w-md truncate text-xs text-muted-foreground">
              {summarizeAuditRow(a)}
            </span>
          </div>
        ),
      },
      ...(showSchool
        ? [
            {
              id: 'school',
              header: 'Sekolah',
              cell: (a: PlatformActivityItem) => (
                <TraceButton
                  title="Tampilkan hanya sekolah ini"
                  onClick={() => onTrace({ schoolId: a.schoolId })}
                >
                  {a.schoolName}
                </TraceButton>
              ),
            },
          ]
        : []),
      {
        id: 'user',
        header: 'Pelaku',
        cell: (a) =>
          a.user ? (
            <div className="flex min-w-0 flex-col">
              <TraceButton
                title="Telusuri semua aktivitas pengguna ini"
                className="text-sm font-medium"
                onClick={() => onTrace({ actor: a.user!.email })}
              >
                {a.user.name}
              </TraceButton>
              <span className="truncate text-xs text-muted-foreground">{a.user.email}</span>
            </div>
          ) : (
            <span className="text-sm text-muted-foreground">Sistem</span>
          ),
      },
      {
        id: 'entity',
        header: 'Data Terkait',
        defaultHidden: true,
        cell: (a) => (
          <div className="flex min-w-0 flex-col text-xs">
            <span>{getEntityLabel(a.entity)}</span>
            {a.entityId && (
              <TraceButton
                title="Telusuri riwayat data ini"
                className="font-mono text-muted-foreground"
                onClick={() => onTrace({ entity: a.entity, entityId: a.entityId! })}
              >
                {a.entityId}
              </TraceButton>
            )}
          </div>
        ),
      },
      {
        id: 'device',
        mobile: 'full',
        header: 'Perangkat, Lokasi & IP',
        className: 'text-xs text-muted-foreground',
        cell: (a) =>
          a.device || a.location || a.ip ? (
            <div className="flex min-w-0 flex-col">
              {a.device && <span className="truncate">{a.device}</span>}
              {a.location && (
                <TraceButton
                  title="Telusuri aktivitas dari lokasi ini"
                  onClick={() => onTrace({ location: a.location! })}
                >
                  {a.location}
                </TraceButton>
              )}
              {a.ip && (
                <TraceButton
                  title="Telusuri aktivitas dari IP ini"
                  className="font-mono"
                  onClick={() => onTrace({ ip: a.ip! })}
                >
                  {a.ip}
                </TraceButton>
              )}
            </div>
          ) : (
            '—'
          ),
      },
      {
        id: 'detail',
        mobile: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        cell: (a) => (
          <RowActions label={activityActionLabel(a.action)}>
            <RowActionButton icon={Eye} onClick={() => onView(a)}>
              Detail
            </RowActionButton>
          </RowActions>
        ),
      },
    ],
    [showSchool, onTrace, onView],
  );
}
