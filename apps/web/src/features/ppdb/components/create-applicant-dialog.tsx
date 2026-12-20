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

export function CreateApplicantDialog({ applicants }: { applicants: PpdbApplicantsState }) {
  const {
    cGender,
    cGuardianName,
    cGuardianPhone,
    cMajorId,
    cName,
    cNisn,
    cPeriodId,
    cPhone,
    cPrevSchool,
    cTrackId,
    createMut,
    createOpen,
    options,
    overview,
    selectedPeriodTracks,
    setCGender,
    setCGuardianName,
    setCGuardianPhone,
    setCMajorId,
    setCName,
    setCNisn,
    setCPeriodId,
    setCPhone,
    setCPrevSchool,
    setCTrackId,
    setCreateOpen,
    terms,
  } = applicants;

  return (
    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Input Pendaftar SPMB</DialogTitle>
          <DialogDescription>
            Untuk pendaftaran langsung (offline) melalui panitia SPMB.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            createMut.mutate({
              periodId: cPeriodId,
              trackId: cTrackId === 'NONE' ? undefined : cTrackId,
              majorId: cMajorId === 'NONE' ? undefined : cMajorId,
              fullName: cName.trim(),
              nisn: cNisn.trim() || undefined,
              gender: cGender,
              previousSchool: cPrevSchool.trim() || undefined,
              phone: cPhone.trim() || undefined,
              guardianName: cGuardianName.trim(),
              guardianPhone: cGuardianPhone.trim() || undefined,
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label>Gelombang SPMB</Label>
            <Select
              value={cPeriodId}
              onValueChange={(v) => {
                setCPeriodId(v);
                setCTrackId('NONE');
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih gelombang" />
              </SelectTrigger>
              <SelectContent>
                {overview?.periods.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Jalur Pendaftaran</Label>
              <Select value={cTrackId} onValueChange={setCTrackId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Umum / Tanpa Jalur</SelectItem>
                  {selectedPeriodTracks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {terms.usesMajors && (options?.majors.length ?? 0) > 0 && (
              <div className="flex flex-col gap-1.5">
                <Label>Pilihan {terms.major}</Label>
                <Select value={cMajorId} onValueChange={setCMajorId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Tidak ada / Umum</SelectItem>
                    {options?.majors.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.code} — {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-name">Nama Lengkap</Label>
              <Input
                id="c-name"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Jenis Kelamin</Label>
              <Select value={cGender} onValueChange={(v) => setCGender(v as 'MALE' | 'FEMALE')}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Laki-laki</SelectItem>
                  <SelectItem value="FEMALE">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-nisn">NISN (opsional)</Label>
              <Input id="c-nisn" value={cNisn} onChange={(e) => setCNisn(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-prev">Asal Sekolah (opsional)</Label>
              <Input
                id="c-prev"
                value={cPrevSchool}
                onChange={(e) => setCPrevSchool(e.target.value)}
                placeholder={terms.previousSchoolHint}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-gname">Nama Orang Tua / Wali</Label>
              <Input
                id="c-gname"
                required
                value={cGuardianName}
                onChange={(e) => setCGuardianName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="c-gphone">No. HP Wali (opsional)</Label>
              <Input
                id="c-gphone"
                value={cGuardianPhone}
                onChange={(e) => setCGuardianPhone(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="c-phone">No. HP Siswa (opsional)</Label>
            <Input id="c-phone" value={cPhone} onChange={(e) => setCPhone(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={!cPeriodId || createMut.isPending}>
              {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan Pendaftar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
