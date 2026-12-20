import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { HabitEntryCard } from '@/features/habits/components/habit-entry-card';
import { MonthNav } from '@/features/habits/components/month-nav';
import { type HabitPortalMonth, dayTitle } from '@/features/habits/types';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

import { HabitForm } from '../components/habit-form';
import { PortalError, PortalLoading } from '../components/portal-query-state';
import { PortalPageHeader } from '../components/portal-ui';
import { softHero } from '../styles';

const shift = (ymd: string, days: number) =>
  new Date(new Date(`${ymd}T00:00:00.000Z`).getTime() + days * 86_400_000)
    .toISOString()
    .slice(0, 10);

export function Component() {
  const qc = useQueryClient();
  const [month, setMonth] = useState('');
  const [date, setDate] = useState('');
  const q = useQuery({
    queryKey: ['portal', 'habits', month],
    queryFn: () => api.get<HabitPortalMonth>(`/portal/habits${month ? `?month=${month}` : ''}`),
  });
  const today = q.data?.today ?? '';
  const activeDate = date || today;
  const activeMonth = month || today.slice(0, 7);
  const days = q.data
    ? Array.from({ length: q.data.editWindowDays }, (_, i) => shift(today, -i))
    : [];
  const existing = q.data?.entries.find((e) => e.date === activeDate);

  if (q.isLoading) return <PortalLoading />;
  if (q.error || !q.data) return <PortalError error={q.error} fallback="Gagal memuat jurnal" />;
  const { habits } = q.data;
  return (
    <div className="flex flex-col gap-6">
      <PortalPageHeader
        title="Jurnal 7 KAIH"
        description="Catat 7 Kebiasaan Anak Indonesia Hebat setiap hari, boleh diisi bersama orang tua."
        backTo="/portal"
      />
      <section className={`${softHero} flex flex-col gap-4 p-5 md:p-6`}>
        <div className="flex flex-wrap items-center gap-2">
          <Label htmlFor="habit-day">Tanggal</Label>
          <select
            id="habit-day"
            className="min-h-9 rounded-md border bg-background px-2 text-sm"
            value={activeDate}
            onChange={(e) => setDate(e.target.value)}
          >
            {days.map((d) => (
              <option key={d} value={d}>
                {dayTitle(d)}
              </option>
            ))}
          </select>
        </div>
        <HabitForm
          key={`${activeDate}:${existing?.id ?? 'new'}`}
          date={activeDate}
          habits={habits}
          existing={existing}
          onSaved={() => void qc.invalidateQueries({ queryKey: ['portal', 'habits'] })}
        />
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">Riwayat</h2>
          <MonthNav month={activeMonth} onChange={setMonth} max={today.slice(0, 7)} />
        </div>
        {q.data.entries.length === 0 && (
          <p className="text-sm text-muted-foreground">Belum ada catatan pada bulan ini.</p>
        )}
        {[...q.data.entries].reverse().map((e) => (
          <HabitEntryCard key={e.id} entry={e} habits={habits} />
        ))}
      </section>
    </div>
  );
}
