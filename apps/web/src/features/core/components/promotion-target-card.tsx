import { Link } from 'react-router';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PromotionState, UiActionMode } from './use-promotion-state';

export function PromotionTargetCard({ promotion }: { promotion: PromotionState }) {
  const {
    availableTargetYears,
    isFinalGrade,
    resolvedMode,
    resolvedTargetClassroomId,
    resolvedTargetYearId,
    setMode,
    setStartDate,
    setTargetClassroomId,
    setTargetYearId,
    sourceClassroomId,
    sourceClassroomObj,
    sourceYearObj,
    startDate,
    targetClassrooms,
    targetYearObj,
  } = promotion;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="tabular-nums">
            Langkah 2
          </Badge>
          <CardTitle className="text-base">Tentukan tujuan / aksi</CardTitle>
        </div>
        <CardDescription>
          Mode <strong>Naik kelas</strong> otomatis mengunci kelas tujuan sejalur di tahun ajaran
          baru.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="promo-mode">Jenis aksi</Label>
            <Select
              value={resolvedMode}
              onValueChange={(v) => {
                setMode(v as UiActionMode);
                setTargetClassroomId('');
              }}
            >
              <SelectTrigger id="promo-mode">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PROMOTE" disabled={isFinalGrade}>
                  Naik kelas (TA baru · sejalur)
                </SelectItem>
                <SelectItem value="GRADUATE" disabled={!!sourceClassroomId && !isFinalGrade}>
                  Luluskan siswa (alumni)
                </SelectItem>
                <SelectItem value="TRANSFER">Pindah rombel / koreksi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="promo-start-date">
              {resolvedMode === 'GRADUATE' ? 'Tanggal kelulusan' : 'Tanggal mulai kelas baru'}
            </Label>
            <Input
              id="promo-start-date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
        </div>

        {resolvedMode !== 'GRADUATE' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="promo-target-year">
                Tahun ajaran tujuan {resolvedMode === 'PROMOTE' && '(terbaru)'}
              </Label>
              <Select
                value={resolvedTargetYearId}
                onValueChange={(v) => {
                  setTargetYearId(v);
                  setTargetClassroomId('');
                }}
                disabled={availableTargetYears.length === 0}
              >
                <SelectTrigger id="promo-target-year">
                  <SelectValue
                    placeholder={
                      resolvedMode === 'PROMOTE'
                        ? 'Belum ada TA lebih baru'
                        : 'Pilih tahun ajaran tujuan'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {availableTargetYears.map((y) => (
                    <SelectItem key={y.id} value={y.id}>
                      {y.name} {y.isActive ? '(Aktif)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="promo-target-class">
                Kelas tujuan {resolvedMode === 'PROMOTE' && '(sejalur)'}
              </Label>
              <SearchableSelect
                id="promo-target-class"
                value={resolvedTargetClassroomId}
                onValueChange={setTargetClassroomId}
                options={targetClassrooms.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.studentCount} siswa)`,
                }))}
                placeholder="Pilih kelas tujuan..."
                searchPlaceholder="Cari kelas tujuan..."
                emptyMessage={
                  resolvedMode === 'PROMOTE'
                    ? 'Tidak ada kelas sejalur di tingkat berikutnya.'
                    : 'Kelas tujuan tidak ditemukan.'
                }
              />
            </div>
          </div>
        ) : (
          <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            Status siswa yang dicentang akan berubah menjadi <strong>Lulus (Alumni)</strong>.
            Histori kelas, absensi, dan tunggakan (jika ada) tetap tersimpan.
          </div>
        )}

        {resolvedMode === 'PROMOTE' && availableTargetYears.length === 0 && (
          <p className="text-xs text-amber-700 dark:text-amber-300">
            Belum ada tahun ajaran yang lebih baru dari {sourceYearObj?.name}.{' '}
            <Link to="/core/academic-years" className="font-medium underline">
              Tambah tahun ajaran baru
            </Link>
            .
          </p>
        )}

        {resolvedMode === 'PROMOTE' &&
          resolvedTargetYearId &&
          sourceClassroomObj &&
          !isFinalGrade &&
          targetClassrooms.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Belum ada kelas sejalur di {targetYearObj?.name} untuk tingkat berikutnya.{' '}
              <Link to="/core/classrooms" className="font-medium text-primary underline">
                Buat kelas tujuan
              </Link>
              .
            </p>
          )}
      </CardContent>
    </Card>
  );
}
