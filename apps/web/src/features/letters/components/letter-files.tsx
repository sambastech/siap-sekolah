import { FileText, Loader2, Paperclip } from 'lucide-react';
import { useRef } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import type { LetterFile } from '../types';

const size = (n: number) =>
  n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;

export function LetterFiles({
  files,
  urlFor,
  onUpload,
  uploading,
}: {
  files: LetterFile[];
  urlFor: (fileId: string) => string;
  onUpload?: (file: File) => Promise<unknown>;
  uploading?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-col gap-2">
      {files.length === 0 && <p className="text-sm text-muted-foreground">Belum ada lampiran.</p>}
      <ul className="flex flex-col gap-1">
        {files.map((f) => (
          <li key={f.id}>
            <a
              href={urlFor(f.id)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 text-sm hover:underline"
            >
              <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
              {f.originalName}
              <span className="text-xs text-muted-foreground">{size(f.size)}</span>
            </a>
          </li>
        ))}
      </ul>
      {onUpload && (
        <>
          <input
            ref={input}
            type="file"
            hidden
            aria-label="Pilih file lampiran surat"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) onUpload(file).catch((err: Error) => toast.error(err.message));
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            disabled={uploading}
            onClick={() => input.current?.click()}
          >
            {uploading ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Paperclip className="size-4" aria-hidden="true" />
            )}
            Unggah pindaian (PDF/gambar, maks. 5 MB)
          </Button>
        </>
      )}
    </div>
  );
}
