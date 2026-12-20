import { Loader2, Save } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useSaveLetterConfig } from '../hooks';
import type { LettersConfig } from '../types';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

function preview(c: LettersConfig) {
  const now = new Date();
  return c.outgoingFormat
    .replaceAll('{NO}', '7'.padStart(c.numberDigits, '0'))
    .replaceAll('{KODE}', '421.2')
    .replaceAll('{SEKOLAH}', c.schoolCode)
    .replaceAll('{BULAN}', ROMAN[now.getMonth()])
    .replaceAll('{TAHUN}', String(now.getFullYear()))
    .replace(/\/{2,}/g, '/')
    .replace(/^\/|\/$/g, '');
}

export function NumberingCard({ config }: { config: LettersConfig }) {
  const save = useSaveLetterConfig();
  const [value, setValue] = useState(config);
  const set = (p: Partial<LettersConfig>) => setValue((v) => ({ ...v, ...p }));
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Penomoran surat keluar</CardTitle>
        <CardDescription>
          Token: {'{KODE}'} kode klasifikasi, {'{NO}'} nomor urut (wajib, mulai ulang tiap tahun),{' '}
          {'{SEKOLAH}'} kode sekolah, {'{BULAN}'} bulan romawi, {'{TAHUN}'} tahun.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-2 sm:col-span-3">
            <Label htmlFor="lt-format">Format nomor</Label>
            <Input
              id="lt-format"
              value={value.outgoingFormat}
              maxLength={80}
              onChange={(e) => set({ outgoingFormat: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="lt-code">Kode sekolah</Label>
            <Input
              id="lt-code"
              value={value.schoolCode}
              maxLength={30}
              placeholder="Contoh: SMPN1-BDG"
              onChange={(e) => set({ schoolCode: e.target.value })}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="lt-digits">Digit nomor urut</Label>
            <Input
              id="lt-digits"
              type="number"
              min={1}
              max={6}
              value={value.numberDigits}
              onChange={(e) =>
                set({ numberDigits: Math.max(1, Math.min(6, Number(e.target.value) || 1)) })
              }
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Contoh</Label>
            <div className="flex h-9 items-center rounded-md border bg-muted/40 px-3 font-mono text-sm">
              {preview(value)}
            </div>
          </div>
        </div>
        <Button
          className="self-start"
          disabled={save.isPending}
          onClick={() =>
            save.mutate(value, {
              onSuccess: () => toast.success('Penomoran disimpan'),
              onError: (e) => toast.error(e.message),
            })
          }
        >
          {save.isPending ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Save className="size-4" aria-hidden="true" />
          )}
          Simpan
        </Button>
      </CardContent>
    </Card>
  );
}
