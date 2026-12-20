import { Ban } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router';

import type { DataTableColumn } from '@/components/data-table';
import { RowActions } from '@/components/row-actions';
import { Badge } from '@/components/ui/badge';
import { formatDateTime } from '@/lib/format';

import type { DisciplineRecord } from '../types';
import { SeverityBadge } from './severity-badge';

export function useRecordColumns({
  showStudent,
  onVoid,
}: {
  showStudent: boolean;
  onVoid?: (r: DisciplineRecord) => void;
}) {
  return useMemo<DataTableColumn<DisciplineRecord>[]>(
    () => [
      {
        id: 'at',
        header: 'Waktu',
        sortValue: (r) => r.occurredAt,
        cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.occurredAt)}</span>,
      },
      ...(showStudent
        ? [
            {
              id: 'student',
              header: 'Siswa',
              mobile: 'title' as const,
              hideable: false,
              sortValue: (r: DisciplineRecord) => r.student.name,
              cell: (r: DisciplineRecord) => (
                <Link to={`/discipline/students/${r.student.id}`} className="hover:underline">
                  <div className="font-medium">{r.student.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.student.nis}
                    {r.classroomName ? ` · ${r.classroomName}` : ''}
                  </div>
                </Link>
              ),
            },
          ]
        : []),
      {
        id: 'rule',
        header: 'Pelanggaran',
        mobile: showStudent ? undefined : 'title',
        cell: (r) => (
          <div className={r.status === 'VOID' ? 'text-muted-foreground line-through' : ''}>
            <div className="font-medium">{r.ruleName}</div>
            {r.description && (
              <div className="line-clamp-2 text-xs text-muted-foreground">{r.description}</div>
            )}
          </div>
        ),
      },
      {
        id: 'severity',
        header: 'Kategori',
        cell: (r) => <SeverityBadge severity={r.severity} />,
      },
      {
        id: 'points',
        header: 'Poin',
        align: 'right',
        className: 'tabular-nums font-semibold',
        sortValue: (r) => r.points,
        cell: (r) => r.points,
      },
      {
        id: 'reporter',
        header: 'Pelapor',
        defaultHidden: true,
        cell: (r) => r.reportedBy ?? '—',
      },
      {
        id: 'status',
        header: 'Status',
        cell: (r) =>
          r.status === 'VALID' ? (
            <Badge variant="outline">Sah</Badge>
          ) : (
            <Badge variant="secondary" title={r.voidReason ?? undefined}>
              Dibatalkan
            </Badge>
          ),
      },
      {
        id: 'actions',
        header: 'Aksi',
        align: 'right',
        hideable: false,
        mobile: 'actions',
        cell: (r) => (
          <RowActions
            label={r.ruleName}
            items={[
              {
                label: 'Batalkan catatan',
                icon: Ban,
                destructive: true,
                hidden: !onVoid || r.status === 'VOID',
                onSelect: () => onVoid?.(r),
              },
            ]}
          />
        ),
      },
    ],
    [showStudent, onVoid],
  );
}
