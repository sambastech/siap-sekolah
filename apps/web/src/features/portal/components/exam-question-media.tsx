import { Loader2, Volume2 } from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { playExamAudio, type PortalExamQuestion } from '../portal-modules-api';

type Media = NonNullable<PortalExamQuestion['media']>;

function LimitedAudio({ examId, audio }: { examId: string; audio: NonNullable<Media['audio']> }) {
  const ref = useRef<HTMLAudioElement>(null);
  const [played, setPlayed] = useState(audio.played);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(false);
  const left = audio.maxPlays - played;

  const play = async () => {
    setBusy(true);
    try {
      const res = await playExamAudio(examId, audio.id);
      setPlayed(res.played);
      await ref.current?.play();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border p-3">
      <audio
        ref={ref}
        src={audio.url}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onEnded={() => setPlaying(false)}
        onPause={() => setPlaying(false)}
      />
      <Button type="button" disabled={busy || playing || left <= 0} onClick={() => void play()}>
        {busy ? (
          <Loader2 className="animate-spin" aria-hidden="true" />
        ) : (
          <Volume2 className="size-4" aria-hidden="true" />
        )}
        {playing ? 'Sedang diputar...' : 'Putar audio'}
      </Button>
      <span className="text-sm text-muted-foreground">
        {left > 0 ? `Sisa ${left} kali putar` : 'Batas putar sudah habis'}
      </span>
    </div>
  );
}

export function QuestionMedia({ examId, media }: { examId: string; media?: Media }) {
  if (!media) return null;
  return (
    <div className="flex flex-col gap-3">
      {media.images.map((src) => (
        <img
          key={src}
          src={src}
          alt="Gambar soal"
          className="max-h-80 w-full rounded-xl border bg-muted/20 object-contain"
        />
      ))}
      {media.audio &&
        (media.audio.maxPlays > 0 ? (
          <LimitedAudio examId={examId} audio={media.audio} />
        ) : (
          <audio controls src={media.audio.url} className="w-full" />
        ))}
    </div>
  );
}
