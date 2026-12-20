import { useState } from 'react';
import { Link } from 'react-router';

import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import { useHabitOptions, useHabitRecap } from '../api';
import { MonthNav } from '../components/month-nav';

export function Component() {
  const options = useHabitOptions();
  const classrooms = options.data?.classrooms ?? [];
  const [picked, setPicked] = useState('');
  const [monthPicked, setMonthPicked] = useState('');
  const classroomId = picked || classrooms[0]?.id || '';
  const month = monthPicked || options.data?.month || '';
  const recap = useHabitRecap(classroomId, month);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Jurnal 7 KAIH"
        description="Rekap jurnal 7 Kebiasaan Anak Indonesia Hebat yang diisi siswa atau orang tua di portal. Angka = jumlah hari kebiasaan dilakukan."
      />
      <Card size="sm">
        <CardContent className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="flex flex-col gap-1.5 sm:w-64">
            <Label htmlFor="habit-class">Kelas</Label>
            <SearchableSelect
              id="habit-class"
              value={classroomId}
              onValueChange={setPicked}
              options={classrooms.map((c) => ({ value: c.id, label: c.name }))}
              placeholder="Pilih kelas"
              searchPlaceholder="Cari nama kelas..."
              emptyMessage="Kelas tidak ditemukan."
            />
          </div>
          {month && (
            <div className="flex flex-col gap-1.5 sm:ml-auto">
              <Label>Bulan</Label>
              <MonthNav month={month} onChange={setMonthPicked} />
            </div>
          )}
        </CardContent>
      </Card>
      {options.data && classrooms.length === 0 && (
        <Alert>
          <AlertDescription>
            Belum ada kelas yang bisa Anda lihat di tahun ajaran aktif.
          </AlertDescription>
        </Alert>
      )}
      {recap.error && (
        <Alert variant="destructive">
          <AlertDescription>{recap.error.message}</AlertDescription>
        </Alert>
      )}
      {recap.isLoading && <Skeleton className="h-64 w-full" />}
      {recap.data && (
        <Card>
          <CardContent className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Siswa</th>
                  <th className="px-3 py-2 text-center font-medium">Hari diisi</th>
                  {recap.data.habits.map((h) => (
                    <th key={h.key} className="px-3 py-2 text-center font-medium">
                      {h.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recap.data.rows.map((r) => (
                  <tr key={r.student.id} className="border-t">
                    <td className="px-3 py-2">
                      <Link
                        to={`/habits/students/${r.student.id}?month=${month}`}
                        className="font-medium text-primary hover:underline"
                      >
                        {r.student.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.student.nis}</p>
                    </td>
                    <td className="px-3 py-2 text-center tabular-nums">{r.days}</td>
                    {recap.data.habits.map((h) => (
                      <td key={h.key} className="px-3 py-2 text-center tabular-nums">
                        {r.counts[h.key] ?? 0}
                      </td>
                    ))}
                  </tr>
                ))}
                {recap.data.rows.length === 0 && (
                  <tr>
                    <td
                      colSpan={recap.data.habits.length + 2}
                      className="px-3 py-6 text-center text-muted-foreground"
                    >
                      Belum ada siswa di kelas ini.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
