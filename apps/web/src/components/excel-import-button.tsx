import { useQueryClient } from '@tanstack/react-query';
import { Upload } from 'lucide-react';
import { useState } from 'react';

import { ExcelImportDialog } from '@/components/excel-import-dialog';
import { Button } from '@/components/ui/button';

export function ExcelImportButton({
  title,
  description,
  templatePath,
  templateFilename,
  importPath,
  invalidateKey,
  label = 'Import Excel',
}: {
  title: string;
  description: string;
  templatePath: string;
  templateFilename: string;
  importPath: string;
  invalidateKey: readonly unknown[];
  label?: string;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Upload className="size-4" aria-hidden="true" />
        {label}
      </Button>
      {open && (
        <ExcelImportDialog
          open={open}
          onOpenChange={setOpen}
          title={title}
          description={description}
          templatePath={templatePath}
          templateFilename={templateFilename}
          importPath={importPath}
          onImported={() => void qc.invalidateQueries({ queryKey: invalidateKey })}
        />
      )}
    </>
  );
}
