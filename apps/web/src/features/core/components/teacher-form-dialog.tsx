import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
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
import { api } from '@/lib/api';
import type { TeacherRow } from '../types';

export function TeacherFormDialog({
  editing,
  formOpen,
  setFormOpen,
}: {
  editing: TeacherRow | null;
  formOpen: boolean;
  setFormOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const qc = useQueryClient();
  const [fName, setFName] = useState(editing?.name ?? '');

  const [fGender, setFGender] = useState<'MALE' | 'FEMALE'>(editing?.gender ?? 'MALE');

  const [fNip, setFNip] = useState(editing?.nip ?? '');

  const [fNuptk, setFNuptk] = useState(editing?.nuptk ?? '');

  const [fPhone, setFPhone] = useState(editing?.phone ?? '');

  const [fEmail, setFEmail] = useState(editing?.email ?? '');

  const [fEmployment, setFEmployment] = useState(editing?.employmentType ?? '');

  const [fSubject, setFSubject] = useState(editing?.subjectSpecialty ?? '');

  const [fStatus, setFStatus] = useState<'ACTIVE' | 'INACTIVE'>(editing?.status ?? 'ACTIVE');

  const saveMut = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      editing
        ? api.patch(`/core/teachers/${editing.id}`, payload)
        : api.post('/core/teachers', payload),
    onSuccess: () => {
      toast.success(editing ? 'Data guru diperbarui' : 'Data guru ditambahkan');
      setFormOpen(false);
      void qc.invalidateQueries({ queryKey: ['core', 'teachers'] });
      void qc.invalidateQueries({ queryKey: ['core', 'classrooms'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Gagal menyimpan data guru');
    },
  });

  return (
    <Dialog open={formOpen} onOpenChange={setFormOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{editing ? 'Ubah Data Guru' : 'Tambah Guru'}</DialogTitle>
          <DialogDescription>
            Lengkapi identitas guru sekolah. Akun login dapat dibuat setelah data guru tersimpan.
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            saveMut.mutate({
              name: fName.trim(),
              gender: fGender,
              nip: fNip.trim() || null,
              nuptk: fNuptk.trim() || null,
              phone: fPhone.trim() || null,
              email: fEmail.trim() || null,
              employmentType: fEmployment.trim() || null,
              subjectSpecialty: fSubject.trim() || null,
              status: fStatus,
            });
          }}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-name">Nama Lengkap</Label>
              <Input
                id="t-name"
                required
                value={fName}
                onChange={(e) => setFName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Jenis Kelamin</Label>
              <Select value={fGender} onValueChange={(v) => setFGender(v as 'MALE' | 'FEMALE')}>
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
              <Label htmlFor="t-nip">NIP (opsional)</Label>
              <Input id="t-nip" value={fNip} onChange={(e) => setFNip(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-nuptk">NUPTK (opsional)</Label>
              <Input id="t-nuptk" value={fNuptk} onChange={(e) => setFNuptk(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-emp">Status Kepegawaian</Label>
              <Input
                id="t-emp"
                value={fEmployment}
                onChange={(e) => setFEmployment(e.target.value)}
                placeholder="PNS / PPPK / GTY / Honorer"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-subj">Bidang / Mapel</Label>
              <Input
                id="t-subj"
                value={fSubject}
                onChange={(e) => setFSubject(e.target.value)}
                placeholder="Misal: Matematika"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-phone">No. HP (opsional)</Label>
              <Input id="t-phone" value={fPhone} onChange={(e) => setFPhone(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="t-email">Email (opsional)</Label>
              <Input
                id="t-email"
                type="email"
                value={fEmail}
                onChange={(e) => setFEmail(e.target.value)}
              />
            </div>
          </div>
          {editing && (
            <div className="flex flex-col gap-1.5">
              <Label>Status Guru</Label>
              <Select value={fStatus} onValueChange={(v) => setFStatus(v as 'ACTIVE' | 'INACTIVE')}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" disabled={saveMut.isPending}>
              {saveMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
