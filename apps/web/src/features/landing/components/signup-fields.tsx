import type { HTMLAttributes, ReactNode } from 'react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const INPUT_CLASS =
  'h-10 rounded-lg border-slate-300 bg-white text-slate-900 placeholder:text-slate-500 focus-visible:border-[#1e3a8a] focus-visible:ring-[#1e3a8a]/25';

export function SignupField({
  id,
  label,
  required,
  error,
  help,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  help?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-2 ${className ?? ''}`}>
      <Label htmlFor={id} className="text-slate-900">
        {label} {required && <span className="text-red-700">*</span>}
      </Label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="text-xs font-medium text-red-700">
          {error}
        </p>
      ) : help ? (
        <p id={`${id}-help`} className="text-xs text-slate-600">
          {help}
        </p>
      ) : null}
    </div>
  );
}

export function SignupTextInput({
  id,
  name,
  label,
  value,
  onChange,
  placeholder,
  required,
  error,
  help,
  type = 'text',
  maxLength = 150,
  inputMode,
  mono,
  className,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  required?: boolean;
  error?: string;
  help?: ReactNode;
  type?: 'text' | 'email' | 'tel';
  maxLength?: number;
  inputMode?: HTMLAttributes<HTMLInputElement>['inputMode'];
  mono?: boolean;
  className?: string;
}) {
  const describedBy = error ? `${id}-err` : help ? `${id}-help` : undefined;

  return (
    <SignupField
      id={id}
      label={label}
      required={required}
      error={error}
      help={help}
      className={className}
    >
      <Input
        id={id}
        name={name}
        type={type}
        required={required}
        maxLength={maxLength}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className={mono ? `${INPUT_CLASS} font-mono` : INPUT_CLASS}
      />
    </SignupField>
  );
}
