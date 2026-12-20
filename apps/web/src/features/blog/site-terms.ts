import {
  DEFAULT_LEADER_TITLES,
  PROGRAM_DESCRIPTIONS,
  type InstitutionTerms,
  type InstitutionType,
} from '@/lib/institution';

import type { WebsiteConfig, WebsiteLayoutPreset } from './types';

export {
  DEFAULT_LEADER_TITLES,
  getInstitutionTerms,
  INSTITUTION_TYPE_OPTIONS,
  type InstitutionTerms,
} from '@/lib/institution';

export const RECOMMENDED_LAYOUT: Record<InstitutionType, WebsiteLayoutPreset> = {
  tk: 'playful',
  sd: 'modern-split',
  smp: 'classic',
  sma: 'classic',
  smk: 'vocational',
  ra: 'madrasah',
  mi: 'madrasah',
  mts: 'madrasah',
  ma: 'madrasah',
  mak: 'madrasah',
};

export function leaderTitle(
  website: Pick<WebsiteConfig, 'principalTitle'>,
  terms: InstitutionTerms,
) {
  const title = website.principalTitle.trim();
  if (!title || DEFAULT_LEADER_TITLES.includes(title)) return terms.leader;
  return title;
}

export type ProgramItem = {
  code: string;
  name: string;
  imageUrl: string | null;
  summary: string;
};

function initials(title: string) {
  const letters = title
    .split(/[\s&/-]+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .map((w) => w[0]!.toUpperCase())
    .join('');
  return (letters || title.slice(0, 2).toUpperCase()).slice(0, 3);
}

export function resolvePrograms(
  website: Pick<WebsiteConfig, 'programs' | 'programsTitle'> | undefined,
  majors: ProgramItem[],
  baseTerms: InstitutionTerms,
): { items: ProgramItem[]; terms: InstitutionTerms; fromMajors: boolean } {
  const fromMajors = majors.length > 0;
  const seen = new Set<string>();
  const items = fromMajors
    ? majors
    : (website?.programs ?? []).map((p, idx) => {
        let code = initials(p.title);
        if (seen.has(code)) code = `${code}${idx + 1}`;
        seen.add(code);
        return { code, name: p.title, imageUrl: p.imageUrl, summary: p.description };
      });
  const fallbackLabel = fromMajors
    ? baseTerms.program
    : baseTerms.level === 'paud'
      ? 'Program Kegiatan'
      : 'Program Unggulan';
  const program = website?.programsTitle?.trim() || fallbackLabel;
  const programDescription = fromMajors
    ? baseTerms.programDescription
    : baseTerms.level === 'paud'
      ? PROGRAM_DESCRIPTIONS.paud
      : PROGRAM_DESCRIPTIONS.basic;
  return {
    items,
    fromMajors,
    terms: { ...baseTerms, program, programDescription },
  };
}
