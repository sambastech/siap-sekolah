import { CheckCheck, Loader2, Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  STAFF_STATUS_LABEL,
  useSaveStaffDay,
  type StaffDay,
  type StaffDayRow,
  type StaffStatus,
} from '../staff-attendance';

export function StaffDayEditor({ day }: { day: StaffDay }) {
  const save = useSaveStaffDay();
  const [rows, setRows] = useState(day.rows);
  const set = (i: number, patch: Partial<StaffDayRow>) =>
    setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const disabled = !day.canEdit;
  if (!rows.length)
    return <p className="text-sm text-muted-foreground">Belum ada pegawai aktif.</p>;
  return (
    <div className="flex flex-col gap-3">
      {day.canEdit && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() =>
            setRows((list) => list.map((r) => (r.status ? r : { ...r, status: 'PRESENT' })))
          }
        >
          <CheckCheck className="size-4" aria-hidden="true" />
          Tandai sisanya hadir
        </Button>
      )}
      <ul className="flex flex-col divide-y rounded-lg border">
        {rows.map((r, i) => (
          <li
            key={r.teacher.id}
            className="grid gap-2 p-3 sm:grid-cols-[1.5fr_8.5rem_6rem_6rem_1.5fr] sm:items-center"
          >
            <div className="text-sm">
              <div className="font-medium">{r.teacher.name}</div>
              <div className="text-xs text-muted-foreground">
                {[r.teacher.nip && `NIP ${r.teacher.nip}`, r.teacher.employmentType]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </div>
            </div>
            <select
              aria-label={`Status ${r.teacher.name}`}
              disabled={disabled}
              value={r.status ?? ''}
              onChange={(e) => set(i, { status: (e.target.value || null) as StaffStatus | null })}
              className="min-h-9 rounded-md border bg-background px-2 text-sm disabled:opacity-60"
            >
              <option value="">Belum diisi</option>
              {(Object.keys(STAFF_STATUS_LABEL) as StaffStatus[]).map((k) => (
                <option key={k} value={k}>
                  {STAFF_STATUS_LABEL[k]}
                </option>
              ))}
            </select>
            <Input
              type="time"
              aria-label={`Jam masuk ${r.teacher.name}`}
              disabled={disabled || !r.status}
              value={r.checkIn ?? ''}
              onChange={(e) => set(i, { checkIn: e.target.value || null })}
            />
            <Input
              type="time"
              aria-label={`Jam pulang ${r.teacher.name}`}
              disabled={disabled || !r.status}
              value={r.checkOut ?? ''}
              onChange={(e) => set(i, { checkOut: e.target.value || null })}
            />
            <Input
              aria-label={`Keterangan ${r.teacher.name}`}
              disabled={disabled || !r.status}
              maxLength={300}
              placeholder="Keterangan"
              value={r.note ?? ''}
              onChange={(e) => set(i, { note: e.target.value })}
            />
          </li>
        ))}
      </ul>
      {day.canEdit && (
        <Button
          className="self-end"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(
              {
                date: day.date,
                rows: rows.map((r) => ({
                  teacherId: r.teacher.id,
                  status: r.status,
                  checkIn: r.status ? r.checkIn : null,
                  checkOut: r.status ? r.checkOut : null,
                  note: r.status ? r.note : null,
                })),
              },
              {
                onSuccess: (res) => toast.success(`${res.recorded} presensi disimpan`),
                onError: (e) => toast.error(e.message),
              },
            )
          }
        >
          {save.isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          Simpan presensi
        </Button>
      )}
    </div>
  );
}
