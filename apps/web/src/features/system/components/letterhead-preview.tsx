import { useMemo } from 'react';

import {
  docHeaderHtml,
  principalSignature,
  signaturesHtml,
  type Letterhead,
} from '@/lib/print/letterhead';
import { printDocumentHtml } from '@/lib/print/print-document';

export function LetterheadPreview({ letterhead }: { letterhead: Letterhead }) {
  const html = useMemo(() => {
    const body = `
      ${docHeaderHtml(letterhead, 'CONTOH DOKUMEN', 'Nomor: 001/SK/XII/2026')}
      <p>Isi dokumen cetak (kuitansi, rekening koran, rapor, leger, laporan) tampil di sini.</p>
      ${signaturesHtml(letterhead, [
        { caption: ['Petugas,'] },
        {
          ...principalSignature(letterhead, ''),
          caption: [`${letterhead.principalTitle},`],
          dated: true,
        },
      ])}`;
    return printDocumentHtml('Pratinjau kop surat', body, 'receipt', false);
  }, [letterhead]);

  return (
    <iframe
      title="Pratinjau kop surat"
      srcDoc={html}
      sandbox=""
      className="h-[520px] w-full rounded-lg border bg-white"
    />
  );
}
