import { ImagePlus, Loader2, Music, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { mediaUrl, uploadMedia } from '../api';
import type { MediaDraft } from './question-draft';

function useUploader(accept: 'IMAGE' | 'AUDIO', onDone: (id: string) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = () => ref.current?.click();
  const input = (
    <input
      ref={ref}
      type="file"
      hidden
      aria-label={accept === 'IMAGE' ? 'Pilih file gambar soal' : 'Pilih file audio soal'}
      accept={accept === 'IMAGE' ? 'image/png,image/jpeg,image/webp' : 'audio/*'}
      onChange={async (e) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (!file) return;
        setBusy(true);
        try {
          const res = await uploadMedia(file);
          if (res.kind !== accept)
            throw new Error(accept === 'IMAGE' ? 'Pilih file gambar' : 'Pilih file audio');
          onDone(res.id);
        } catch (err) {
          toast.error((err as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    />
  );
  return { pick, busy, input };
}

function Thumb({ id, onRemove, small }: { id: string; onRemove: () => void; small?: boolean }) {
  return (
    <span className="relative inline-flex shrink-0">
      <img
        src={mediaUrl(id)}
        alt=""
        className={
          small ? 'size-9 rounded border object-cover' : 'h-20 w-28 rounded-md border object-cover'
        }
      />
      <button
        type="button"
        aria-label="Hapus gambar"
        onClick={onRemove}
        className="absolute -top-1.5 -right-1.5 rounded-full bg-background p-0.5 shadow ring-1 ring-border"
      >
        <X className="size-3" aria-hidden="true" />
      </button>
    </span>
  );
}

export function ImageSlot({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const up = useUploader('IMAGE', onChange);
  if (value) return <Thumb id={value} small onRemove={() => onChange(null)} />;
  return (
    <>
      {up.input}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label="Tambah gambar pilihan"
        disabled={up.busy}
        onClick={up.pick}
      >
        {up.busy ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <ImagePlus className="size-4" aria-hidden="true" />
        )}
      </Button>
    </>
  );
}

export function QuestionMediaFields({
  media,
  onChange,
}: {
  media: MediaDraft;
  onChange: (m: MediaDraft) => void;
}) {
  const image = useUploader('IMAGE', (id) => onChange({ ...media, images: [...media.images, id] }));
  const audio = useUploader('AUDIO', (id) => onChange({ ...media, audio: id }));
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3 sm:col-span-2">
      <Label>Media soal (opsional)</Label>
      <div className="flex flex-wrap items-center gap-3">
        {media.images.map((id) => (
          <Thumb
            key={id}
            id={id}
            onRemove={() => onChange({ ...media, images: media.images.filter((x) => x !== id) })}
          />
        ))}
        {media.images.length < 3 && (
          <>
            {image.input}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={image.busy}
              onClick={image.pick}
            >
              {image.busy ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-4" aria-hidden="true" />
              )}
              Gambar
            </Button>
          </>
        )}
        {!media.audio && (
          <>
            {audio.input}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={audio.busy}
              onClick={audio.pick}
            >
              {audio.busy ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Music className="size-4" aria-hidden="true" />
              )}
              Audio listening
            </Button>
          </>
        )}
      </div>
      {media.audio && (
        <div className="flex flex-wrap items-center gap-3">
          <audio controls src={mediaUrl(media.audio)} className="h-10 max-w-full" />
          <div className="flex items-center gap-2">
            <Label htmlFor="q-audio-plays" className="text-xs font-normal">
              Maks. putar
            </Label>
            <Input
              id="q-audio-plays"
              type="number"
              min={0}
              max={10}
              className="w-16"
              value={media.audioMaxPlays}
              onChange={(e) =>
                onChange({
                  ...media,
                  audioMaxPlays: Math.max(0, Math.min(10, Number(e.target.value) || 0)),
                })
              }
            />
            <span className="text-xs text-muted-foreground">0 = bebas</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange({ ...media, audio: null, audioMaxPlays: 0 })}
          >
            <X className="size-4" aria-hidden="true" />
            Hapus audio
          </Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Gambar PNG/JPG/WebP maks. 1 MB (maks. 3), audio MP3/OGG/M4A/WAV maks. 10 MB.
      </p>
    </div>
  );
}
