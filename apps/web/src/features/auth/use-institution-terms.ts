import { adaptTerms, getInstitutionTerms } from '@/lib/institution';

import { useMe } from './use-me';

export function useInstitutionTerms() {
  const { data } = useMe();
  return getInstitutionTerms(data?.school.institutionType);
}

export function useTermText() {
  const terms = useInstitutionTerms();
  return (text: string) => adaptTerms(text, terms);
}
