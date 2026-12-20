import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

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
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import { SA_MODULES, type SaPlan } from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaPlanDialog({
  saPath,
  open,
  onOpenChange,
  editingPlan,
}: {
  saPath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingPlan: SaPlan | null;
}) {
  const qc = useQueryClient();
  const isEdit = Boolean(editingPlan);

  const [code, setCode] = useState(editingPlan?.code ?? '');
  const [name, setName] = useState(editingPlan?.name ?? '');
  const [description, setDescription] = useState(editingPlan?.description ?? '');
  const [monthlyPrice, setMonthlyPrice] = useState(String(editingPlan?.monthlyPrice ?? 250000));
  const [yearlyPrice, setYearlyPrice] = useState(String(editingPlan?.yearlyPrice ?? 2500000));
  const [maxStudents, setMaxStudents] = useState(
    editingPlan?.maxStudents !== null && editingPlan?.maxStudents !== undefined
      ? String(editingPlan.maxStudents)
      : '',
  );
  const [trialDays, setTrialDays] = useState(String(editingPlan?.trialDays ?? 14));
  const [sortOrder, setSortOrder] = useState(String(editingPlan?.sortOrder ?? 0));
  const [allowCustomDomain, setAllowCustomDomain] = useState(
    editingPlan?.allowCustomDomain ?? false,
  );
  const [isPublic, setIsPublic] = useState(editingPlan?.isPublic ?? true);
  const [isActive, setIsActive] = useState(editingPlan?.isActive ?? true);
  const [syncActiveSchools, setSyncActiveSchools] = useState(false);
  const [modules, setModules] = useState<string[]>(
    editingPlan?.includedModules ?? ['core', 'attendance', 'academic', 'blog', 'guestbook'],
  );

  const toggleModule = (key: string, checked: boolean) => {
    if (key === 'core') return;
    setModules((prev) =>
      checked ? [...new Set([...prev, key])] : prev.filter((item) => item !== key),
    );
  };

  const selectAllModules = () => setModules(SA_MODULES.map((m) => m.key));
  const selectCoreOnly = () => setModules(['core']);

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        code: code.trim().toLowerCase(),
        name: name.trim(),
        description: description.trim(),
        monthlyPrice: Number(monthlyPrice) || 0,
        yearlyPrice: Number(yearlyPrice) || 0,
        maxStudents: maxStudents.trim() === '' ? null : Number(maxStudents),
        includedModules: [...new Set(['core', ...modules])],
        allowCustomDomain,
        trialDays: Number(trialDays) || 0,
        sortOrder: Number(sortOrder) || 0,
        isPublic,
        isActive,
        ...(isEdit ? { syncActiveSchools } : {}),
      };
      return isEdit && editingPlan
        ? saApi.put<SaPlan>(saPath, `/plans/${editingPlan.id}`, payload)
        : saApi.post<SaPlan>(saPath, '/plans', payload);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'plans'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'subscriptions'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      onOpenChange(false);
      toast.success(isEdit ? 'Paket langganan diperbarui' : 'Paket langganan baru dibuat');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan paket langganan')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? `Edit Paket ${editingPlan?.name}` : 'Buat Paket Tier Baru'}
          </DialogTitle>
          <DialogDescription>
            Atur harga bulanan/tahunan, kuota siswa, cakupan 18 modul, dan dukungan domain .sch.id.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="pl-code">Kode Paket</Label>
              <Input
                id="pl-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="pro"
                required
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="pl-name">Nama Paket</Label>
              <Input
                id="pl-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Profesional"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="pl-desc">Deskripsi Paket</Label>
            <Textarea
              id="pl-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Deskripsi singkat manfaat paket"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="pl-mo">Harga Bulanan (Rp)</Label>
              <Input
                id="pl-mo"
                type="number"
                min={0}
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-yr">Harga Tahunan (Rp)</Label>
              <Input
                id="pl-yr"
                type="number"
                min={0}
                value={yearlyPrice}
                onChange={(e) => setYearlyPrice(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-max">Kuota Siswa</Label>
              <Input
                id="pl-max"
                type="number"
                min={1}
                placeholder="Tak terbatas"
                value={maxStudents}
                onChange={(e) => setMaxStudents(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pl-trial">Hari Trial</Label>
              <Input
                id="pl-trial"
                type="number"
                min={0}
                max={365}
                value={trialDays}
                onChange={(e) => setTrialDays(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-semibold text-slate-800">
                Modul Termasuk ({modules.length}/{SA_MODULES.length})
              </Label>
              <div className="flex gap-2">
                <Button type="button" size="xs" variant="outline" onClick={selectAllModules}>
                  Pilih Semua
                </Button>
                <Button type="button" size="xs" variant="ghost" onClick={selectCoreOnly}>
                  Reset Inti Saja
                </Button>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {SA_MODULES.map((m) => {
                const checked = m.core || modules.includes(m.key);
                return (
                  <label
                    key={m.key}
                    className="flex cursor-pointer items-center gap-2 rounded-md border border-slate-100 bg-slate-50/70 px-2.5 py-1.5 text-xs"
                  >
                    <Checkbox
                      checked={checked}
                      disabled={m.core}
                      onCheckedChange={(v) => toggleModule(m.key, v === true)}
                    />
                    <span className="truncate text-slate-700">{m.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">Domain .sch.id</span>
              <SaToggle checked={allowCustomDomain} onCheckedChange={setAllowCustomDomain} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">Tampil Publik</span>
              <SaToggle checked={isPublic} onCheckedChange={setIsPublic} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">Paket Aktif</span>
              <SaToggle checked={isActive} onCheckedChange={setIsActive} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pl-order" className="text-xs">
                Urutan
              </Label>
              <Input
                id="pl-order"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
              />
            </div>
          </div>

          {isEdit && (
            <div className="flex items-center justify-between rounded-lg border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-indigo-950">
                  Sinkronkan Modul ke Sekolah Aktif
                </div>
                <div className="text-[11px] text-indigo-800/80">
                  Terapkan perubahan daftar modul paket ini ke seluruh sekolah aktif pengguna paket
                  ini.
                </div>
              </div>
              <SaToggle checked={syncActiveSchools} onCheckedChange={setSyncActiveSchools} />
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Paket'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
