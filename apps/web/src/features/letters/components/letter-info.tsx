import { Badge } from '@/components/ui/badge';
import { formatDate } from '@/lib/format';

import { PRIORITY_LABEL, SECURITY_LABEL } from '../labels';
import type { IncomingLetter } from '../types';

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-0.5 text-sm">{children}</div>
    </div>
  );
}

export function LetterInfo({ letter: l }: { letter: IncomingLetter }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <Item label="No. agenda">{l.agendaNumber}</Item>
      <Item label="Diterima">{formatDate(l.receivedOn)}</Item>
      <Item label="Nomor surat">{l.letterNumber}</Item>
      <Item label="Tanggal surat">{l.letterDate ? formatDate(l.letterDate) : '—'}</Item>
      <Item label="Pengirim">{l.sender}</Item>
      <Item label="Klasifikasi">
        {l.classification ? `${l.classification.code} — ${l.classification.name}` : '—'}
      </Item>
      <Item label="Sifat">
        <span className="flex flex-wrap gap-1">
          <Badge variant={l.priority === 'NORMAL' ? 'outline' : 'destructive'}>
            {PRIORITY_LABEL[l.priority]}
          </Badge>
          <Badge variant="secondary">{SECURITY_LABEL[l.security]}</Badge>
        </span>
      </Item>
      <Item label="Status">{l.status === 'DONE' ? 'Selesai' : 'Proses'}</Item>
      {l.summary && (
        <div className="col-span-2 sm:col-span-4">
          <Item label="Ringkasan">
            <span className="whitespace-pre-line">{l.summary}</span>
          </Item>
        </div>
      )}
    </div>
  );
}
