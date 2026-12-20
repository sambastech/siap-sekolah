import { MessageSquare } from 'lucide-react';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';

import { FormDialog } from '@/components/form-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';

import { useHabitComment, useHabitStudent } from '../api';
import { HabitEntryCard } from '../components/habit-entry-card';
import { MonthNav } from '../components/month-nav';
import type { HabitEntry } from '../types';

export function Component() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const month = params.get('month') || new Date().toISOString().slice(0, 7);
  const q = useHabitStudent(id, month);
  const comment = useHabitComment();
  const [editing, setEditing] = useState<HabitEntry | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={q.data ? `Jurnal 7 KAIH: ${q.data.student.name}` : 'Jurnal 7 KAIH'}
        description="Catatan harian kebiasaan siswa. Wali kelas dapat memberi tanggapan pada tiap catatan."
      />
      <Card size="sm">
        <CardContent className="flex flex-col gap-1.5">
          <Label>Bulan</Label>
          <MonthNav month={month} onChange={(m) => setParams({ month: m })} />
        </CardContent>
      </Card>
      {q.error && (
        <Alert variant="destructive">
          <AlertDescription>{q.error.message}</AlertDescription>
        </Alert>
      )}
      {q.isLoading && <Skeleton className="h-40 w-full" />}
      {q.data && q.data.entries.length === 0 && (
        <p className="text-sm text-muted-foreground">Belum ada catatan pada bulan ini.</p>
      )}
      {q.data && (
        <div className="grid gap-3 md:grid-cols-2">
          {[...q.data.entries].reverse().map((e) => (
            <HabitEntryCard
              key={e.id}
              entry={e}
              habits={q.data.habits}
              action={
                q.data.canComment ? (
                  <Button type="button" size="sm" variant="outline" onClick={() => setEditing(e)}>
                    <MessageSquare className="size-4" aria-hidden="true" />
                    Tanggapi
                  </Button>
                ) : undefined
              }
            />
          ))}
        </div>
      )}
      <FormDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title="Tanggapan guru"
        fields={[{ name: 'teacherNote', label: 'Tanggapan', type: 'textarea', maxLength: 500 }]}
        initial={{ teacherNote: editing?.teacherNote ?? '' }}
        submitLabel="Simpan"
        onSubmit={async (v) => {
          if (!editing) return;
          await comment.mutateAsync({ id: editing.id, teacherNote: String(v.teacherNote) });
          toast.success('Tanggapan disimpan');
          setEditing(null);
        }}
      />
    </div>
  );
}
