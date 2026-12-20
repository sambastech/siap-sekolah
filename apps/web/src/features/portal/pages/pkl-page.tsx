import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Calendar, Send, UserCheck } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDateId } from '@/features/core/types';
import { pklApi } from '@/features/pkl/api';
import { JOURNAL_STATUS_LABEL, PLACEMENT_STATUS_LABEL } from '@/features/pkl/types';

export function Component() {
  const qc = useQueryClient();
  const [journalDate, setJournalDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [activity, setActivity] = useState('');
  const [note, setNote] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['portal', 'pkl'],
    queryFn: pklApi.portalOverview,
  });

  const save = useMutation({
    mutationFn: pklApi.portalSaveJournal,
    onSuccess: () => {
      toast.success('Jurnal PKL berhasil dikirim');
      setActivity('');
      setNote('');
      void qc.invalidateQueries({ queryKey: ['portal', 'pkl'] });
    },
    onError: (err) => toast.error(err instanceof Error ? err.message : 'Gagal menyimpan jurnal'),
  });

  if (isLoading) {
    return <div className="p-4 text-sm text-muted-foreground">Memuat data PKL...</div>;
  }

  const p = data?.placement;
  if (!p) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Praktik Kerja Lapangan (PKL)</CardTitle>
          <CardDescription>
            Anda belum memiliki data penempatan PKL aktif. Hubungi koordinator PKL atau wali kelas
            bila Anda dijadwalkan mengikuti PKL.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const canSubmit = p.status === 'REGISTERED' || p.status === 'ACTIVE';

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Penempatan PKL Saya</CardTitle>
              <CardDescription>{p.period.name}</CardDescription>
            </div>
            <Badge>{PLACEMENT_STATUS_LABEL[p.status]}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-1.5 font-medium">
              <Building2 className="size-4 text-muted-foreground" />
              {p.partner.name}
            </div>
            <div className="text-muted-foreground">
              {[p.partner.address, p.partner.city].filter(Boolean).join(', ') || 'Alamat belum diisi'}
            </div>
            {p.mentorName && <div className="text-xs">Mentor DUDI: {p.mentorName}</div>}
          </div>
          <div className="space-y-1 text-sm">
            <div className="flex items-center gap-1.5 font-medium">
              <UserCheck className="size-4 text-muted-foreground" />
              Pembimbing: {p.teacher?.name ?? 'Belum ditentukan'}
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Calendar className="size-4" />
              {formatDateId(p.startDate)} – {formatDateId(p.endDate)}
            </div>
            {p.finalScore !== null && (
              <div className="pt-1 font-medium text-primary">
                Nilai Akhir: {p.finalScore} ({p.predicate})
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {canSubmit && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Isi Jurnal Harian PKL</CardTitle>
            <CardDescription>
              Catat aktivitas kerja harian Anda untuk diverifikasi guru pembimbing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className="grid gap-3"
              onSubmit={(e) => {
                e.preventDefault();
                save.mutate({ journalDate, activity, note: note || undefined });
              }}
            >
              <div className="max-w-xs">
                <Label>Tanggal Kegiatan</Label>
                <Input
                  type="date"
                  value={journalDate}
                  onChange={(e) => setJournalDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Uraian Kegiatan</Label>
                <Textarea
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  rows={3}
                  placeholder="Tuliskan kegiatan yang dikerjakan hari ini..."
                  required
                />
              </div>
              <div>
                <Label>Catatan / Kendala (opsional)</Label>
                <Input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Misal: didampingi mentor industri"
                />
              </div>
              <div>
                <Button type="submit" disabled={save.isPending}>
                  <Send className="mr-1.5 size-4" />
                  {save.isPending ? 'Mengirim...' : 'Simpan Jurnal'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Riwayat Jurnal ({p.journals.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {p.journals.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada jurnal harian.</p>
          )}
          {p.journals.map((j) => (
            <div key={j.id} className="rounded-lg border p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{formatDateId(j.journalDate)}</span>
                <Badge
                  variant={
                    j.status === 'APPROVED'
                      ? 'default'
                      : j.status === 'REVISION'
                        ? 'destructive'
                        : 'outline'
                  }
                >
                  {JOURNAL_STATUS_LABEL[j.status]}
                </Badge>
              </div>
              <p className="mt-1.5">{j.activity}</p>
              {j.note && <p className="mt-1 text-xs text-muted-foreground">Catatan: {j.note}</p>}
              {j.teacherComment && (
                <p className="mt-1.5 rounded bg-muted/60 px-2 py-1 text-xs">
                  Tanggapan pembimbing: {j.teacherComment}
                </p>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

