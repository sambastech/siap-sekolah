import { Download, Printer } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { FilterBar, SelectFilter } from '@/components/filter-bar';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/use-me';
import { useUrlState } from '@/hooks/use-url-state';
import { apiDownload } from '@/lib/api';

import { useAcademicOptions } from '../hooks';
import { ledgerQuery, useGradeLedger } from '../ledger';
import { printGradeLedger } from '../print-ledger';

const fmt = (v: number | null) => (v === null ? '—' : String(Math.round(v * 100) / 100));

export function Component() {
  const { data: me } = useMe();
  const options = useAcademicOptions();
  const [classParam, setClassroom] = useUrlState('classroom', '');
  const [termParam, setTerm] = useUrlState('term', '');
  const classroomId = classParam || options.data?.classrooms[0]?.id || '';
  const termId = termParam || options.data?.currentTermId || '';
  const { data, isLoading, error, refetch } = useGradeLedger(classroomId, termId);
  const [exporting, setExporting] = useState(false);

  const exportExcel = async () => {
    setExporting(true);
    try {
      await apiDownload(
        `/academic/report-cards/ledger/export?${ledgerQuery(classroomId, termId)}`,
        'leger-nilai.xlsx',
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengunduh leger');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Leger nilai"
        description="Rekap nilai semua mapel per kelas dan semester, lengkap dengan rata-rata dan peringkat"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={!data}
              onClick={() => data && printGradeLedger(data, me?.school.logoUrl)}
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak
            </Button>
            <Button
              variant="outline"
              disabled={!data || exporting}
              onClick={() => void exportExcel()}
            >
              <Download className="size-4" aria-hidden="true" />
              {exporting ? 'Mengekspor...' : 'Export Excel'}
            </Button>
          </div>
        }
      />
      <FilterBar>
        <SelectFilter
          id="ledger-classroom"
          label="Kelas"
          value={classroomId}
          onChange={setClassroom}
          options={(options.data?.classrooms ?? []).map((c) => ({ value: c.id, label: c.name }))}
        />
        <SelectFilter
          id="ledger-term"
          label="Semester"
          value={termId}
          onChange={setTerm}
          options={(options.data?.terms ?? []).map((t) => ({ value: t.id, label: t.name }))}
        />
      </FilterBar>
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      {(isLoading || options.isLoading) && <Skeleton className="h-64 w-full" />}
      {options.data && !options.data.classrooms.length && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Tidak ada kelas yang bisa Anda lihat.
          </CardContent>
        </Card>
      )}
      {data && (
        <Card>
          <CardContent className="pt-6">
            {data.rows.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">
                Kelas belum punya siswa.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-max text-sm">
                  <thead className="bg-muted/50 text-xs text-muted-foreground">
                    <tr>
                      <th className="sticky left-0 bg-muted px-3 py-2 text-left font-medium">
                        Siswa
                      </th>
                      {data.subjects.map((s) => (
                        <th key={s.id} className="px-2 py-2 text-center font-medium" title={s.name}>
                          {s.code}
                        </th>
                      ))}
                      <th className="px-3 py-2 text-right font-medium">Jumlah</th>
                      <th className="px-3 py-2 text-right font-medium">Rata-rata</th>
                      <th className="px-3 py-2 text-center font-medium">Rank</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r) => (
                      <tr key={r.student.id} className="border-t">
                        <td className="sticky left-0 bg-card px-3 py-2">
                          <div className="font-medium">{r.student.name}</div>
                          <div className="text-xs text-muted-foreground">{r.student.nis}</div>
                        </td>
                        {r.scores.map((v, i) => (
                          <td
                            key={data.subjects[i].id}
                            className={`px-2 py-2 text-center tabular-nums ${v !== null && v < data.subjects[i].kkm ? 'font-semibold text-destructive' : ''}`}
                          >
                            {fmt(v)}
                          </td>
                        ))}
                        <td className="px-3 py-2 text-right tabular-nums">{fmt(r.total)}</td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {fmt(r.average)}
                        </td>
                        <td className="px-3 py-2 text-center tabular-nums">{r.rank ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="border-t bg-muted/30 text-xs">
                    <tr>
                      <td className="sticky left-0 bg-muted px-3 py-2 font-medium">
                        Rata-rata kelas
                      </td>
                      {data.subjectAverages.map((v, i) => (
                        <td
                          key={data.subjects[i].id}
                          className="px-2 py-2 text-center tabular-nums"
                        >
                          {fmt(v)}
                        </td>
                      ))}
                      <td colSpan={3} />
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">
              Nilai = rata-rata pengetahuan dan keterampilan. Angka merah di bawah KKM mapel kelas.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
