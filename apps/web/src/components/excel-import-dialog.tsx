import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { apiDownload, apiUpload } from '@/lib/api';

export type ExcelImportResult = {
  dryRun: boolean;
  totalRows: number;
  validCount: number;
  importedCount: number;
  errors: { row: number; message: string }[];
  preview?: Record<string, string>[];
};

type ExcelImportDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  templatePath: string;
  templateFilename: string;
  importPath: string;
  onImported: () => void;
};

export function ExcelImportDialog({
  open,
  onOpenChange,
  title,
  description,
  templatePath,
  templateFilename,
  importPath,
  onImported,
}: ExcelImportDialogProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExcelImportResult | null>(null);

  const reset = () => {
    setFile(null);
    setError(null);
    setResult(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleDownloadTemplate = async () => {
    setDownloading(true);
    setError(null);
    try {
      await apiDownload(templatePath, templateFilename);
      toast.success('Template Excel berhasil diunduh');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunduh template');
    } finally {
      setDownloading(false);
    }
  };

  const runUpload = async (dryRun: boolean) => {
    if (!file) return;
    if (dryRun) setChecking(true);
    else setImporting(true);
    setError(null);

    try {
      const form = new FormData();
      form.append('file', file);
      const sep = importPath.includes('?') ? '&' : '?';
      const res = await apiUpload<ExcelImportResult>(`${importPath}${sep}dryRun=${dryRun}`, form);
      setResult(res);
      if (!dryRun) {
        toast.success(`Berhasil mengimpor ${res.importedCount} data`);
        onImported();
        if (res.errors.length === 0) {
          reset();
          onOpenChange(false);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memproses file Excel');
    } finally {
      setChecking(false);
      setImporting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="size-5 text-primary" aria-hidden="true" />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col justify-between gap-3 rounded-lg border bg-muted/30 p-4 sm:flex-row sm:items-center">
            <div>
              <div className="text-sm font-semibold">1. Unduh template Excel (.xlsx)</div>
              <p className="text-xs text-muted-foreground">
                Gunakan template resmi agar nama kolom dan data referensi sesuai sistem.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={downloading}
              onClick={() => void handleDownloadTemplate()}
            >
              {downloading ? (
                <Loader2 className="animate-spin" aria-hidden="true" />
              ) : (
                <Download className="size-4" aria-hidden="true" />
              )}
              Unduh template
            </Button>
          </div>

          <div className="flex flex-col gap-2 rounded-lg border p-4">
            <div className="text-sm font-semibold">2. Pilih file Excel (.xlsx) &amp; validasi</div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                ref={fileRef}
                type="file"
                aria-label="Pilih file Excel (.xlsx)"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  setFile(f);
                  setResult(null);
                  setError(null);
                }}
                className="block w-full text-sm text-muted-foreground file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted"
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0"
                disabled={!file || checking || importing}
                onClick={() => void runUpload(true)}
              >
                {checking ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="size-4" aria-hidden="true" />
                )}
                Periksa file
              </Button>
            </div>
          </div>

          {result && (
            <div className="flex flex-col gap-3 rounded-lg border p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold">
                  {result.dryRun ? 'Hasil validasi (Pratinjau)' : 'Hasil import'}
                </span>
                <Badge variant="outline">Total: {result.totalRows} baris</Badge>
                <Badge variant="secondary" className="gap-1">
                  <CheckCircle2 className="size-3" aria-hidden="true" />
                  Valid: {result.validCount}
                </Badge>
                {result.errors.length > 0 && (
                  <Badge variant="destructive">Error: {result.errors.length}</Badge>
                )}
              </div>

              {result.errors.length > 0 && (
                <div className="max-h-48 overflow-y-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-secondary/60 hover:bg-secondary/60">
                        <TableHead className="w-20">Baris</TableHead>
                        <TableHead>Keterangan error</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.errors.slice(0, 50).map((err, i) => (
                        <TableRow key={i}>
                          <TableCell className="font-mono text-xs">#{err.row}</TableCell>
                          <TableCell className="text-xs text-destructive">{err.message}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {result.errors.length === 0 && result.validCount > 0 && result.dryRun && (
                <p className="text-xs text-muted-foreground">
                  Semua baris valid dan siap diimpor. Klik <strong>Mulai import</strong> untuk
                  menyimpan data ke database.
                </p>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="border-t pt-4">
          <Button
            type="button"
            variant="outline"
            disabled={checking || importing}
            onClick={() => onOpenChange(false)}
          >
            Tutup
          </Button>
          <Button
            type="button"
            disabled={!file || !result || result.validCount === 0 || importing || checking}
            onClick={() => void runUpload(false)}
          >
            {importing && <Loader2 className="animate-spin" aria-hidden="true" />}
            Mulai import ({result?.validCount ?? 0} data valid)
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
