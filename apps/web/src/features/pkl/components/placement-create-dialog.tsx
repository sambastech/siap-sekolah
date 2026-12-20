import { useMemo, useState } from 'react';

import { SearchableSelect } from '@/components/searchable-select';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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

import { usePklMutations } from '../hooks';
import { partnerOptionsList, teacherOptionsList, type PklOptions } from '../types';

export function CreatePlacementDialog({
  open,
  onOpenChange,
  opts,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  opts?: PklOptions;
}) {
  const m = usePklMutations();
  const activePeriod = opts?.periods.find((p) => p.isActive) ?? opts?.periods[0];
  const [periodId, setPeriodId] = useState(activePeriod?.id ?? '');
  const [partnerId, setPartnerId] = useState(opts?.partners[0]?.id ?? '');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [classFilter, setClassFilter] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [teacherId, setTeacherId] = useState('NONE');
  const [mentorName, setMentorName] = useState(opts?.partners[0]?.contactName ?? '');
  const [startDate, setStartDate] = useState(activePeriod?.startDate ?? '');
  const [endDate, setEndDate] = useState(activePeriod?.endDate ?? '');

  const classrooms = useMemo(() => {
    const set = new Set<string>();
    for (const s of opts?.students ?? []) {
      if (s.classroomName) set.add(s.classroomName);
    }
    return [...set].sort();
  }, [opts?.students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return (opts?.students ?? []).filter((s) => {
      if (classFilter !== 'ALL' && s.classroomName !== classFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.nis.toLowerCase().includes(q) ||
        (s.classroomName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [opts?.students, classFilter, studentSearch]);

  const visibleStudents = filteredStudents.slice(0, 60);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const toggleStudent = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const onPeriodChange = (id: string) => {
    setPeriodId(id);
    const found = opts?.periods.find((p) => p.id === id);
    if (found) {
      setStartDate(found.startDate);
      setEndDate(found.endDate);
    }
  };

  const onPartnerChange = (id: string) => {
    setPartnerId(id);
    const found = opts?.partners.find((p) => p.id === id);
    if (found?.contactName) setMentorName(found.contactName);
  };

  const submitting = m.createPlacement.isPending || m.createBulkPlacements.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Tambah Penempatan PKL</DialogTitle>
        </DialogHeader>
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (selectedIds.length === 0) return;
            const resolvedPeriod = periodId || activePeriod?.id;
            const resolvedPartner = partnerId || opts?.partners[0]?.id;
            const resolvedTeacher = teacherId !== 'NONE' ? teacherId : undefined;
            const payload = {
              periodId: resolvedPeriod,
              partnerId: resolvedPartner,
              teacherId: resolvedTeacher,
              mentorName: mentorName || undefined,
              startDate: startDate || activePeriod?.startDate,
              endDate: endDate || activePeriod?.endDate,
            };
            if (selectedIds.length === 1) {
              m.createPlacement.mutate(
                { ...payload, studentId: selectedIds[0] },
                { onSuccess: () => onOpenChange(false) },
              );
            } else {
              m.createBulkPlacements.mutate(
                { ...payload, studentIds: selectedIds },
                { onSuccess: () => onOpenChange(false) },
              );
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Periode PKL</Label>
              <Select value={periodId || activePeriod?.id || ''} onValueChange={onPeriodChange}>
                <SelectTrigger>
                  <SelectValue placeholder="Pilih periode" />
                </SelectTrigger>
                <SelectContent>
                  {opts?.periods.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Mitra DUDI</Label>
              <SearchableSelect
                value={partnerId || opts?.partners[0]?.id || ''}
                onValueChange={onPartnerChange}
                options={partnerOptionsList(opts)}
                placeholder="Pilih mitra DUDI"
                searchPlaceholder="Cari nama atau kota DUDI..."
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Guru Pembimbing</Label>
              <SearchableSelect
                value={teacherId}
                onValueChange={setTeacherId}
                options={teacherOptionsList(opts)}
                placeholder="Pilih guru pembimbing"
                searchPlaceholder="Cari nama atau NIP guru..."
              />
            </div>
            <div>
              <Label>Pembimbing Industri / Mentor</Label>
              <Input
                value={mentorName}
                onChange={(e) => setMentorName(e.target.value)}
                placeholder="Otomatis dari kontak DUDI"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Tanggal Mulai</Label>
              <Input
                type="date"
                value={startDate || activePeriod?.startDate || ''}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label>Tanggal Selesai</Label>
              <Input
                type="date"
                value={endDate || activePeriod?.endDate || ''}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>Pilih Siswa ({selectedIds.length} dipilih)</Label>
              <div className="flex gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() =>
                    setSelectedIds((prev) => [
                      ...new Set([...prev, ...visibleStudents.map((s) => s.id)]),
                    ])
                  }
                >
                  Pilih hasil ({visibleStudents.length})
                </Button>
                {selectedIds.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-xs"
                    onClick={() => setSelectedIds([])}
                  >
                    Kosongkan
                  </Button>
                )}
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <Input
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Cari nama atau NIS siswa..."
              />
              <Select value={classFilter} onValueChange={setClassFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Semua kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">Semua kelas</SelectItem>
                  {classrooms.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border bg-muted/20 p-2">
              {visibleStudents.map((s) => (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 text-sm hover:bg-accent"
                >
                  <Checkbox
                    checked={selectedSet.has(s.id)}
                    onCheckedChange={() => toggleStudent(s.id)}
                  />
                  <span className="flex-1 truncate">{s.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {s.nis} · {s.classroomName ?? '—'}
                  </span>
                </label>
              ))}
              {visibleStudents.length === 0 && (
                <p className="py-3 text-center text-xs text-muted-foreground">
                  Tidak ada siswa yang cocok.
                </p>
              )}
              {filteredStudents.length > 60 && (
                <p className="pt-1 text-center text-xs text-muted-foreground">
                  Menampilkan 60 dari {filteredStudents.length} siswa. Persempit dengan cari
                  nama/kelas.
                </p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={submitting || selectedIds.length === 0}>
              {submitting
                ? 'Menyimpan...'
                : selectedIds.length > 1
                  ? `Simpan (${selectedIds.length} Siswa)`
                  : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
