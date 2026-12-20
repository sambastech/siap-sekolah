import { useMutation } from '@tanstack/react-query';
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
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import type { SaApproveSignupResult, SaBillingCycle, SaPlan, SaSignupItem } from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaSignupApproveDialog({
  saPath,
  target,
  plans,
  onClose,
  onApproved,
}: {
  saPath: string;
  target: SaSignupItem | null;
  plans: SaPlan[];
  onClose: () => void;
  onApproved: (res: SaApproveSignupResult) => void;
}) {
  const matchedPlan = target
    ? (plans.find((p) => p.id === target.plan?.id) ??
      plans.find((p) => p.code === 'starter') ??
      plans[0])
    : undefined;

  const [slug, setSlug] = useState(target?.desiredSlug ?? '');
  const [planId, setPlanId] = useState(matchedPlan?.id ?? '');
  const [cycle, setCycle] = useState<SaBillingCycle>(target?.billingCycle ?? 'MONTHLY');
  const [trialDays, setTrialDays] = useState(String(matchedPlan?.trialDays ?? 14));
  const [adminEmail, setAdminEmail] = useState(target?.picEmail ?? '');
  const [notifyWa, setNotifyWa] = useState(true);

  const approveMutation = useMutation({
    mutationFn: () =>
      saApi.post<SaApproveSignupResult>(saPath, `/signups/${target!.id}/approve`, {
        slug: slug.trim().toLowerCase(),
        ...(planId ? { planId } : {}),
        billingCycle: cycle,
        trialDays: Math.max(0, Number(trialDays) || 0),
        adminEmail: adminEmail.trim().toLowerCase(),
        notifyWa,
      }),
    onSuccess: (res) => {
      onClose();
      onApproved(res);
      toast.success('Pendaftaran disetujui dan sekolah berhasil diprovisioning');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyetujui pendaftaran')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!target) return;
    approveMutation.mutate();
  };

  return (
    <Dialog open={Boolean(target)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Setujui Pendaftaran (1-Klik Provisioning)</DialogTitle>
          <DialogDescription>
            Sistem akan membuat tenant sekolah, akun admin awal, serta mengirim kredensial via WA.
          </DialogDescription>
        </DialogHeader>
        {target && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
              <div className="font-semibold text-slate-900">{target.schoolName}</div>
              <div className="text-slate-600">
                PIC: {target.picName} ({target.picPhone})
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="ap-slug">Subdomain (Slug)</Label>
                <Input
                  id="ap-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ap-trial">Masa Trial (Hari)</Label>
                <Input
                  id="ap-trial"
                  type="number"
                  min={0}
                  max={365}
                  value={trialDays}
                  onChange={(e) => setTrialDays(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Paket Langganan</Label>
                <Select
                  value={planId || 'DEFAULT'}
                  onValueChange={(v) => {
                    const nextId = v === 'DEFAULT' ? '' : v;
                    setPlanId(nextId);
                    const p = plans.find((x) => x.id === nextId);
                    if (p) setTrialDays(String(p.trialDays));
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih paket" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="DEFAULT">Otomatis (Default)</SelectItem>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({p.trialDays} hr trial)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Siklus Tagihan</Label>
                <Select value={cycle} onValueChange={(v) => setCycle(v as SaBillingCycle)}>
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

            <div className="space-y-1.5">
              <Label htmlFor="ap-email">Email Admin Sekolah</Label>
              <Input
                id="ap-email"
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                required
              />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Kirim Kredensial via WhatsApp
                </div>
                <div className="text-[11px] text-slate-500">
                  Antrekan template persetujuan ke {target.picPhone}.
                </div>
              </div>
              <SaToggle checked={notifyWa} onCheckedChange={setNotifyWa} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Batal
              </Button>
              <Button
                type="submit"
                disabled={approveMutation.isPending}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                {approveMutation.isPending ? 'Memproses...' : 'Setujui & Provisioning'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function SaSignupRejectDialog({
  saPath,
  target,
  bulkIds,
  onClose,
  onSuccess,
}: {
  saPath: string;
  target: SaSignupItem | null;
  bulkIds: string[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [reason, setReason] = useState('');
  const isBulk = !target && bulkIds.length > 0;
  const open = Boolean(target) || isBulk;

  const rejectMutation = useMutation({
    mutationFn: () =>
      target
        ? saApi.post(saPath, `/signups/${target.id}/reject`, {
            rejectionReason: reason.trim(),
          })
        : saApi.post<{ rejectedCount: number }>(saPath, '/signups/reject-bulk', {
            ids: bulkIds,
            rejectionReason: reason.trim(),
          }),
    onSuccess: () => {
      onClose();
      onSuccess();
      toast.success(
        isBulk ? `${bulkIds.length} pendaftaran berhasil ditolak` : 'Pendaftaran ditolak',
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menolak pendaftaran')),
  });

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isBulk ? `Tolak ${bulkIds.length} Pendaftaran Sekaligus` : 'Tolak Pendaftaran'}
          </DialogTitle>
          <DialogDescription>
            {isBulk
              ? 'Semua pendaftaran berstatus Menunggu yang dipilih akan ditandai Ditolak.'
              : `Tuliskan alasan penolakan untuk ${target?.schoolName ?? ''}.`}
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) return;
            rejectMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="rej-reason">Alasan Penolakan</Label>
            <Textarea
              id="rej-reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Contoh: Data sekolah tidak valid atau pendaftaran duplikat"
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" variant="destructive" disabled={rejectMutation.isPending}>
              {rejectMutation.isPending
                ? 'Memproses...'
                : isBulk
                  ? 'Tolak Terpilih'
                  : 'Tolak Pendaftaran'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
