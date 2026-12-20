import { FileText, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from 'cn';

import { SearchableSelect } from '@/components/searchable-select';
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
import { useDebouncedValue } from '@/hooks/use-debounced-value';

import { useComposePeople, useOutgoingMeta, useRenderTemplate } from '../hooks';
import { AUDIENCE_LABEL } from '../labels';
import { OutgoingDialog, type OutgoingDraft } from './outgoing-dialog';

const today = () => new Date().toLocaleDateString('sv-SE');

export function TemplatePickerButton() {
  const meta = useOutgoingMeta();
  const render = useRenderTemplate();
  const [open, setOpen] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const [letterDate, setLetterDate] = useState(today);
  const [search, setSearch] = useState('');
  const [personId, setPersonId] = useState('');
  const [draft, setDraft] = useState<OutgoingDraft | null>(null);
  const templates = meta.data?.templates ?? [];
  const template = templates.find((t) => t.id === templateId);
  const audience = template?.audience ?? 'NONE';
  const debounced = useDebouncedValue(search.trim(), 300);
  const people = useComposePeople(audience, debounced, open && audience !== 'NONE');

  const reset = () => {
    setTemplateId('');
    setSearch('');
    setPersonId('');
    setLetterDate(today());
  };

  const submit = () => {
    if (!template) return;
    render.mutate(
      {
        templateId,
        letterDate,
        ...(audience === 'STUDENT' ? { studentId: personId } : {}),
        ...(audience === 'TEACHER' ? { teacherId: personId } : {}),
      },
      {
        onSuccess: (r) => {
          setOpen(false);
          reset();
          setDraft({
            templateId: r.templateId,
            classificationId: r.classificationId,
            letterDate: r.letterDate,
            subject: r.subject,
            body: r.body,
          });
        },
        onError: (e) => toast.error(e.message),
      },
    );
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FileText className="size-4" aria-hidden="true" />
        Dari template
      </Button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) reset();
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Buat surat dari template</DialogTitle>
            <DialogDescription>
              Isian data siswa/pegawai dan kop sekolah terisi otomatis. Isi surat masih bisa diubah
              sebelum diterbitkan.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="tpl-pick">Template</Label>
              <SearchableSelect
                id="tpl-pick"
                value={templateId}
                onValueChange={(v) => {
                  setTemplateId(v);
                  setPersonId('');
                  setSearch('');
                }}
                options={templates.map((t) => ({
                  value: t.id,
                  label: t.name,
                  description: AUDIENCE_LABEL[t.audience],
                }))}
                placeholder={templates.length ? 'Pilih template' : 'Belum ada template aktif'}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="tpl-date">Tanggal surat</Label>
              <Input
                id="tpl-date"
                type="date"
                value={letterDate}
                onChange={(e) => setLetterDate(e.target.value)}
              />
            </div>
            {audience !== 'NONE' && (
              <div className="flex flex-col gap-2">
                <Label htmlFor="tpl-person">{audience === 'STUDENT' ? 'Siswa' : 'Pegawai'}</Label>
                <Input
                  id="tpl-person"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={audience === 'STUDENT' ? 'Cari nama, NIS, NISN' : 'Cari nama, NIP'}
                />
                <div
                  role="listbox"
                  aria-label="Hasil pencarian"
                  className="flex max-h-52 flex-col overflow-y-auto rounded-md border"
                >
                  {(people.data ?? []).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      role="option"
                      aria-selected={p.id === personId}
                      onClick={() => setPersonId(p.id)}
                      className={cn(
                        'flex justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-muted',
                        p.id === personId && 'bg-primary/10 font-medium',
                      )}
                    >
                      <span>{p.name}</span>
                      <span className="text-xs text-muted-foreground">{p.code ?? ''}</span>
                    </button>
                  ))}
                  {people.data?.length === 0 && (
                    <p className="px-3 py-2 text-sm text-muted-foreground">Tidak ditemukan.</p>
                  )}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={
                !template || !letterDate || (audience !== 'NONE' && !personId) || render.isPending
              }
              onClick={submit}
            >
              {render.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Lanjutkan
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <OutgoingDialog
        letter={draft ? 'new' : null}
        draft={draft ?? undefined}
        onClose={() => setDraft(null)}
      />
    </>
  );
}
