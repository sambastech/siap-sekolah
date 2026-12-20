import { AlertCircle, Loader2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { SearchableSelect } from '@/components/searchable-select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/lib/api';
import { cn } from 'cn';

export type FormValues = Record<string, string | boolean>;

export type FormField = {
  name: string;
  label: string;
  type?:
    | 'text'
    | 'textarea'
    | 'number'
    | 'date'
    | 'datetime-local'
    | 'select'
    | 'checkbox'
    | 'checkboxes';
  options?: { value: string; label: string }[];
  required?: boolean;
  placeholder?: string;
  hint?: string;
  maxLength?: number;
  wide?: boolean;
  hidden?: (values: FormValues) => boolean;
};

type FormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: ReactNode;
  fields: FormField[];
  initial: FormValues;
  submitLabel?: string;
  onSubmit: (values: FormValues) => Promise<unknown>;
  children?: ReactNode;
};

export function FormDialog(props: FormDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <FormDialogBody {...props} />
      </DialogContent>
    </Dialog>
  );
}

function FormDialogBody({
  onOpenChange,
  title,
  description,
  fields,
  initial,
  submitLabel = 'Simpan',
  onSubmit,
  children,
}: FormDialogProps) {
  const [values, setValues] = useState<FormValues>(initial);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, setPending] = useState(false);

  const visible = fields.filter((f) => !f.hidden?.(values));
  const missing = visible.some(
    (f) => f.required && f.type !== 'checkbox' && !String(values[f.name] ?? '').trim(),
  );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (missing || pending) return;
    setPending(true);
    setError(null);
    setFieldErrors({});
    try {
      await onSubmit(values);
      onOpenChange(false);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        const map: Record<string, string> = {};
        for (const d of err.details ?? []) map[d.field] = d.messages[0] ?? '';
        setFieldErrors(map);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setPending(false);
    }
  };

  const set = (name: string, value: string | boolean) =>
    setValues((prev) => ({ ...prev, [name]: value }));

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        {description && <DialogDescription>{description}</DialogDescription>}
      </DialogHeader>
      <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {visible.map((f) => {
            const id = `fd-${f.name}`;
            const value = values[f.name];
            const message = fieldErrors[f.name];
            if (f.type === 'checkbox') {
              return (
                <label key={f.name} htmlFor={id} className="flex items-center gap-2 sm:col-span-2">
                  <Checkbox
                    id={id}
                    checked={value === true}
                    onCheckedChange={(c) => set(f.name, c === true)}
                  />
                  <span className="text-sm">{f.label}</span>
                </label>
              );
            }
            return (
              <div
                key={f.name}
                className={cn(
                  'flex flex-col gap-2',
                  (f.wide || f.type === 'textarea' || f.type === 'checkboxes') && 'sm:col-span-2',
                )}
              >
                <Label htmlFor={id}>
                  {f.label}
                  {f.required && <span className="text-destructive"> *</span>}
                </Label>
                {f.type === 'textarea' ? (
                  <Textarea
                    id={id}
                    value={String(value ?? '')}
                    onChange={(e) => set(f.name, e.target.value)}
                    placeholder={f.placeholder}
                    maxLength={f.maxLength}
                    rows={3}
                  />
                ) : f.type === 'checkboxes' ? (
                  <CheckboxGroup
                    id={id}
                    value={String(value ?? '')}
                    options={f.options ?? []}
                    onChange={(v) => set(f.name, v)}
                  />
                ) : f.type === 'select' ? (
                  <SearchableSelect
                    id={id}
                    value={String(value ?? '')}
                    onValueChange={(v) => set(f.name, v)}
                    placeholder={f.placeholder ?? 'Pilih...'}
                    searchPlaceholder="Cari..."
                    options={f.options ?? []}
                  />
                ) : (
                  <Input
                    id={id}
                    type={f.type ?? 'text'}
                    inputMode={f.type === 'number' ? 'numeric' : undefined}
                    value={String(value ?? '')}
                    onChange={(e) => set(f.name, e.target.value)}
                    placeholder={f.placeholder}
                    maxLength={f.maxLength}
                    aria-invalid={!!message}
                  />
                )}
                {(message || f.hint) && (
                  <p
                    className={cn(
                      'text-xs',
                      message ? 'text-destructive' : 'text-muted-foreground',
                    )}
                  >
                    {message || f.hint}
                  </p>
                )}
              </div>
            );
          })}
        </div>
        {children}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={pending}
          >
            Batal
          </Button>
          <Button type="submit" disabled={missing || pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

function CheckboxGroup({
  id,
  value,
  options,
  onChange,
}: {
  id: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  const selected = new Set(value ? value.split(',') : []);
  const toggle = (v: string, on: boolean) => {
    const next = new Set(selected);
    if (on) next.add(v);
    else next.delete(v);
    onChange(
      options
        .filter((o) => next.has(o.value))
        .map((o) => o.value)
        .join(','),
    );
  };
  return (
    <div
      id={id}
      role="group"
      className="grid grid-cols-2 gap-2 rounded-md border p-3 sm:grid-cols-3"
    >
      {options.map((o) => (
        <label key={o.value} className="flex min-h-8 items-center gap-2 text-sm">
          <Checkbox
            checked={selected.has(o.value)}
            onCheckedChange={(c) => toggle(o.value, c === true)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}
