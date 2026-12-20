import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';

import { saApi } from '../sa-api';
import type {
  SaBillingCycle,
  SaModuleOverrideMode,
  SaPlan,
  SaSchoolDetail,
  SaSubscriptionStatus,
} from '../sa-types';
import { SaStatusBadge, SaToggle } from './sa-ui';

const OVERRIDE_MODES: readonly SaModuleOverrideMode[] = ['AUTO', 'GRANT', 'REVOKE'];

export function SaSchoolSubscriptionTab({
  saPath,
  school,
  plans,
}: {
  saPath: string;
  school: SaSchoolDetail;
  plans: SaPlan[];
}) {
  const qc = useQueryClient();
  const sub = school.saasSubscription;

  const [planId, setPlanId] = useState(sub?.planId ?? plans[0]?.id ?? '');
  const [billingCycle, setBillingCycle] = useState<SaBillingCycle>(sub?.billingCycle ?? 'MONTHLY');
  const [status, setStatus] = useState<SaSubscriptionStatus>(sub?.status ?? 'ACTIVE');
  const [priceAmount, setPriceAmount] = useState(sub ? String(sub.priceAmount) : '');
  const [maxStudentsOverride, setMaxStudentsOverride] = useState(
    sub?.maxStudentsOverride !== null && sub?.maxStudentsOverride !== undefined
      ? String(sub.maxStudentsOverride)
      : '',
  );
  const [graceDays, setGraceDays] = useState(String(sub?.graceDays ?? 7));
  const [autoSuspend, setAutoSuspend] = useState(sub?.autoSuspend ?? true);
  const [currentPeriodEnd, setCurrentPeriodEnd] = useState(
    sub?.currentPeriodEnd ? sub.currentPeriodEnd.slice(0, 10) : '',
  );
  const [pendingModule, setPendingModule] = useState<string | null>(null);

  const subMutation = useMutation({
    mutationFn: () =>
      saApi.put(saPath, `/schools/${school.id}/subscription`, {
        planId,
        billingCycle,
        status,
        ...(priceAmount.trim() !== '' ? { priceAmount: Number(priceAmount) } : {}),
        maxStudentsOverride: maxStudentsOverride.trim() === '' ? null : Number(maxStudentsOverride),
        graceDays: Number(graceDays) || 0,
        autoSuspend,
        ...(currentPeriodEnd ? { currentPeriodEnd: `${currentPeriodEnd}T23:59:59.000Z` } : {}),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', school.id] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'subscriptions'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      toast.success('Pengaturan langganan dan sinkronisasi modul berhasil disimpan');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan pengaturan langganan')),
  });

  const moduleMutation = useMutation({
    mutationFn: (payload: { moduleKey: string; mode: SaModuleOverrideMode }) => {
      setPendingModule(payload.moduleKey);
      return saApi.patch(saPath, `/schools/${school.id}/modules/${payload.moduleKey}`, {
        mode: payload.mode,
      });
    },
    onSuccess: (_res, vars) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', school.id] });
      toast.success(`Override modul ${vars.moduleKey} diubah ke ${vars.mode}`);
    },
    onError: (err) => toast.error(errorText(err, 'Gagal mengubah override modul')),
    onSettled: () => setPendingModule(null),
  });

  const handlePlanChange = (nextPlanId: string) => {
    setPlanId(nextPlanId);
    const matched = plans.find((p) => p.id === nextPlanId);
    if (matched) {
      setPriceAmount(
        String(billingCycle === 'YEARLY' ? matched.yearlyPrice : matched.monthlyPrice),
      );
    }
  };

  const handleCycleChange = (nextCycle: SaBillingCycle) => {
    setBillingCycle(nextCycle);
    const matched = plans.find((p) => p.id === planId);
    if (matched) {
      setPriceAmount(String(nextCycle === 'YEARLY' ? matched.yearlyPrice : matched.monthlyPrice));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!planId) {
      toast.error('Pilih paket langganan terlebih dahulu');
      return;
    }
    subMutation.mutate();
  };

  return (
    <div className="space-y-5">
      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Paket Langganan & Kuota</CardTitle>
          <CardDescription>
            Perubahan paket otomatis menyinkronkan hak akses modul tenant kecuali modul dengan
            override manual.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Paket Tier</Label>
                <Select value={planId} onValueChange={handlePlanChange}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih paket" />
                  </SelectTrigger>
                  <SelectContent>
                    {plans.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.name} ({formatRupiah(p.monthlyPrice)}/bln)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Siklus Tagihan</Label>
                <Select
                  value={billingCycle}
                  onValueChange={(v) => handleCycleChange(v as SaBillingCycle)}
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
              <div className="space-y-1.5">
                <Label>Status Langganan</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as SaSubscriptionStatus)}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TRIAL">Trial</SelectItem>
                    <SelectItem value="ACTIVE">Aktif</SelectItem>
                    <SelectItem value="PAST_DUE">Jatuh Tempo</SelectItem>
                    <SelectItem value="SUSPENDED">Ditangguhkan</SelectItem>
                    <SelectItem value="CANCELLED">Dibatalkan</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="sub-price">Harga Langganan (Rp)</Label>
                <Input
                  id="sub-price"
                  type="number"
                  min={0}
                  value={priceAmount}
                  onChange={(e) => setPriceAmount(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-max-students">Override Kuota Siswa</Label>
                <Input
                  id="sub-max-students"
                  type="number"
                  min={1}
                  placeholder="Ikuti paket"
                  value={maxStudentsOverride}
                  onChange={(e) => setMaxStudentsOverride(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-grace">Masa Tenggang (Hari)</Label>
                <Input
                  id="sub-grace"
                  type="number"
                  min={0}
                  max={90}
                  value={graceDays}
                  onChange={(e) => setGraceDays(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-end">Periode Berakhir</Label>
                <Input
                  id="sub-end"
                  type="date"
                  value={currentPeriodEnd}
                  onChange={(e) => setCurrentPeriodEnd(e.target.value)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Auto-Suspend Setelah Masa Tenggang
                </div>
                <div className="text-[11px] text-slate-500">
                  Tangguhkan sekolah otomatis apabila tagihan melewati masa tenggang.
                </div>
              </div>
              <SaToggle checked={autoSuspend} onCheckedChange={setAutoSuspend} />
            </div>

            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={subMutation.isPending}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Save className="size-4" />
                {subMutation.isPending ? 'Menyimpan...' : 'Simpan Langganan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="text-base">Matriks 18 Modul Operasional & Override</CardTitle>
          <CardDescription>
            AUTO mengikuti paket langganan, GRANT memaksa aktif, REVOKE memaksa nonaktif.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Modul</TableHead>
                <TableHead>Bawaan Paket</TableHead>
                <TableHead>Status Efektif</TableHead>
                <TableHead className="text-right">Kontrol Override</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {school.modules.map((mod) => {
                const currentMode: SaModuleOverrideMode = mod.overrideMode ?? 'AUTO';
                const isCore = mod.key === 'core';
                const isBusy = pendingModule === mod.key && moduleMutation.isPending;

                return (
                  <TableRow key={mod.key}>
                    <TableCell>
                      <div className="font-medium text-slate-900">{mod.name}</div>
                      <div className="font-mono text-[11px] text-slate-400">{mod.key}</div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          mod.includedInPlan
                            ? 'border-indigo-200 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 bg-slate-50 text-slate-500'
                        }
                      >
                        {mod.includedInPlan ? 'Termasuk Paket' : 'Di Luar Paket'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <SaStatusBadge
                        status={mod.enabled ? 'ACTIVE' : 'SUSPENDED'}
                        label={mod.enabled ? 'Aktif' : 'Nonaktif'}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      {isCore ? (
                        <span className="text-xs text-slate-400">Modul Inti (Wajib)</span>
                      ) : (
                        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
                          {OVERRIDE_MODES.map((mode) => {
                            const active = currentMode === mode;
                            return (
                              <button
                                key={mode}
                                type="button"
                                disabled={isBusy}
                                onClick={() => moduleMutation.mutate({ moduleKey: mod.key, mode })}
                                className={cn(
                                  'rounded-md px-2.5 py-1 text-xs font-semibold transition-colors disabled:opacity-50',
                                  active && mode === 'AUTO' && 'bg-slate-800 text-white shadow-xs',
                                  active &&
                                    mode === 'GRANT' &&
                                    'bg-emerald-600 text-white shadow-xs',
                                  active && mode === 'REVOKE' && 'bg-rose-600 text-white shadow-xs',
                                  !active && 'text-slate-600 hover:bg-white hover:text-slate-900',
                                )}
                              >
                                {mode}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
