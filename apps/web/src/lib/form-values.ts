export function blankToNull(v: string | boolean | undefined): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t === '' ? null : t;
}

export function blankToUndefined(v: string | boolean | undefined): string | undefined {
  return blankToNull(v) ?? undefined;
}
