import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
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
import { errorText } from '@/lib/error-text';
import { INSTITUTION_TYPE_OPTIONS } from '@/lib/institution';

import { saApi } from '../sa-api';
import {
  SA_TIMEZONES,
  type SaBillingCycle,
  type SaCreateSchoolResult,
  type SaPlan,
} from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaSchoolCreateDialog({
  saPath,
  open,
  onOpenChange,
  plans,
  onCreated,
}: {
  saPath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plans: SaPlan[];
  onCreated: (result: SaCreateSchoolResult) => void;
}) {
  const qc = useQueryClient();
  const defaultPlan = plans.find((p) => p.code === 'starter') ?? plans[0];

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [npsn, setNpsn] = useState('');
  const [institutionType, setInstitutionType] = useState('sma');
  const [timezone, setTimezone] = useState('Asia/Jakarta');
  const [picName, setPicName] = useState('');
  const [picPhone, setPicPhone] = useState('');
  const [picEmail, setPicEmail] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [planId, setPlanId] = useState(defaultPlan?.id ?? '');
  const [billingCycle, setBillingCycle] = useState<SaBillingCycle>('MONTHLY');
  const [subscriptionStatus, setSubscriptionStatus] = useState<'TRIAL' | 'ACTIVE'>('TRIAL');
  const [trialDays, setTrialDays] = useState('14');
  const [isDemo, setIsDemo] = useState(false);
  const [notifyWa, setNotifyWa] = useState(false);

  const resetForm = () => {
    setName('');
    setSlug('');
    setNpsn('');
    setInstitutionType('sma');
    setTimezone('Asia/Jakarta');
    setPicName('');
    setPicPhone('');
    setPicEmail('');
    setAdminName('');
    setAdminEmail('');
    setAdminPassword('');
    setPlanId(defaultPlan?.id ?? '');
    setBillingCycle('MONTHLY');
    setSubscriptionStatus('TRIAL');
    setTrialDays('14');
    setIsDemo(false);
    setNotifyWa(false);
  };

  const createMutation = useMutation({
    mutationFn: () =>
      saApi.post<SaCreateSchoolResult>(saPath, '/schools', {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        npsn: npsn.trim() || null,
        institutionType,
        timezone,
        picName: picName.trim() || adminName.trim(),
        picPhone: picPhone.trim() || null,
        picEmail: picEmail.trim() || adminEmail.trim(),
        adminName: adminName.trim(),
        adminEmail: adminEmail.trim().toLowerCase(),
        ...(adminPassword.trim() ? { adminPassword: adminPassword.trim() } : {}),
        ...(planId ? { planId } : {}),
        billingCycle,
        subscriptionStatus,
        ...(subscriptionStatus === 'TRIAL' ? { trialDays: Number(trialDays) || 14 } : {}),
        isDemo,
        notifyWa,
      }),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      resetForm();
      onOpenChange(false);
      onCreated(res);
      toast.success('Sekolah baru berhasil dibuat');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menambahkan sekolah')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tambah Sekolah Manual</DialogTitle>
          <DialogDescription>
            Buat tenant sekolah baru beserta akun administrator dan langganan awal.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="cs-name">Nama Sekolah</Label>
              <Input
                id="cs-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="SMAN 1 Sambas"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-slug">Subdomain (Slug)</Label>
              <Input
                id="cs-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                placeholder="sman1sambas"
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cs-npsn">NPSN (8 Digit, Opsional)</Label>
              <Input
                id="cs-npsn"
                maxLength={8}
                value={npsn}
                onChange={(e) => setNpsn(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="30100123"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Jenjang</Label>
              <Select value={institutionType} onValueChange={setInstitutionType}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INSTITUTION_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.id} value={opt.id}>
                      {opt.label} ({opt.description})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Zona Waktu</Label>
              <Select value={timezone} onValueChange={setTimezone}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SA_TIMEZONES.map((tz) => (
                    <SelectItem key={tz.value} value={tz.value}>
                      {tz.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cs-admin-name">Nama Admin Awal</Label>
              <Input
                id="cs-admin-name"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                placeholder="Operator Sekolah"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-admin-email">Email Admin Awal</Label>
              <Input
                id="cs-admin-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@sekolah.sch.id"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-admin-pwd">Sandi Awal (Opsional)</Label>
              <Input
                id="cs-admin-pwd"
                type="text"
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="Kosongkan untuk auto-buat"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="cs-pic-name">Nama PIC</Label>
              <Input
                id="cs-pic-name"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                placeholder="Opsional (default Admin)"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-pic-phone">WhatsApp PIC</Label>
              <Input
                id="cs-pic-phone"
                value={picPhone}
                onChange={(e) => setPicPhone(e.target.value)}
                placeholder="0812xxxxxxxx"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cs-pic-email">Email PIC</Label>
              <Input
                id="cs-pic-email"
                type="email"
                value={picEmail}
                onChange={(e) => setPicEmail(e.target.value)}
                placeholder="Opsional (default Admin)"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Paket Langganan</Label>
              <Select
                value={planId || 'DEFAULT'}
                onValueChange={(v) => setPlanId(v === 'DEFAULT' ? '' : v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih paket" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DEFAULT">Otomatis (Starter)</SelectItem>
                  {plans.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Status Awal</Label>
              <Select
                value={subscriptionStatus}
                onValueChange={(v) => setSubscriptionStatus(v as 'TRIAL' | 'ACTIVE')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="TRIAL">Trial</SelectItem>
                  <SelectItem value="ACTIVE">Aktif Berbayar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Siklus</Label>
              <Select
                value={billingCycle}
                onValueChange={(v) => setBillingCycle(v as SaBillingCycle)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MONTHLY">Bulanan</SelectItem>
                  <SelectItem value="YEARLY">Tahunan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {subscriptionStatus === 'TRIAL' && (
              <div className="space-y-1.5">
                <Label htmlFor="cs-trial-days">Hari Trial</Label>
                <Input
                  id="cs-trial-days"
                  type="number"
                  min={0}
                  max={365}
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                />
              </div>
            )}
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">Tandai Demo</span>
              <SaToggle checked={isDemo} onCheckedChange={setIsDemo} />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
              <span className="text-xs font-medium text-slate-700">Kirim WA Kredensial</span>
              <SaToggle checked={notifyWa} onCheckedChange={setNotifyWa} />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {createMutation.isPending ? 'Membuat Sekolah...' : 'Buat Sekolah'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
