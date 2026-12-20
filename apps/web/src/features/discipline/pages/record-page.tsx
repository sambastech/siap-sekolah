import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layout/page-header';
import { SearchableSelect } from '@/components/searchable-select';
import { StudentPicker, type PickedPerson } from '@/components/student-picker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toLocalInput } from '@/lib/format';

import { searchStudents } from '../api';
import { SeverityBadge } from '../components/severity-badge';
import { useCreateRecord, useRules } from '../hooks';
import { SEVERITY_LABELS, type DisciplineRecord } from '../types';

export function Component() {
  const [student, setStudent] = useState<PickedPerson | null>(null);
  const [ruleId, setRuleId] = useState('');
  const [occurredAt, setOccurredAt] = useState(() => toLocalInput(new Date().toISOString()));
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [last, setLast] = useState<DisciplineRecord | null>(null);
  const rules = useRules({ pageSize: 100, status: 'ACTIVE' });
  const create = useCreateRecord();
  const rule = rules.data?.data.find((r) => r.id === ruleId);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!student || !ruleId) return;
    create.mutate(
      {
        studentId: student.id,
        ruleId,
        occurredAt: occurredAt ? new Date(occurredAt).toISOString() : undefined,
        location: location.trim() || undefined,
        description: description.trim() || undefined,
      },
      {
        onSuccess: (rec) => {
          setLast(rec);
          setStudent(null);
          setRuleId('');
          setLocation('');
          setDescription('');
          toast.success(`Pelanggaran ${rec.student.name} tercatat (${rec.points} poin)`);
        },
      },
    );
  };

  return (
    <div className="flex w-full max-w-3xl flex-col gap-6">
      <PageHeader
        title="Catat pelanggaran"
        description="Pilih siswa dan jenis pelanggaran. Poin dihitung otomatis."
      />
      {last && (
        <Alert>
          <CheckCircle2 aria-hidden="true" />
          <AlertDescription>
            Tersimpan: {last.student.name} · {last.ruleName} · {last.points} poin
          </AlertDescription>
        </Alert>
      )}
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={submit} className="flex flex-col gap-5">
            {create.error && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertDescription>{create.error.message}</AlertDescription>
              </Alert>
            )}
            <StudentPicker
              id="discipline-student"
              queryKey={['discipline', 'search']}
              search={searchStudents}
              value={student}
              onChange={setStudent}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="discipline-rule">Jenis pelanggaran</Label>
              <SearchableSelect
                id="discipline-rule"
                value={ruleId}
                onValueChange={setRuleId}
                placeholder={
                  rules.data?.data.length === 0 ? 'Belum ada jenis pelanggaran' : 'Pilih...'
                }
                searchPlaceholder="Cari pelanggaran..."
                options={(rules.data?.data ?? []).map((r) => ({
                  value: r.id,
                  label: `${r.name} (${r.points} poin)`,
                  description: SEVERITY_LABELS[r.severity],
                }))}
              />
              {rule && (
                <div className="flex items-center gap-2 text-sm">
                  <SeverityBadge severity={rule.severity} />
                  <span className="font-semibold">{rule.points} poin</span>
                </div>
              )}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="discipline-at">Waktu kejadian</Label>
                <Input
                  id="discipline-at"
                  type="datetime-local"
                  value={occurredAt}
                  onChange={(e) => setOccurredAt(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="discipline-location">Lokasi (opsional)</Label>
                <Input
                  id="discipline-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Contoh: Gerbang sekolah"
                  maxLength={100}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="discipline-desc">Kronologi (opsional)</Label>
              <Textarea
                id="discipline-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={1000}
              />
            </div>
            <Button type="submit" size="lg" disabled={!student || !ruleId || create.isPending}>
              {create.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Simpan pelanggaran
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
