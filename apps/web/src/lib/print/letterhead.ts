import { queryClient } from '@/lib/query-client';

import { escapeHtml } from './print-document';

export type Letterhead = {
  parentAgency: string | null;
  department: string | null;
  schoolName: string;
  npsn: string | null;
  accreditation: string | null;
  address: string | null;
  postalCode: string | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  leftLogoUrl: string | null;
  rightLogoUrl: string | null;
  signCity: string | null;
  principalTitle: string;
  principalName: string | null;
  principalNip: string | null;
};

export type SchoolFallback = { name: string; logoUrl?: string | null; npsn?: string | null };

export type SignatureBox = {
  caption: string[];
  name?: string | null;
  nip?: string | null;
  dated?: boolean;
};

export const LETTERHEAD_KEY = ['letterhead'] as const;

export function currentLetterhead(fallback?: SchoolFallback): Letterhead {
  const cached = queryClient.getQueryData<Letterhead>(LETTERHEAD_KEY);
  if (cached) return cached;
  return {
    parentAgency: null,
    department: null,
    schoolName: fallback?.name ?? '',
    npsn: fallback?.npsn ?? null,
    accreditation: null,
    address: null,
    postalCode: null,
    phone: null,
    email: null,
    website: null,
    leftLogoUrl: fallback?.logoUrl ?? null,
    rightLogoUrl: null,
    signCity: null,
    principalTitle: 'Kepala Sekolah',
    principalName: null,
    principalNip: null,
  };
}

function logo(url: string | null): string {
  return `<div class="kop-logo">${url ? `<img src="${escapeHtml(url)}" alt="" />` : ''}</div>`;
}

function joined(parts: (string | null | false)[], sep: string): string {
  return parts.filter((p): p is string => !!p).join(sep);
}

export function kopHtml(lh: Letterhead): string {
  const identity = joined(
    [lh.npsn && `NPSN: ${lh.npsn}`, lh.accreditation && `Terakreditasi ${lh.accreditation}`],
    ' · ',
  );
  const address = joined([lh.address, lh.postalCode && `Kode Pos ${lh.postalCode}`], ', ');
  const contact = joined(
    [
      lh.phone && `Telp. ${lh.phone}`,
      lh.email && `Email: ${lh.email}`,
      lh.website && `Website: ${lh.website}`,
    ],
    ' · ',
  );
  const line = (text: string | null, cls: string) =>
    text ? `<div class="${cls}">${escapeHtml(text)}</div>` : '';
  return `
    <div class="kop">
      ${logo(lh.leftLogoUrl)}
      <div class="kop-text">
        ${line(lh.parentAgency, 'kop-line')}
        ${line(lh.department, 'kop-line')}
        ${line(lh.schoolName, 'kop-name')}
        ${line(identity || null, 'kop-meta')}
        ${line(address || null, 'kop-meta')}
        ${line(contact || null, 'kop-meta')}
      </div>
      ${logo(lh.rightLogoUrl)}
    </div>`;
}

export function docHeaderHtml(
  lh: Letterhead,
  title: string,
  subtitle?: string | null,
  badgeHtml = '',
): string {
  return `
    ${kopHtml(lh)}
    <div class="doc-head">
      <h1>${escapeHtml(title)}</h1>
      ${subtitle ? `<div class="doc-no">${escapeHtml(subtitle)}</div>` : ''}
      ${badgeHtml}
    </div>`;
}

export function todayLongId(): string {
  return new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function principalSignature(lh: Letterhead, lead = 'Mengetahui,'): SignatureBox {
  return { caption: [lead, `${lh.principalTitle},`], name: lh.principalName, nip: lh.principalNip };
}

function boxHtml(lh: Letterhead, b: SignatureBox): string {
  const place = b.dated
    ? `<div class="sig-place">${escapeHtml(joined([lh.signCity, todayLongId()], ', '))}</div>`
    : '';
  return `<div class="sig-box">
      ${place}<div>${b.caption.map(escapeHtml).join('<br/>')}</div>
      <div class="sig-space"></div>
      <div class="sig-name">${b.name ? escapeHtml(b.name) : '&nbsp;'}</div>
      ${b.nip ? `<div class="sig-nip">NIP. ${escapeHtml(b.nip)}</div>` : ''}
    </div>`;
}

export function signaturesHtml(lh: Letterhead, boxes: SignatureBox[]): string {
  if (boxes.length === 1) return `<div class="sig-center">${boxHtml(lh, boxes[0])}</div>`;
  return `<div class="signatures">${boxes.map((b) => boxHtml(lh, b)).join('')}</div>`;
}
