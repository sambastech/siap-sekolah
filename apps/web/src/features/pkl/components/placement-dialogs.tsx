import { useState } from 'react';

import { SearchableSelect } from '@/components/searchable-select';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { usePklMutations } from '../hooks';
import {
  PLACEMENT_STATUS_LABEL,
  partnerOptionsList,
  teacherOptionsList,
  type PklOptions,
  type PklPlacement,
  type PklPlacementStatus,
} from '../types';

export { CreatePlacementDialog } from './placement-create-dialog';

function previewPredicate(score: number): string {
  if (score >= 90) return 'A (Sangat Baik)';
  if (score >= 80) return 'B (Baik)';
  if (score >= 70) return 'C (Cukup)';
  return 'D (Kurang)';
}

export function EditPlacementDialog({
  placement,
  onClose,
  opts,
}: {
  placement: PklPlacement | null;
  onClose: () => void;
  opts?: PklOptions;
}) {
  const m = usePklMutations();
  const [partnerId, setPartnerId] = useState(placement?.partnerId ?? '');
  const [teacherId, setTeacherId] = useState(placement?.teacherId ?? 'NONE');
  const [mentorName, setMentorName] = useState(placement?.mentorName ?? '');
  const [startDate, setStartDate] = useState(placement?.startDate.slice(0, 10) ?? '');
  const [endDate, setEndDate] = useState(placement?.endDate.slice(0, 10) ?? '');
  const [status, setStatus] = useState<PklPlacementStatus>(placement?.status ?? 'REGISTERED');

  if (!placement) return null;

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Penempatan — {placement.student.name}</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            m.updatePlacement.mutate(
              {
                id: placement.id,
                body: {
                  partnerId: partnerId || placement.partnerId,
                  teacherId: teacherId !== 'NONE' ? teacherId : null,
                  mentorName,
                  startDate: startDate || placement.startDate.slice(0, 10),
                  endDate: endDate || placement.endDate.slice(0, 10),
                  status,
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <div>
            <Label>Mitra DUDI</Label>
            <SearchableSelect
              value={partnerId || placement.partnerId}
              onValueChange={setPartnerId}
              options={partnerOptionsList(opts)}
              searchPlaceholder="Cari mitra DUDI..."
            />
          </div>
          <div>
            <Label>Guru Pembimbing</Label>
            <SearchableSelect
              value={teacherId || 'NONE'}
              onValueChange={setTeacherId}
              options={teacherOptionsList(opts)}
              searchPlaceholder="Cari guru pembimbing..."
            />
          </div>
          <div>
            <Label>Mentor Industri</Label>
            <Input value={mentorName} onChange={(e) => setMentorName(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tanggal Mulai</Label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Tanggal Selesai</Label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={(v) => setStatus(v as PklPlacementStatus)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PLACEMENT_STATUS_LABEL) as PklPlacementStatus[]).map((k) => (
                  <SelectItem key={k} value={k}>
                    {PLACEMENT_STATUS_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={m.updatePlacement.isPending}>
              {m.updatePlacement.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function GradePlacementDialog({
  placement,
  onClose,
}: {
  placement: PklPlacement | null;
  onClose: () => void;
}) {
  const m = usePklMutations();
  const [schoolScore, setSchoolScore] = useState(
    placement?.schoolScore !== null && placement?.schoolScore !== undefined
      ? String(placement.schoolScore)
      : '',
  );
  const [industryScore, setIndustryScore] = useState(
    placement?.industryScore !== null && placement?.industryScore !== undefined
      ? String(placement.industryScore)
      : '',
  );
  const [notes, setNotes] = useState(placement?.notes ?? '');

  if (!placement) return null;

  const sNum = schoolScore !== '' ? Number(schoolScore) : null;
  const iNum = industryScore !== '' ? Number(industryScore) : null;
  const finalPreview =
    sNum !== null && iNum !== null ? Math.round((sNum + iNum) / 2) : (sNum ?? iNum);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Input Nilai PKL — {placement.student.name}</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            m.gradePlacement.mutate(
              {
                id: placement.id,
                body: {
                  schoolScore: sNum ?? undefined,
                  industryScore: iNum ?? undefined,
                  notes: notes || undefined,
                },
              },
              { onSuccess: onClose },
            );
          }}
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Nilai Pembimbing Sekolah (0–100)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={schoolScore}
                onChange={(e) => setSchoolScore(e.target.value)}
              />
            </div>
            <div>
              <Label>Nilai Pembimbing DUDI (0–100)</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={industryScore}
                onChange={(e) => setIndustryScore(e.target.value)}
              />
            </div>
          </div>
          {finalPreview !== null && !Number.isNaN(finalPreview) && (
            <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2 text-sm">
              <span className="text-muted-foreground">Pratinjau Nilai Akhir</span>
              <div className="flex items-center gap-2 font-semibold tabular-nums">
                <span>{finalPreview}</span>
                <Badge variant="secondary">{previewPredicate(finalPreview)}</Badge>
              </div>
            </div>
          )}
          <div>
            <Label>Catatan Penilaian</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={m.gradePlacement.isPending}>
              {m.gradePlacement.isPending ? 'Menyimpan...' : 'Simpan Nilai'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
