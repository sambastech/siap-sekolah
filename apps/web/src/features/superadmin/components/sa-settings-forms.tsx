import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Landmark, MessageSquare, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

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
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import type { SaBillingSettings, SaWaGatewaySettings } from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaBillingSettingsForm({
  saPath,
  initial,
}: {
  saPath: string;
  initial: Partial<SaBillingSettings>;
}) {
  const qc = useQueryClient();
  const [ppnRate, setPpnRate] = useState(String(initial.ppnRate ?? 0));
  const [graceDays, setGraceDays] = useState(String(initial.graceDays ?? 7));
  const [invoicePrefix, setInvoicePrefix] = useState(initial.invoicePrefix ?? 'INV');
  const [autoSuspend, setAutoSuspend] = useState(initial.autoSuspend ?? true);
  const [bankName, setBankName] = useState(initial.bankName ?? 'Bank BCA');
  const [bankAccountNumber, setBankAccountNumber] = useState(initial.bankAccountNumber ?? '');
  const [bankAccountName, setBankAccountName] = useState(initial.bankAccountName ?? '');
  const [companyName, setCompanyName] = useState(initial.companyName ?? 'Sambastech');
  const [companyAddress, setCompanyAddress] = useState(initial.companyAddress ?? '');

  const saveMutation = useMutation({
    mutationFn: () =>
      saApi.put(saPath, '/settings/billing', {
        ppnRate: Math.max(0, Math.min(100, Number(ppnRate) || 0)),
        graceDays: Math.max(0, Math.min(90, Math.round(Number(graceDays) || 0))),
        invoicePrefix: invoicePrefix.trim().toUpperCase(),
        autoSuspend,
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankAccountName: bankAccountName.trim(),
        companyName: companyName.trim(),
        companyAddress: companyAddress.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'settings'] });
      toast.success('Pengaturan billing & rekening transfer berhasil disimpan');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan pengaturan billing')),
  });

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Landmark className="size-4 text-indigo-600" />
          Pengaturan Billing & Rekening Pembayaran
        </CardTitle>
        <CardDescription>
          Digunakan untuk perhitungan PPN, nomor invoice, auto-suspend, dan header cetak PDF
          invoice.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="st-ppn">Tarif PPN (%)</Label>
              <Input
                id="st-ppn"
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={ppnRate}
                onChange={(e) => setPpnRate(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-grace">Masa Tenggang (Hari)</Label>
              <Input
                id="st-grace"
                type="number"
                min={0}
                max={90}
                value={graceDays}
                onChange={(e) => setGraceDays(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-prefix">Prefix Nomor Invoice</Label>
              <Input
                id="st-prefix"
                maxLength={20}
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value.replace(/[^A-Za-z0-9_-]/g, ''))}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="st-bank">Nama Bank</Label>
              <Input
                id="st-bank"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-rek">Nomor Rekening</Label>
              <Input
                id="st-rek"
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-an">Atas Nama Rekening</Label>
              <Input
                id="st-an"
                value={bankAccountName}
                onChange={(e) => setBankAccountName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="st-comp">Nama Perusahaan / Penyedia</Label>
              <Input
                id="st-comp"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="st-addr">Alamat Perusahaan</Label>
              <Textarea
                id="st-addr"
                rows={2}
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-800">Auto-Suspend Global Aktif</div>
              <div className="text-[11px] text-slate-500">
                Izinkan siklus billing harian menangguhkan sekolah yang melewati masa tenggang.
              </div>
            </div>
            <SaToggle checked={autoSuspend} onCheckedChange={setAutoSuspend} />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Save className="size-4" />
              {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Pengaturan Billing'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function SaWaGatewayForm({
  saPath,
  initial,
}: {
  saPath: string;
  initial: Partial<SaWaGatewaySettings>;
}) {
  const qc = useQueryClient();
  const [provider, setProvider] = useState<'fonnte' | 'manual' | 'disabled'>(
    initial.provider ?? 'fonnte',
  );
  const [enabled, setEnabled] = useState(initial.enabled ?? false);
  const [senderName, setSenderName] = useState(initial.senderName ?? 'SIAP Sekolah');

  const saveMutation = useMutation({
    mutationFn: () =>
      saApi.put(saPath, '/settings/wa_gateway', {
        provider,
        enabled,
        senderName: senderName.trim(),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'settings'] });
      toast.success('Pengaturan WhatsApp Gateway berhasil disimpan');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan pengaturan WhatsApp Gateway')),
  });

  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquare className="size-4 text-emerald-600" />
          Pengaturan WhatsApp Gateway
        </CardTitle>
        <CardDescription>
          Kendalikan pengiriman notifikasi WhatsApp otomatis ke PIC sekolah (token Fonnte
          dikonfigurasi via environment server).
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(e: FormEvent) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Provider Gateway</Label>
              <Select
                value={provider}
                onValueChange={(v) => setProvider(v as 'fonnte' | 'manual' | 'disabled')}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fonnte">Fonnte API</SelectItem>
                  <SelectItem value="manual">Manual / Simulasi Log</SelectItem>
                  <SelectItem value="disabled">Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="wa-sender-name">Nama Pengirim</Label>
              <Input
                id="wa-sender-name"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-800">
                Aktifkan Pengiriman WA Live
              </div>
              <div className="text-[11px] text-slate-500">
                Jika dimatikan, pesan antrean outbox hanya dicatat ke log simulasi tanpa memanggil
                API Fonnte.
              </div>
            </div>
            <SaToggle checked={enabled} onCheckedChange={setEnabled} />
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={saveMutation.isPending}
              className="bg-indigo-600 text-white hover:bg-indigo-700"
            >
              <Save className="size-4" />
              {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Pengaturan WA'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
