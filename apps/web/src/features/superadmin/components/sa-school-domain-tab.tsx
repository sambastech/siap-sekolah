import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Globe, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import { formatSaDateTime, type SaSchoolDetail } from '../sa-types';
import { SaCopyField, SaStatusBadge, SaToggle } from './sa-ui';

export function SaSchoolDomainTab({ saPath, school }: { saPath: string; school: SaSchoolDetail }) {
  const qc = useQueryClient();
  const [customDomain, setCustomDomain] = useState(school.customDomain ?? '');
  const [registrar, setRegistrar] = useState(school.customDomainRegistrar ?? '');
  const [expiresAt, setExpiresAt] = useState(
    school.customDomainExpiresAt ? school.customDomainExpiresAt.slice(0, 10) : '',
  );
  const [managedBySa, setManagedBySa] = useState(school.customDomainManagedBySa);

  const saveMutation = useMutation({
    mutationFn: () =>
      saApi.put<{ domainStatus: string; customDomainVerifiedAt: string | null }>(
        saPath,
        `/schools/${school.id}/domain`,
        {
          customDomain: customDomain.trim() || null,
          customDomainRegistrar: registrar.trim() || null,
          customDomainExpiresAt: expiresAt ? `${expiresAt}T00:00:00.000Z` : null,
          customDomainManagedBySa: managedBySa,
        },
      ),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', school.id] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      toast.success(
        res.customDomainVerifiedAt
          ? 'Domain disimpan dan DNS langsung terverifikasi aktif'
          : 'Pengaturan domain disimpan. Lanjutkan verifikasi DNS setelah propagasi.',
      );
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan pengaturan domain')),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      saApi.post<{ customDomain: string; customDomainVerifiedAt: string }>(
        saPath,
        `/schools/${school.id}/domain/verify`,
      ),
    onSuccess: (res) => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', school.id] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      toast.success(`DNS ${res.customDomain} berhasil diverifikasi dan diaktifkan`);
    },
    onError: (err) => toast.error(errorText(err, 'DNS domain belum mengarah ke server aplikasi')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    saveMutation.mutate();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="border-slate-200 bg-white lg:col-span-7">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Globe className="size-4 text-indigo-600" />
                Domain Kustom & .sch.id
              </CardTitle>
              <CardDescription>
                Atur domain resmi sekolah, registrar, tanggal kadaluarsa, dan verifikasi DNS.
              </CardDescription>
            </div>
            <SaStatusBadge status={school.domainStatus} />
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="dom-custom">Domain Kustom</Label>
              <Input
                id="dom-custom"
                value={customDomain}
                onChange={(e) => setCustomDomain(e.target.value)}
                placeholder="sman1sambas.sch.id"
              />
              <p className="text-xs text-slate-500">
                Kosongkan kolom ini lalu simpan untuk melepas domain kustom.
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="dom-reg">Registrar Domain</Label>
                <Input
                  id="dom-reg"
                  value={registrar}
                  onChange={(e) => setRegistrar(e.target.value)}
                  placeholder="Contoh: PANDI / Rumahweb / Niagahoster"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dom-exp">Tanggal Kadaluarsa .sch.id</Label>
                <Input
                  id="dom-exp"
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">Dikelola Super Admin</div>
                <div className="text-[11px] text-slate-500">
                  Tandai bila registrasi dan perpanjangan tahunan domain dikelola tim Sambastech.
                </div>
              </div>
              <SaToggle checked={managedBySa} onCheckedChange={setManagedBySa} />
            </div>

            {school.customDomainVerifiedAt && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Terverifikasi pada {formatSaDateTime(school.customDomainVerifiedAt)}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <Button
                type="submit"
                disabled={saveMutation.isPending}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Save className="size-4" />
                {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Domain'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!school.customDomain || verifyMutation.isPending}
                onClick={() => verifyMutation.mutate()}
              >
                <RefreshCw className={`size-4 ${verifyMutation.isPending ? 'animate-spin' : ''}`} />
                {verifyMutation.isPending ? 'Memeriksa DNS...' : 'Verifikasi DNS & Aktifkan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white lg:col-span-5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-indigo-600" />
            Petunjuk Konfigurasi DNS
          </CardTitle>
          <CardDescription>
            Arahkan DNS domain sekolah ke server utama agar HTTPS otomatis aktif.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-slate-600">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="font-semibold text-slate-800">Opsi 1: CNAME Record (Disarankan)</div>
            <p>
              Untuk subdomain seperti <span className="font-mono">siakad.sekolah.sch.id</span> atau{' '}
              <span className="font-mono">www.sekolah.sch.id</span>, buat CNAME menuju target:
            </p>
            <SaCopyField label="Target CNAME" value={school.appDomain} />
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
            <div className="font-semibold text-slate-800">
              Opsi 2: A Record / ANAME (Root Domain)
            </div>
            <p>
              Untuk domain apex (<span className="font-mono">sekolah.sch.id</span>), gunakan ALIAS /
              CNAME Flattening (Cloudflare) ke <span className="font-mono">{school.appDomain}</span>{' '}
              atau arahkan A Record ke IP publik server utama{' '}
              <span className="font-mono">{school.appDomain}</span>.
            </p>
          </div>

          <p className="text-[11px] text-slate-500">
            Setelah DNS tersimpan di registrar, tunggu propagasi 5 sampai 30 menit lalu tekan tombol{' '}
            <strong>Verifikasi DNS & Aktifkan</strong>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
