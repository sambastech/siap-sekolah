import { currentLetterhead, kopHtml, type SchoolFallback } from '@/lib/print/letterhead';
import { escapeHtml, openPrintDocument } from '@/lib/print/print-document';

import type { OutgoingLetter } from './types';

const longDate = (ymd: string) =>
  new Date(`${ymd}T00:00:00`).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

const multiline = (text: string) => escapeHtml(text).replaceAll('\n', '<br/>');

const paragraphs = (text: string) =>
  text
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 12pt;text-align:justify">${multiline(p)}</p>`)
    .join('');

export function printOutgoingLetter(l: OutgoingLetter, school?: SchoolFallback) {
  const lh = currentLetterhead(school);
  const row = (label: string, value: string) =>
    `<tr><td style="width:24mm">${label}</td><td style="width:4mm">:</td><td>${escapeHtml(value)}</td></tr>`;
  const body = `
    ${kopHtml(lh)}
    <div style="display:flex;justify-content:space-between;gap:24px;margin-top:12pt">
      <table>
        ${row('Nomor', l.number)}
        ${l.attachmentNote ? row('Lampiran', l.attachmentNote) : ''}
        ${row('Hal', l.subject)}
      </table>
      <div style="white-space:nowrap">${escapeHtml(longDate(l.letterDate))}</div>
    </div>
    <div style="margin:24pt 0 12pt">Yth. ${multiline(l.recipient)}</div>
    ${l.body ? paragraphs(l.body) : ''}
    <div style="display:flex;justify-content:flex-end;margin-top:24pt">
      <div style="min-width:70mm">
        <div>${escapeHtml(lh.principalTitle)},</div>
        <div style="height:24mm"></div>
        <div>${lh.principalName ? escapeHtml(lh.principalName) : '&nbsp;'}</div>
        ${lh.principalNip ? `<div>NIP ${escapeHtml(lh.principalNip)}</div>` : ''}
      </div>
    </div>`;
  openPrintDocument(`Surat ${l.number}`, body, 'letter');
}
