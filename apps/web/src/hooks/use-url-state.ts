import { useCallback, useEffect, useState } from 'react';
import { type SetURLSearchParams, useSearchParams } from 'react-router';

import { useDebouncedValue } from '@/hooks/use-debounced-value';

let pending: Map<string, string | null> | null = null;

function queueParam(setParams: SetURLSearchParams, key: string, value: string | null) {
  if (!pending) {
    const batch = new Map<string, string | null>();
    pending = batch;
    queueMicrotask(() => {
      pending = null;
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          batch.forEach((v, k) => (v === null ? next.delete(k) : next.set(k, v)));
          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    });
  }
  pending.set(key, value);
}

export function useUrlState(
  key: string,
  defaultValue: string,
  allowed?: readonly string[],
): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw !== null && (!allowed || allowed.includes(raw)) ? raw : defaultValue;
  const setValue = useCallback(
    (next: string) =>
      queueParam(setParams, key, next === defaultValue || next === '' ? null : next),
    [setParams, key, defaultValue],
  );
  return [value, setValue];
}

export function useUrlNumber(key: string, defaultValue: number): [number, (value: number) => void] {
  const [raw, setRaw] = useUrlState(key, String(defaultValue));
  const parsed = Number(raw);
  const value = Number.isInteger(parsed) && parsed > 0 ? parsed : defaultValue;
  const setValue = useCallback((next: number) => setRaw(String(next)), [setRaw]);
  return [value, setValue];
}

export function useUrlSearch(key = 'q'): [string, (value: string) => void] {
  const [params, setParams] = useSearchParams();
  const [value, setValue] = useState(() => params.get(key) ?? '');
  const debounced = useDebouncedValue(value.trim(), 300);
  const current = params.get(key) ?? '';

  useEffect(() => {
    if (current !== debounced) queueParam(setParams, key, debounced || null);
  }, [current, debounced, key, setParams]);

  return [value, setValue];
}
