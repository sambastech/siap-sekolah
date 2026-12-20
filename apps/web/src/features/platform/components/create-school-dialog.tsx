import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { api, ApiError } from '@/lib/api';
import { INSTITUTION_TYPE_OPTIONS, type InstitutionType } from '@/lib/institution';
import { type BootstrapResult, SCHOOL_MODULE_LABELS } from '../types';

export function CreateSchoolDialog({
  createOpen,
  setCreateOpen,
}: {
  createOpen: boolean;
  setCreateOpen: React.Dispatch<React.SetStateAction<boolean>>;
}) {
  const qc = useQueryClient();

  const [name, setName] = useState('');

  const [slug, setSlug] = useState('');

  const [slugEdited, setSlugEdited] = useState(false);

  const [timezone, setTimezone] = useState('Asia/Jakarta');

  const [npsn, setNpsn] = useState('');

  const [institutionType, setInstitutionType] = useState<InstitutionType>('smk');

  const [modules, setModules] = useState<string[]>(['core', 'finance', 'attendance', 'blog']);

  const [adminName, setAdminName] = useState('');

  const [adminEmail, setAdminEmail] = useState('');

  const [createdResult, setCreatedResult] = useState<BootstrapResult | null>(null);

  const createMut = useMutation({
    mutationFn: (payload: {
      name: string;
      slug: string;
      timezone: string;
      npsn?: string;
      institutionType: InstitutionType;
      modules: string[];
      adminEmail: string;
      adminName: string;
    }) => api.post<BootstrapResult>('/platform/schools', payload),
    onSuccess: (res) => {
      setCreatedResult(res);
      toast.success(`Sekolah "${name}" berhasil dibuat`);
      void qc.invalidateQueries({ queryKey: ['platform'] });
    },
  });

  const toggleModule = (key: string, checked: boolean) => {
    setModules((prev) => (checked ? [...new Set([...prev, key])] : prev.filter((k) => k !== key)));
  };

  return (
    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah Sekolah Baru</DialogTitle>
          <DialogDescription>
            Membuat unit sekolah baru beserta modul aktif dan akun admin sekolah.
          </DialogDescription>
        </DialogHeader>

        {createdResult ? (
          <div className="flex flex-col gap-4 py-2">
            <Alert>
              <CheckCircle2 className="size-4 text-emerald-600" />
              <AlertTitle>Sekolah berhasil dibuat</AlertTitle>
              <AlertDescription className="mt-2 flex flex-col gap-1 text-xs">
                <div>
                  Slug: <strong className="font-mono">{createdResult.slug}</strong>
                </div>
                <div>
                  Email Admin: <strong className="font-mono">{createdResult.adminEmail}</strong>
                </div>
                {createdResult.temporaryPassword && (
                  <div className="mt-1 rounded border bg-muted p-2">
                    Sandi sementara (simpan sekarang, hanya tampil sekali):{' '}
                    <strong className="font-mono text-sm select-all">
                      {createdResult.temporaryPassword}
                    </strong>
                  </div>
                )}
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button type="button" onClick={() => setCreateOpen(false)}>
                Selesai
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              createMut.mutate({
                name: name.trim(),
                slug: slug.trim(),
                timezone,
                npsn: npsn.trim() || undefined,
                institutionType,
                modules,
                adminEmail: adminEmail.trim(),
                adminName: adminName.trim(),
              });
            }}
          >
            {createMut.error && (
              <Alert variant="destructive">
                <AlertCircle className="size-4" />
                <AlertDescription className="space-y-1">
                  <p>{createMut.error.message}</p>
                  {createMut.error instanceof ApiError &&
                    createMut.error.details &&
                    createMut.error.details.length > 0 && (
                      <ul className="list-disc pl-4 text-xs">
                        {createMut.error.details.flatMap((d) =>
                          d.messages.map((msg, idx) => (
                            <li key={`${d.field}-${idx}`}>
                              <span className="font-medium">{d.field}</span>: {msg}
                            </li>
                          )),
                        )}
                      </ul>
                    )}
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-school-name">Nama Sekolah</Label>
                <Input
                  id="new-school-name"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!slugEdited) setSlug(slugifyName(e.target.value));
                  }}
                  placeholder="Misal: SD Negeri 1 Contoh"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-school-slug">Slug</Label>
                <Input
                  id="new-school-slug"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(
                      e.target.value
                        .toLowerCase()
                        .replace(/[^a-z0-9-]+/g, '-')
                        .replace(/^-+/, ''),
                    );
                  }}
                  placeholder="sdn-1-contoh"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-school-tz">Zona Waktu</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger id="new-school-tz" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Asia/Jakarta">WIB (Asia/Jakarta)</SelectItem>
                    <SelectItem value="Asia/Makassar">WITA (Asia/Makassar)</SelectItem>
                    <SelectItem value="Asia/Jayapura">WIT (Asia/Jayapura)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-school-npsn">NPSN (opsional)</Label>
                <Input
                  id="new-school-npsn"
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value)}
                  placeholder="8 digit angka"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-school-type">Jenjang</Label>
              <Select
                value={institutionType}
                onValueChange={(v) => setInstitutionType(v as InstitutionType)}
              >
                <SelectTrigger id="new-school-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INSTITUTION_TYPE_OPTIONS.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      {o.label} — {o.description} ({o.ministry})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Modul Aktif</Label>
                <span className="text-xs text-muted-foreground">
                  {modules.filter((k) => k !== 'core').length} dari{' '}
                  {Object.keys(SCHOOL_MODULE_LABELS).length - 1} modul dipilih
                </span>
              </div>
              <div className="grid max-h-52 grid-cols-2 gap-2 overflow-y-auto rounded-md border p-3">
                {Object.entries(SCHOOL_MODULE_LABELS)
                  .filter(([key]) => key !== 'core')
                  .map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={modules.includes(key)}
                        onCheckedChange={(c) => toggleModule(key, c === true)}
                      />
                      {label}
                    </label>
                  ))}
              </div>
              <p className="text-xs text-muted-foreground">
                Modul Data Sekolah (core) selalu aktif secara bawaan.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-admin-name">Nama Admin Sekolah</Label>
                <Input
                  id="new-admin-name"
                  required
                  value={adminName}
                  onChange={(e) => setAdminName(e.target.value)}
                  placeholder="Admin Sekolah"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="new-admin-email">Email Admin Sekolah</Label>
                <Input
                  id="new-admin-email"
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  placeholder="admin@sekolah.sch.id"
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={createMut.isPending}>
                {createMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
                Buat Sekolah
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}
