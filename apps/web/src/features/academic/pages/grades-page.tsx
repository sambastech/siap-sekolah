import { ExcelImportButton } from '@/components/excel-import-button';
import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useUrlState } from '@/hooks/use-url-state';

import { GradeSheetEditor } from '../components/grade-sheet-editor';
import { useAcademicOptions, useAssignments, useGradeSheet } from '../hooks';

export function Component() {
  const options = useAcademicOptions();
  const assignments = useAssignments();
  const [termParam, setTerm] = useUrlState('term', '');
  const [csParam, setCs] = useUrlState('cs', '');
  const termId = termParam || options.data?.currentTermId || '';
  const list = assignments.data ?? [];
  const csId = csParam || list.find((a) => a.canEdit)?.id || list[0]?.id || '';
  const sheet = useGradeSheet(csId, termId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Input nilai"
        description="Nilai pengetahuan, keterampilan, dan deskripsi per mapel"
      />
      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-[2fr_1fr]">
          <div className="flex flex-col gap-2">
            <Label htmlFor="grade-cs">Kelas & mata pelajaran</Label>
            <SearchableSelect
              id="grade-cs"
              value={csId}
              onValueChange={setCs}
              placeholder={assignments.isLoading ? 'Memuat...' : 'Pilih mapel'}
              searchPlaceholder="Cari kelas atau mapel..."
              options={list.map((a) => ({
                value: a.id,
                label: `${a.classroom.name} · ${a.subject.name}`,
                description: a.canEdit ? 'Bisa diisi' : 'Hanya lihat',
              }))}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="grade-term">Semester</Label>
            <SearchableSelect
              id="grade-term"
              value={termId}
              onValueChange={setTerm}
              placeholder="Pilih semester"
              searchPlaceholder="Cari..."
              options={(options.data?.terms ?? []).map((t) => ({ value: t.id, label: t.name }))}
            />
          </div>
        </CardContent>
      </Card>
      {assignments.error && (
        <QueryError error={assignments.error} onRetry={() => void assignments.refetch()} />
      )}
      {!assignments.isLoading && !list.length && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Belum ada mapel yang bisa Anda lihat. Minta admin mengatur pembagian mengajar.
          </CardContent>
        </Card>
      )}
      {options.data && !options.data.terms.length && (
        <Card>
          <CardContent className="py-10 text-center text-sm text-muted-foreground">
            Tahun ajaran aktif belum punya semester. Tambahkan semester di Data Sekolah.
          </CardContent>
        </Card>
      )}
      {sheet.error && <QueryError error={sheet.error} onRetry={() => void sheet.refetch()} />}
      {csId && termId && !sheet.error && (
        <Card>
          <CardHeader className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex flex-col gap-1.5">
              <CardTitle className="flex flex-wrap items-center gap-2 text-base">
                {sheet.data
                  ? `${sheet.data.classSubject.subject.name} · ${sheet.data.classSubject.classroom.name}`
                  : 'Memuat...'}
                {sheet.data && !sheet.data.canEdit && (
                  <Badge variant="secondary">Hanya lihat</Badge>
                )}
              </CardTitle>
              {sheet.data && (
                <CardDescription>
                  KKM {sheet.data.classSubject.kkm} · {sheet.data.term.name}
                  {sheet.data.classSubject.teacher
                    ? ` · ${sheet.data.classSubject.teacher.name}`
                    : ''}
                </CardDescription>
              )}
            </div>
            {sheet.data?.canEdit && (
              <ExcelImportButton
                title="Import Nilai (Excel)"
                description="Unduh template berisi daftar siswa kelas ini (nilai yang sudah ada ikut terisi), isi kolom pengetahuan, keterampilan, dan deskripsi, lalu unggah. Baris tanpa nilai dilewati; siswa yang rapornya sudah terbit tidak diubah."
                templatePath={`/academic/grades/import/template?classSubjectId=${csId}&termId=${termId}`}
                templateFilename="template-nilai.xlsx"
                importPath={`/academic/grades/import?classSubjectId=${csId}&termId=${termId}`}
                invalidateKey={['academic', 'sheet', csId, termId]}
              />
            )}
          </CardHeader>
          <CardContent>
            {sheet.data ? (
              <GradeSheetEditor
                key={`${csId}-${termId}-${sheet.dataUpdatedAt}`}
                sheet={sheet.data}
              />
            ) : (
              <Skeleton className="h-48 w-full" />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
