import { AlertCircle, Loader2 } from 'lucide-react';
import { useState } from 'react';

import type { FormField, FormValues } from '@/components/form-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUnsavedChanges } from '@/hooks/use-unsaved-changes';
import { ApiError } from '@/lib/api';

export function SettingsForm({
  fields,
  initial,
  onSave,
}: {
  fields: FormField[];
  initial: FormValues;
  onSave: (values: FormValues) => Promise<FormValues>;
}) {
  const [saved, setSaved] = useState(initial);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);
  const dirty = JSON.stringify(values) !== JSON.stringify(saved);
  useUnsavedChanges(dirty);
  const missing = fields.some(
    (f) => f.required && f.type !== 'checkbox' && !String(values[f.name] ?? '').trim(),
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      const next = await onSave(values);
      setSaved(next);
      setValues(next);
    } catch (err) {
      setError((err as Error).message);
      if (err instanceof ApiError) {
        const map: Record<string, string> = {};
        for (const d of err.details ?? []) map[d.field] = d.messages[0] ?? '';
        setFieldErrors(map);
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
      {error && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {fields.map((f) => {
          const id = `sf-${f.name}`;
          if (f.type === 'checkbox') {
            return (
              <label key={f.name} htmlFor={id} className="flex items-center gap-2 sm:col-span-2">
                <Checkbox
                  id={id}
                  checked={values[f.name] === true}
                  onCheckedChange={(c) => setValues((v) => ({ ...v, [f.name]: c === true }))}
                />
                <span className="text-sm">{f.label}</span>
              </label>
            );
          }
          const message = fieldErrors[f.name];
          return (
            <div key={f.name} className={`flex flex-col gap-2 ${f.wide ? 'sm:col-span-2' : ''}`}>
              <Label htmlFor={id}>{f.label}</Label>
              <Input
                id={id}
                type={f.type === 'number' ? 'text' : (f.type ?? 'text')}
                inputMode={f.type === 'number' ? 'numeric' : undefined}
                value={String(values[f.name] ?? '')}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
                placeholder={f.placeholder}
                maxLength={f.maxLength}
                aria-invalid={!!message}
              />
              {(message || f.hint) && (
                <p className={`text-xs ${message ? 'text-destructive' : 'text-muted-foreground'}`}>
                  {message || f.hint}
                </p>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={!dirty || missing || pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          Simpan
        </Button>
      </div>
    </form>
  );
}
