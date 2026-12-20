import { Check, X } from 'lucide-react';
import type { ReactNode } from 'react';

import { type Habit, type HabitEntry, dayTitle, filledCount } from '../types';

export function HabitEntryCard({
  entry,
  habits,
  action,
}: {
  entry: HabitEntry;
  habits: Habit[];
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium">{dayTitle(entry.date)}</p>
          <p className="text-xs text-muted-foreground">
            {filledCount(entry)}/{habits.length} kebiasaan
            {entry.wakeTime ? ` · bangun ${entry.wakeTime}` : ''}
            {entry.sleepTime ? ` · tidur ${entry.sleepTime}` : ''}
          </p>
        </div>
        {action}
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {habits.map((h) => {
          const done = entry.habits[h.key];
          return (
            <li
              key={h.key}
              className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ring-1 ${
                done
                  ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                  : 'bg-muted text-muted-foreground ring-border'
              }`}
            >
              {done ? (
                <Check className="size-3" aria-hidden="true" />
              ) : (
                <X className="size-3" aria-hidden="true" />
              )}
              {h.label}
            </li>
          );
        })}
      </ul>
      {entry.note && <p className="text-sm">{entry.note}</p>}
      {entry.teacherNote && (
        <p className="rounded-md bg-sky-50 px-3 py-2 text-sm text-sky-900">
          <span className="font-medium">Tanggapan guru:</span> {entry.teacherNote}
        </p>
      )}
    </div>
  );
}
