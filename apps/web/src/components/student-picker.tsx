import { useQuery } from '@tanstack/react-query';
import { Search, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebouncedValue } from '@/hooks/use-debounced-value';

export type PickedPerson = {
  id: string;
  name: string;
  nis?: string | null;
  classroomName?: string | null;
  extra?: string | null;
};

export function StudentPicker({
  id,
  label = 'Cari siswa',
  placeholder = 'Nama, NIS, atau NISN (min. 2 huruf)',
  queryKey,
  search,
  value,
  onChange,
}: {
  id: string;
  label?: string;
  placeholder?: string;
  queryKey: readonly unknown[];
  search: (term: string) => Promise<PickedPerson[]>;
  value: PickedPerson | null;
  onChange: (value: PickedPerson | null) => void;
}) {
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term.trim(), 300);
  const results = useQuery({
    queryKey: [...queryKey, debounced],
    queryFn: () => search(debounced),
    enabled: debounced.length >= 2 && !value,
  });

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <span className="text-sm font-medium">{label.replace(/^Cari /, '')}</span>
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/40 p-3">
          <div>
            <div className="font-medium">{value.name}</div>
            <div className="text-xs text-muted-foreground">
              {[value.nis, value.classroomName, value.extra].filter(Boolean).join(' · ')}
            </div>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null);
              setTerm('');
            }}
          >
            <X className="size-4" aria-hidden="true" />
            Ganti
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          id={id}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={placeholder}
          className="h-11 pl-9"
          autoComplete="off"
        />
      </div>
      {debounced.length >= 2 && (
        <ul className="flex flex-col divide-y rounded-lg border">
          {results.isLoading && <li className="p-3 text-sm text-muted-foreground">Mencari...</li>}
          {results.error && (
            <li className="p-3 text-sm text-destructive">{results.error.message}</li>
          )}
          {results.data?.length === 0 && (
            <li className="p-3 text-sm text-muted-foreground">Tidak ditemukan.</li>
          )}
          {results.data?.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => onChange(p)}
                className="flex min-h-12 w-full flex-col items-start px-3 py-2 text-left hover:bg-muted"
              >
                <span className="font-medium">{p.name}</span>
                <span className="text-xs text-muted-foreground">
                  {[p.nis, p.classroomName, p.extra].filter(Boolean).join(' · ')}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
