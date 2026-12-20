import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import type { PpdbApplicantsState } from './use-ppdb-applicants-state';

export function EnrollApplicantDialog({ applicants }: { applicants: PpdbApplicantsState }) {
  const {
    eClassroomId,
    eNis,
    enrollClassrooms,
    enrollMut,
    enrollTarget,
    setEClassroomId,
    setENis,
    setEnrollTarget,
  } = applicants;

  return (
    <Dialog open={!!enrollTarget} onOpenChange={(o) => !o && setEnrollTarget(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Daftarkan Sebagai Siswa Aktif</DialogTitle>
          <DialogDescription>
            Konversi {enrollTarget?.fullName} ({enrollTarget?.registrationNo}) menjadi data siswa di
            modul Data Sekolah.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!enrollTarget) return;
            enrollMut.mutate({
              id: enrollTarget.id,
              nis: eNis.trim(),
              classroomId: eClassroomId === 'NONE' ? undefined : eClassroomId,
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="e-nis">NIS Siswa Baru</Label>
            <Input
              id="e-nis"
              required
              value={eNis}
              onChange={(e) => setENis(e.target.value)}
              placeholder="Misal: 20260001"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Penempatan Kelas (opsional)</Label>
            <Select value={eClassroomId} onValueChange={setEClassroomId}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Belum ditempatkan ke kelas</SelectItem>
                {enrollClassrooms.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEnrollTarget(null)}>
              Batal
            </Button>
            <Button type="submit" disabled={enrollMut.isPending}>
              {enrollMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Konversi Jadi Siswa
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
