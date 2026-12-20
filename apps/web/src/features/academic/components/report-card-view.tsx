import { Badge } from '@/components/ui/badge';

import { EXTRA_PREDICATE_LABEL, type ReportCard } from '../types';

const fmt = (v: number | null) => (v === null ? '—' : String(Math.round(v)));

export function ReportCardView({ report }: { report: ReportCard }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <div className="text-xs text-muted-foreground">Kelas</div>
          <div className="font-medium">{report.classroom.name}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Semester</div>
          <div className="font-medium">
            {report.term.name} · {report.term.academicYear}
          </div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Rata-rata</div>
          <div className="text-lg font-semibold tabular-nums">{fmt(report.average)}</div>
        </div>
        <div>
          <div className="text-xs text-muted-foreground">Wali kelas</div>
          <div className="font-medium">{report.homeroomTeacher?.name ?? '—'}</div>
        </div>
      </div>
      <div className="hidden overflow-x-auto rounded-lg border md:block">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Mata pelajaran</th>
              <th className="px-3 py-2 text-right">KKM</th>
              <th className="px-3 py-2 text-right">Pengetahuan</th>
              <th className="px-3 py-2 text-right">Keterampilan</th>
              <th className="px-3 py-2 text-right">Akhir</th>
              <th className="px-3 py-2 text-center">Predikat</th>
              <th className="px-3 py-2">Deskripsi</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {report.subjects.map((s) => (
              <tr key={s.classSubjectId}>
                <td className="px-3 py-2 font-medium">{s.name}</td>
                <td className="px-3 py-2 text-right tabular-nums">{s.kkm}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(s.knowledge)}</td>
                <td className="px-3 py-2 text-right tabular-nums">{fmt(s.skill)}</td>
                <td
                  className={`px-3 py-2 text-right font-medium tabular-nums ${s.average !== null && s.average < s.kkm ? 'text-destructive' : ''}`}
                >
                  {fmt(s.average)}
                </td>
                <td className="px-3 py-2 text-center">{s.predicate ?? '—'}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">{s.description ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="flex flex-col divide-y rounded-lg border md:hidden">
        {report.subjects.map((s) => (
          <li key={s.classSubjectId} className="flex flex-col gap-1 p-3">
            <div className="flex items-start justify-between gap-2">
              <span className="font-medium">{s.name}</span>
              <span className="flex items-center gap-2">
                <span
                  className={`text-lg font-semibold tabular-nums ${s.average !== null && s.average < s.kkm ? 'text-destructive' : ''}`}
                >
                  {fmt(s.average)}
                </span>
                {s.predicate && <Badge variant="outline">{s.predicate}</Badge>}
              </span>
            </div>
            <div className="text-xs text-muted-foreground">
              KKM {s.kkm} · Pengetahuan {fmt(s.knowledge)} · Keterampilan {fmt(s.skill)}
            </div>
            {s.description && <p className="text-xs text-muted-foreground">{s.description}</p>}
          </li>
        ))}
      </ul>
      {report.attendance && (
        <div className="grid grid-cols-3 gap-3">
          {(
            [
              ['SICK', 'Sakit'],
              ['PERMIT', 'Izin'],
              ['ABSENT', 'Tanpa keterangan'],
            ] as const
          ).map(([k, label]) => (
            <div key={k} className="rounded-lg border p-3">
              <div className="text-xs text-muted-foreground">{label}</div>
              <div className="text-lg font-semibold tabular-nums">{report.attendance![k]} hari</div>
            </div>
          ))}
        </div>
      )}
      {report.extracurriculars.length > 0 && (
        <div className="rounded-lg border">
          <div className="border-b px-3 py-2 text-xs font-medium text-muted-foreground">
            Ekstrakurikuler
          </div>
          <ul className="divide-y">
            {report.extracurriculars.map((e) => (
              <li key={e.name} className="flex flex-col gap-0.5 px-3 py-2 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium">
                    {e.name}
                    {e.mandatory && (
                      <span className="ml-1.5 text-xs text-muted-foreground">(wajib)</span>
                    )}
                  </span>
                  <span>{e.predicate ? EXTRA_PREDICATE_LABEL[e.predicate] : '—'}</span>
                </div>
                {e.description && (
                  <span className="text-xs text-muted-foreground">{e.description}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="rounded-lg border p-3">
        <div className="text-xs text-muted-foreground">Kokurikuler</div>
        <p className="mt-1 text-sm whitespace-pre-line">{report.cocurricular ?? '—'}</p>
      </div>
      <div className="rounded-lg border p-3">
        <div className="text-xs text-muted-foreground">Catatan wali kelas</div>
        <p className="mt-1 text-sm whitespace-pre-line">{report.homeroomNote ?? '—'}</p>
      </div>
    </div>
  );
}
