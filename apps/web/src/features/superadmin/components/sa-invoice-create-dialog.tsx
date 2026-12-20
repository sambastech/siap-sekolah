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
import { formatRupiah } from '@/lib/format';

import { saApi } from '../sa-api';
import { SaToggle } from './sa-ui';

export { SaInvoiceMarkPaidDialog, SaInvoiceVoidDialog } from './sa-invoice-action-dialogs';

function todayYmd(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export interface InvoiceSchoolOption {
  id: string;
  name: string;
  subscriptionId?: string | null;
  defaultPrice?: number;
}

export function SaInvoiceCreateDialog({
  saPath,
  open,
  onOpenChange,
  schools,
  fixedSchool,
  defaultPpnRate = 0,
}: {
  saPath: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schools?: InvoiceSchoolOption[];
  fixedSchool?: InvoiceSchoolOption;
  defaultPpnRate?: number;
}) {
  const qc = useQueryClient();
  const initialSchool = fixedSchool ?? schools?.[0];

  const [schoolId, setSchoolId] = useState(initialSchool?.id ?? '');
  const [periodStart, setPeriodStart] = useState(todayYmd(0));
  const [periodEnd, setPeriodEnd] = useState(todayYmd(30));
  const [dueDate, setDueDate] = useState(todayYmd(7));
  const [subtotal, setSubtotal] = useState(
    initialSchool?.defaultPrice ? String(initialSchool.defaultPrice) : '250000',
  );
  const [ppnRate, setPpnRate] = useState(String(defaultPpnRate));
  const [sendWa, setSendWa] = useState(true);

  const selectedSchool = fixedSchool ?? schools?.find((s) => s.id === schoolId) ?? schools?.[0];
  const activeSchoolId = fixedSchool?.id ?? (schoolId || selectedSchool?.id || '');

  const cleanSub = Math.max(0, Number(subtotal) || 0);
  const cleanPpn = Math.max(0, Math.min(100, Number(ppnRate) || 0));
  const ppnAmount = Math.round((cleanSub * cleanPpn) / 100);
  const totalAmount = cleanSub + ppnAmount;

  const createMutation = useMutation({
    mutationFn: () =>
      saApi.post(saPath, '/invoices', {
        schoolId: activeSchoolId,
        ...(selectedSchool?.subscriptionId
          ? { subscriptionId: selectedSchool.subscriptionId }
          : {}),
        periodStart: `${periodStart}T00:00:00.000Z`,
        periodEnd: `${periodEnd}T23:59:59.000Z`,
        dueDate: `${dueDate}T23:59:59.000Z`,
        subtotal: cleanSub,
        ppnRate: cleanPpn,
        sendWa,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'invoices'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', activeSchoolId] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      onOpenChange(false);
      toast.success('Invoice tagihan baru berhasil diterbitkan');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menerbitkan invoice')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeSchoolId) {
      toast.error('Pilih sekolah terlebih dahulu');
      return;
    }
    createMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Buat Invoice Tagihan Baru</DialogTitle>
          <DialogDescription>
            Nomor invoice diterbitkan otomatis sesuai prefix billing dan dapat langsung dikirim via
            WA.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {fixedSchool ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
              Sekolah: {fixedSchool.name}
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label>Sekolah</Label>
              <Select
                value={activeSchoolId}
                onValueChange={(v) => {
                  setSchoolId(v);
                  const found = schools?.find((s) => s.id === v);
                  if (found?.defaultPrice) setSubtotal(String(found.defaultPrice));
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih sekolah" />
                </SelectTrigger>
                <SelectContent>
                  {(schools ?? []).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-start">Mulai Periode</Label>
              <Input
                id="inv-start"
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-end">Akhir Periode</Label>
              <Input
                id="inv-end"
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-due">Jatuh Tempo</Label>
              <Input
                id="inv-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="inv-sub">Subtotal (Rp)</Label>
              <Input
                id="inv-sub"
                type="number"
                min={0}
                value={subtotal}
                onChange={(e) => setSubtotal(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inv-ppn">PPN (%)</Label>
              <Input
                id="inv-ppn"
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={ppnRate}
                onChange={(e) => setPpnRate(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-lg border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatRupiah(cleanSub)}</span>
            </div>
            <div className="mt-1 flex justify-between text-slate-600">
              <span>PPN ({cleanPpn}%)</span>
              <span>{formatRupiah(ppnAmount)}</span>
            </div>
            <div className="mt-1.5 flex justify-between border-t border-indigo-200 pt-1.5 font-bold text-indigo-950">
              <span>Total Tagihan</span>
              <span>{formatRupiah(totalAmount)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
            <div>
              <div className="text-xs font-semibold text-slate-800">Kirim Notifikasi WhatsApp</div>
              <div className="text-[11px] text-slate-500">
                Antrekan pesan tagihan otomatis ke nomor WA PIC sekolah.
              </div>
            </div>
            <SaToggle checked={sendWa} onCheckedChange={setSendWa} />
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
              {createMutation.isPending ? 'Menerbitkan...' : 'Terbitkan Invoice'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
