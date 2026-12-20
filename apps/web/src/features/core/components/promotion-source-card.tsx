import { Users } from 'lucide-react';
import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PromotionState } from './use-promotion-state';

export function PromotionSourceCard({ promotion }: { promotion: PromotionState }) {
  const {
    candidates,
    isFinalGrade,
    resolvedSourceYearId,
    setExcludedIds,
    setPage,
    setSearch,
    setSourceClassroomId,
    setSourceYearId,
    setTargetClassroomId,
    sourceClassroomId,
    sourceClassroomObj,
    sourceClassrooms,
    years,
  } = promotion;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="tabular-nums">
            Langkah 1
          </Badge>
          <CardTitle className="text-base">Pilih kelas asal</CardTitle>
        </div>
        <CardDescription>
          Tentukan tahun ajaran dan kelas asal yang siswanya akan diproses.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="promo-source-year">Tahun ajaran asal</Label>
          <Select
            value={resolvedSourceYearId}
            onValueChange={(v) => {
              setSourceYearId(v);
              setSourceClassroomId('');
              setTargetClassroomId('');
              setExcludedIds(new Set());
            }}
          >
            <SelectTrigger id="promo-source-year">
              <SelectValue placeholder="Pilih tahun ajaran asal" />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y.id} value={y.id}>
                  {y.name} {y.isActive ? '(Aktif)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="promo-source-class">Kelas asal</Label>
          <SearchableSelect
            id="promo-source-class"
            value={sourceClassroomId}
            onValueChange={(v) => {
              setSourceClassroomId(v);
              setTargetClassroomId('');
              setExcludedIds(new Set());
              setSearch('');
              setPage(1);
            }}
            options={sourceClassrooms.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.pendingCount} belum diproses)`,
            }))}
            placeholder="Pilih kelas asal..."
            searchPlaceholder="Cari nama kelas..."
            emptyMessage="Kelas tidak ditemukan."
          />
        </div>

        {sourceClassroomObj && (
          <div className="flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
            <Users className="size-4 shrink-0" aria-hidden="true" />
            <span>
              Kelas <strong>{sourceClassroomObj.name}</strong> memiliki{' '}
              <strong>{candidates.length} siswa aktif</strong>.
              {isFinalGrade && ' Tingkat ini adalah tingkat akhir (gunakan mode Luluskan siswa).'}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
