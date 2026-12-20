import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useInstitutionTerms } from '@/features/auth/use-institution-terms';
import { useCopyClassrooms } from '../hooks';
import type { AcademicYear } from '../types';
import type { Paginated } from '@/lib/api';

export function CopyClassroomsDialog({
  activeYearId,
  copyOpen,
  setCopyOpen,
  showMajors,
  yearsRes,
}: {
  activeYearId: string;
  copyOpen: boolean;
  setCopyOpen: React.Dispatch<React.SetStateAction<boolean>>;
  showMajors: boolean;
  yearsRes: Paginated<AcademicYear> | undefined;
}) {
  const terms = useInstitutionTerms();

  const [copySourceYearId, setCopySourceYearId] = useState(
    () => activeYearId || yearsRes?.data[0]?.id || '',
  );

  const [copyTargetYearId, setCopyTargetYearId] = useState(
    () => yearsRes?.data.find((y) => y.id !== copySourceYearId)?.id ?? '',
  );

  const [copyIncludeTeacher, setCopyIncludeTeacher] = useState(true);

  const copyMut = useCopyClassrooms();

  return (
    <Dialog open={copyOpen} onOpenChange={setCopyOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Salin kelas dari tahun ajaran lain</DialogTitle>
          <DialogDescription>
            Salin struktur kelas (nama, tingkat
            {showMajors ? `, dan ${terms.major.toLowerCase()}` : ''}) ke tahun ajaran baru tanpa
            input ulang. Kelas dengan nama yang sudah ada di tahun tujuan akan dilewati.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          {copyMut.error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{copyMut.error.message}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <Label htmlFor="copy-source-year">Dari tahun ajaran</Label>
            <Select value={copySourceYearId} onValueChange={setCopySourceYearId}>
              <SelectTrigger id="copy-source-year">
                <SelectValue placeholder="Pilih tahun ajaran sumber" />
              </SelectTrigger>
              <SelectContent>
                {(yearsRes?.data ?? []).map((y) => (
                  <SelectItem key={y.id} value={y.id}>
                    {y.name} {y.isActive ? '(Aktif)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="copy-target-year">Ke tahun ajaran</Label>
            <Select value={copyTargetYearId} onValueChange={setCopyTargetYearId}>
              <SelectTrigger id="copy-target-year">
                <SelectValue placeholder="Pilih tahun ajaran tujuan" />
              </SelectTrigger>
              <SelectContent>
                {(yearsRes?.data ?? [])
                  .filter((y) => y.id !== copySourceYearId)
                  .map((y) => (
                    <SelectItem key={y.id} value={y.id}>
                      {y.name} {y.isActive ? '(Aktif)' : ''}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox
              checked={copyIncludeTeacher}
              onCheckedChange={(v) => setCopyIncludeTeacher(v === true)}
            />
            <span>Ikutkan penugasan wali kelas</span>
          </label>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setCopyOpen(false)}
            disabled={copyMut.isPending}
          >
            Batal
          </Button>
          <Button
            type="button"
            disabled={
              copyMut.isPending ||
              !copySourceYearId ||
              !copyTargetYearId ||
              copySourceYearId === copyTargetYearId
            }
            onClick={() => {
              copyMut.mutate(
                {
                  sourceAcademicYearId: copySourceYearId,
                  targetAcademicYearId: copyTargetYearId,
                  includeHomeroomTeacher: copyIncludeTeacher,
                },
                {
                  onSuccess: (res) => {
                    setCopyOpen(false);
                    const skipped =
                      res.skippedCount > 0 ? ` (${res.skippedCount} sudah ada, dilewati)` : '';
                    toast.success(`${res.createdCount} kelas berhasil disalin${skipped}`);
                  },
                },
              );
            }}
          >
            {copyMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Salin kelas
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
