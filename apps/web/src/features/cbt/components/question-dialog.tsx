import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Textarea } from '@/components/ui/textarea';

import { useSaveQuestion } from '../hooks';
import { TYPE_OPTIONS } from '../question-types';
import type { Question, QuestionType } from '../types';
import { draftFrom, draftPayload, mediaFrom } from './question-draft';
import { QuestionMediaFields } from './question-media-fields';
import { QuestionTypeFields } from './question-type-fields';

type Props = {
  question: Question | 'new' | null;
  defaultSubject?: string;
  onClose: () => void;
};

export function QuestionDialog(props: Props) {
  return (
    <Dialog open={props.question !== null} onOpenChange={(o) => !o && props.onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        {props.question !== null && <QuestionForm {...props} />}
      </DialogContent>
    </Dialog>
  );
}

function QuestionForm({ question, defaultSubject, onClose }: Props) {
  const save = useSaveQuestion();
  const current = question && question !== 'new' ? question : null;
  const locked = !!current && current.usedInExams > 0;
  const [subject, setSubject] = useState(current?.subject ?? defaultSubject ?? '');
  const [type, setType] = useState<QuestionType>(current?.type ?? 'SINGLE');
  const [prompt, setPrompt] = useState(current?.prompt ?? '');
  const [points, setPoints] = useState(String(current?.points ?? 1));
  const [isActive, setIsActive] = useState(current?.isActive ?? true);
  const [draft, setDraft] = useState(() => draftFrom(current));
  const [media, setMedia] = useState(() => mediaFrom(current));
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (save.isPending) return;
    setError(null);
    try {
      await save.mutateAsync({
        id: current?.id,
        body: {
          subject: subject.trim(),
          type,
          prompt: prompt.trim(),
          points: Number(points) || 1,
          isActive,
          ...draftPayload(type, draft, media),
        },
      });
      toast.success('Soal disimpan');
      onClose();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{current ? 'Ubah soal' : 'Tambah soal'}</DialogTitle>
        {locked && (
          <DialogDescription>
            Soal yang sudah dipakai di ujian dan dikerjakan siswa hanya bisa diubah status aktifnya.
          </DialogDescription>
        )}
      </DialogHeader>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="q-subject">
              Mapel<span className="text-destructive"> *</span>
            </Label>
            <Input
              id="q-subject"
              value={subject}
              maxLength={100}
              placeholder="Contoh: Matematika"
              onChange={(e) => setSubject(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="q-type">Jenis soal</Label>
            <SearchableSelect
              id="q-type"
              value={type}
              onValueChange={(v) => setType(v as QuestionType)}
              placeholder="Pilih jenis"
              searchPlaceholder="Cari..."
              options={TYPE_OPTIONS}
            />
          </div>
          <div className="flex flex-col gap-2 sm:col-span-2">
            <Label htmlFor="q-prompt">
              Pertanyaan<span className="text-destructive"> *</span>
            </Label>
            <Textarea
              id="q-prompt"
              rows={3}
              maxLength={4000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
            />
          </div>
          <QuestionMediaFields media={media} onChange={setMedia} />
          <QuestionTypeFields type={type} draft={draft} onChange={setDraft} />
          <div className="flex flex-col gap-2">
            <Label htmlFor="q-points">{type === 'ESSAY' ? 'Skor maksimal' : 'Bobot'}</Label>
            <Input
              id="q-points"
              type="number"
              inputMode="numeric"
              min={1}
              max={100}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
            />
          </div>
          <label htmlFor="q-active" className="flex items-center gap-2 self-end pb-2">
            <Checkbox
              id="q-active"
              checked={isActive}
              onCheckedChange={(c) => setIsActive(c === true)}
            />
            <span className="text-sm">Aktif (bisa dipakai di ujian)</span>
          </label>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={save.isPending || !subject.trim() || !prompt.trim()}>
            {save.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
            Simpan
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
