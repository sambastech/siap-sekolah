import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

import { useAlumniRecap } from '../api';
import { ACTIVITIES, ACTIVITY_LABEL, absorbed, pct } from '../types';

export function RecapCard({ year }: { year?: number }) {
  const q = useAlumniRecap(year);
  if (!year) return null;
  if (q.isLoading) return <Skeleton className="h-40 w-full" />;
  if (!q.data) return null;
  const rows = [...q.data.rows, { major: 'Total', ...q.data.total }];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Keterserapan lulusan {year}</CardTitle>
        <p className="text-sm text-muted-foreground">
          BMW = bekerja, melanjutkan studi, atau wirausaha. Persentase dihitung dari seluruh
          lulusan, termasuk yang belum mengisi.
        </p>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground">
            <tr className="border-b">
              <th className="py-2 pr-3 font-medium">Jurusan</th>
              <th className="px-2 py-2 text-right font-medium">Lulusan</th>
              <th className="px-2 py-2 text-right font-medium">Mengisi</th>
              {ACTIVITIES.map((a) => (
                <th key={a} className="px-2 py-2 text-right font-medium">
                  {ACTIVITY_LABEL[a]}
                </th>
              ))}
              <th className="px-2 py-2 text-right font-medium">Sesuai jurusan</th>
              <th className="py-2 pl-2 text-right font-medium">BMW</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.major}
                className={`border-b last:border-0 ${r.major === 'Total' ? 'font-semibold' : ''}`}
              >
                <td className="py-2 pr-3">{r.major}</td>
                <td className="px-2 py-2 text-right tabular-nums">{r.total}</td>
                <td className="px-2 py-2 text-right tabular-nums">
                  {r.filled} ({pct(r.filled, r.total)})
                </td>
                {ACTIVITIES.map((a) => (
                  <td key={a} className="px-2 py-2 text-right tabular-nums">
                    {r.counts[a]}
                  </td>
                ))}
                <td className="px-2 py-2 text-right tabular-nums">{r.relevant}</td>
                <td className="py-2 pl-2 text-right tabular-nums">{pct(absorbed(r), r.total)}</td>
              </tr>
            ))}
            {q.data.rows.length === 0 && (
              <tr>
                <td
                  colSpan={ACTIVITIES.length + 5}
                  className="py-6 text-center text-muted-foreground"
                >
                  Belum ada lulusan pada tahun ini.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}
