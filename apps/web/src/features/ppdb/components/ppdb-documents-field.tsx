import { AlertCircle, FileText, Loader2, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatBytesKb } from '@/lib/image-compress';
import {
  PPDB_DOC_TYPE_LABELS,
  PPDB_DOC_TYPE_SHORT,
  ppdbDocTypesForLevel,
  type PublicPpdbInfo,
} from '../types';
import type { PublicPpdbState } from './use-public-ppdb-state';

export function PpdbDocumentsField({
  ppdb,
  selectedPeriod,
}: {
  ppdb: PublicPpdbState;
  selectedPeriod: PublicPpdbInfo['periods'][number] | undefined;
}) {
  const {
    applyMut,
    compressingDoc,
    docError,
    handlePickDoc,
    pendingDocs,
    setPendingDocs,
    terms,
    trackId,
  } = ppdb;

  const selectedTrack = selectedPeriod?.tracks.find((t) => t.id === trackId);

  const isPrestasiTrack = !!selectedTrack?.name.toLowerCase().includes('prestasi');

  return (
    <div className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-4">
      <div>
        <div className="text-sm font-semibold">Unggah Berkas (Opsional · Maks. 1 MB / file)</div>
        <p className="text-xs text-muted-foreground">
          Format PDF, JPG, atau PNG. Foto akan otomatis dikompresi sebelum diunggah.
        </p>
      </div>

      {docError && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertDescription>{docError}</AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {ppdbDocTypesForLevel(terms.level).map((docType) => (
          <div key={docType} className="flex flex-col gap-1.5">
            <Label htmlFor={`pub-doc-${docType}`}>{PPDB_DOC_TYPE_LABELS[docType]}</Label>
            <Input
              id={`pub-doc-${docType}`}
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              disabled={compressingDoc || applyMut.isPending}
              onChange={(e) => {
                void handlePickDoc(docType, e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        ))}

        {isPrestasiTrack && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="pub-doc-piagam">Piagam / Sertifikat Prestasi</Label>
            <Input
              id="pub-doc-piagam"
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              disabled={compressingDoc || applyMut.isPending}
              onChange={(e) => {
                void handlePickDoc('PIAGAM', e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </div>
        )}
      </div>

      {compressingDoc && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          Mengompresi berkas...
        </p>
      )}

      {pendingDocs.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {pendingDocs.map((item, idx) => (
            <div
              key={`${item.docType}-${item.file.name}-${idx}`}
              className="flex items-center justify-between gap-2 rounded border bg-background px-2.5 py-1.5 text-xs"
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <FileText className="size-3.5 shrink-0 text-primary" />
                <Badge variant="outline" className="shrink-0 text-2xs">
                  {PPDB_DOC_TYPE_SHORT[item.docType]}
                </Badge>
                <span className="truncate font-medium">{item.file.name}</span>
                <span className="shrink-0 text-muted-foreground">
                  ({formatBytesKb(item.file.size)})
                </span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-6 text-destructive hover:text-destructive"
                onClick={() => setPendingDocs((prev) => prev.filter((_, i) => i !== idx))}
                aria-label="Hapus berkas"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
