import { useMemo } from 'react';

import { DataTable, type DataTableColumn } from '@/components/data-table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { useExamAnalysis } from '../hooks';
import { difficultyLabel, discriminationLabel, TYPE_LABELS } from '../question-types';
import type { ExamAnalysis } from '../types';

type Item = ExamAnalysis['items'][number];

export function ItemAnalysisCard({ examId }: { examId: string }) {
  const { data, isLoading, error, refetch, isFetching } = useExamAnalysis(examId, true);
  const columns = useMemo<DataTableColumn<Item>[]>(
    () => [
      {
        id: 'number',
        header: 'No',
        className: 'tabular-nums w-12',
        sortValue: (i) => i.number,
        cell: (i) => i.number,
      },
      {
        id: 'prompt',
        header: 'Soal',
        mobile: 'title',
        hideable: false,
        cell: (i) => (
          <div className="max-w-md">
            <div className="line-clamp-2 text-sm">{i.prompt}</div>
            <div className="text-xs text-muted-foreground">{TYPE_LABELS[i.type]}</div>
          </div>
        ),
      },
      {
        id: 'difficulty',
        header: 'Tingkat kesukaran',
        sortValue: (i) => i.difficulty ?? -1,
        cell: (i) =>
          i.difficulty === null ? (
            '—'
          ) : (
            <span className="flex items-center gap-2 tabular-nums">
              {i.difficulty.toFixed(2)}
              <Badge variant="outline">{difficultyLabel(i.difficulty)}</Badge>
            </span>
          ),
      },
      {
        id: 'discrimination',
        header: 'Daya beda',
        sortValue: (i) => i.discrimination ?? -2,
        cell: (i) =>
          i.discrimination === null ? (
            '—'
          ) : (
            <span className="flex items-center gap-2 tabular-nums">
              {i.discrimination.toFixed(2)}
              <Badge variant={i.discrimination < 0.2 ? 'destructive' : 'outline'}>
                {discriminationLabel(i.discrimination)}
              </Badge>
            </span>
          ),
      },
    ],
    [],
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Analisis butir soal</CardTitle>
        <CardDescription>
          {data
            ? data.groupSize
              ? `Dari ${data.participants} siswa yang nilainya final; kelompok atas & bawah masing-masing ${data.groupSize} siswa (27%).`
              : `Dari ${data.participants} siswa. Daya beda butuh minimal 4 siswa.`
            : 'Kesukaran = rata-rata skor butir; daya beda = selisih kelompok atas dan bawah.'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <DataTable
          data={data?.items ?? []}
          columns={columns}
          getRowId={(i) => i.questionId}
          isLoading={isLoading}
          error={error}
          onRetry={() => void refetch()}
          onRefresh={() => void refetch()}
          isRefreshing={isFetching && !isLoading}
          emptyMessage="Belum ada soal."
        />
      </CardContent>
    </Card>
  );
}
