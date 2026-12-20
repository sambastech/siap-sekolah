import { Input } from '@/components/ui/input';

import {
  STATUS_LABEL,
  STATUS_LETTER,
  STATUS_ORDER,
  STATUS_SOFT,
  STATUS_STYLE,
  initials,
  type AttendanceStatus,
  type AttendanceStudentRow,
} from '../api';
import { InitialsAvatar } from './ui';

export function RosterRow({
  student,
  index,
  row,
  canEdit,
  onStatus,
  onNote,
}: {
  student: AttendanceStudentRow;
  index: number;
  row: { status: AttendanceStatus; note: string };
  canEdit: boolean;
  onStatus: (status: AttendanceStatus) => void;
  onNote: (note: string) => void;
}) {
  return (
    <li
      data-testid={`att-row-${student.nis}`}
      className={`flex flex-col gap-2.5 px-4 py-3 transition-colors md:flex-row md:items-center md:justify-between md:gap-4 md:py-2.5 ${STATUS_SOFT[row.status].row}`}
    >
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar text={initials(student.name)} className="size-9 text-xs md:size-8" />
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">
            <span className="mr-1.5 font-mono text-xs text-muted-foreground tabular-nums">
              {index}.
            </span>
            {student.name}
          </div>
          <div className="font-mono text-xs text-muted-foreground">NIS {student.nis}</div>
        </div>
      </div>

      <div className="flex flex-col gap-2 md:flex-row md:items-center">
        {row.status !== 'PRESENT' && (
          <Input
            aria-label={`Catatan ${student.name}`}
            placeholder="Catatan (opsional)"
            maxLength={200}
            className="bg-background md:w-52"
            disabled={!canEdit}
            value={row.note}
            onChange={(e) => onNote(e.target.value)}
          />
        )}
        <div
          role="group"
          aria-label={`Status ${student.name}`}
          className="grid grid-cols-5 gap-1.5 md:flex md:items-center md:gap-1"
        >
          {STATUS_ORDER.map((st) => {
            const active = row.status === st;
            return (
              <button
                key={st}
                type="button"
                disabled={!canEdit}
                aria-pressed={active}
                aria-label={STATUS_LABEL[st]}
                title={STATUS_LABEL[st]}
                onClick={() => onStatus(st)}
                className={`flex min-h-12 flex-col items-center justify-center rounded-md border px-2 leading-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 md:h-9 md:min-h-0 md:flex-row md:gap-1.5 md:px-2.5 ${
                  active
                    ? `${STATUS_STYLE[st].on} shadow-xs`
                    : `bg-background text-muted-foreground ${STATUS_STYLE[st].off}`
                }`}
              >
                <span className="text-sm font-bold md:text-xs">{STATUS_LETTER[st]}</span>
                <span className="mt-1 text-2xs font-medium md:mt-0 md:text-xs">
                  {STATUS_LABEL[st]}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </li>
  );
}
