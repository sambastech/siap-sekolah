import { Loader2 } from 'lucide-react';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { type PpdbPeriodStatus } from '../types';
import type { PpdbDashboardState } from './use-ppdb-dashboard-state';

export function PeriodFormDialog({ dashboard }: { dashboard: PpdbDashboardState }) {
  const {
    createPeriodMut,
    options,
    pAcademicYearId,
    pAnnounce,
    pDesc,
    pEnd,
    pName,
    pPublic,
    pRequirements,
    pStart,
    pStatus,
    periodOpen,
    setPAcademicYearId,
    setPAnnounce,
    setPDesc,
    setPEnd,
    setPName,
    setPPublic,
    setPRequirements,
    setPStart,
    setPStatus,
    setPeriodOpen,
  } = dashboard;

  return (
    <Dialog open={periodOpen} onOpenChange={setPeriodOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buat Gelombang SPMB</DialogTitle>
          <DialogDescription>
            Tentukan tahun ajaran, jadwal pendaftaran, dan syarat berkas SPMB.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            createPeriodMut.mutate({
              academicYearId: pAcademicYearId,
              name: pName.trim(),
              description: pDesc.trim() || undefined,
              registrationStart: pStart,
              registrationEnd: pEnd,
              announcementDate: pAnnounce || undefined,
              status: pStatus,
              isPublicOpen: pPublic,
              requirements: pRequirements
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
            });
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label>Tahun Ajaran</Label>
            <Select value={pAcademicYearId} onValueChange={setPAcademicYearId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pilih tahun ajaran" />
              </SelectTrigger>
              <SelectContent>
                {options?.academicYears.map((ay) => (
                  <SelectItem key={ay.id} value={ay.id}>
                    {ay.name} {ay.isActive ? '(Aktif)' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ppdb-period-name">Nama Gelombang</Label>
            <Input
              id="ppdb-period-name"
              required
              value={pName}
              onChange={(e) => setPName(e.target.value)}
              placeholder="Misal: SPMB 2026/2027 - Gelombang 1"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ppdb-start">Mulai Daftar</Label>
              <Input
                id="ppdb-start"
                type="date"
                required
                value={pStart}
                onChange={(e) => setPStart(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ppdb-end">Tutup Daftar</Label>
              <Input
                id="ppdb-end"
                type="date"
                required
                value={pEnd}
                onChange={(e) => setPEnd(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="ppdb-announce">Pengumuman</Label>
              <Input
                id="ppdb-announce"
                type="date"
                value={pAnnounce}
                onChange={(e) => setPAnnounce(e.target.value)}
              />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Status Awal</Label>
            <Select value={pStatus} onValueChange={(v) => setPStatus(v as PpdbPeriodStatus)}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="OPEN">Dibuka Sekarang</SelectItem>
                <SelectItem value="DRAFT">Draf (Belum Dibuka)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ppdb-reqs">Syarat Berkas (pisahkan dengan koma)</Label>
            <Input
              id="ppdb-reqs"
              value={pRequirements}
              onChange={(e) => setPRequirements(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ppdb-desc">Keterangan (opsional)</Label>
            <Input
              id="ppdb-desc"
              value={pDesc}
              onChange={(e) => setPDesc(e.target.value)}
              placeholder="Informasi singkat untuk calon pendaftar"
            />
          </div>
          <label className="flex items-center gap-2 pt-1 text-sm">
            <Checkbox checked={pPublic} onCheckedChange={(c) => setPPublic(c === true)} />
            Tampilkan di formulir pendaftaran online publik
          </label>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setPeriodOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={!pAcademicYearId || createPeriodMut.isPending}>
              {createPeriodMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan Gelombang
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
