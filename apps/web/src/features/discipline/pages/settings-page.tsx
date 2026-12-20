import { AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { QueryError } from '@/components/query-error';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';

import { useDisciplineSettings, useSaveDisciplineSettings } from '../hooks';
import type { Threshold } from '../types';

type Row = { points: string; label: string };

function ThresholdForm({ initial }: { initial: Threshold[] }) {
  const toRows = (t: Threshold[]) => t.map((x) => ({ points: String(x.points), label: x.label }));
  const [rows, setRows] = useState<Row[]>(() => toRows(initial));
  const save = useSaveDisciplineSettings();
  const dirty = JSON.stringify(rows) !== JSON.stringify(toRows(initial));
  useUnsavedChanges(dirty);
  const valid = rows.every((r) => /^\d+$/.test(r.points) && Number(r.points) > 0 && r.label.trim());

  const update = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(
          {
            thresholds: rows.map((r) => ({ points: Number(r.points), label: r.label.trim() })),
          },
          {
            onSuccess: (res) => {
              setRows(toRows(res.thresholds));
              toast.success('Pengaturan pelanggaran disimpan');
            },
          },
        );
      }}
    >
      {save.error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{save.error.message}</AlertDescription>
        </Alert>
      )}
      <ul className="flex flex-col gap-3">
        {rows.map((r, i) => (
          <li key={i} className="flex items-end gap-2">
            <div className="flex w-28 flex-col gap-1">
              <label htmlFor={`th-p-${i}`} className="text-xs text-muted-foreground">
                Poin ≥
              </label>
              <Input
                id={`th-p-${i}`}
                inputMode="numeric"
                value={r.points}
                onChange={(e) => update(i, { points: e.target.value.replace(/\D/g, '') })}
              />
            </div>
            <div className="flex flex-1 flex-col gap-1">
              <label htmlFor={`th-l-${i}`} className="text-xs text-muted-foreground">
                Tindak lanjut
              </label>
              <Input
                id={`th-l-${i}`}
                value={r.label}
                maxLength={100}
                onChange={(e) => update(i, { label: e.target.value })}
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Hapus ambang"
              onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
            >
              <Trash2 className="size-4" aria-hidden="true" />
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={rows.length >= 20}
          onClick={() => setRows((prev) => [...prev, { points: '', label: '' }])}
        >
          <Plus className="size-4" aria-hidden="true" />
          Tambah ambang
        </Button>
        <Button type="submit" disabled={!dirty || !valid || save.isPending}>
          {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Simpan
        </Button>
      </div>
    </form>
  );
}

export function Component() {
  const { data, isLoading, error, refetch } = useDisciplineSettings();
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        title="Pengaturan pelanggaran"
        description="Ambang poin untuk tindak lanjut (teguran, surat peringatan, panggilan orang tua)."
      />
      {error && <QueryError error={error} onRetry={() => void refetch()} />}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Ambang tindak lanjut</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading || !data ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <ThresholdForm initial={data.thresholds} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
