import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export type Period = { from?: string; to?: string };

export function PeriodFields({
  idPrefix,
  value,
  onChange,
}: {
  idPrefix: string;
  value: Period;
  onChange: (next: Period) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:max-w-md">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-from`}>Dari tanggal</Label>
        <Input
          id={`${idPrefix}-from`}
          type="date"
          value={value.from ?? ''}
          onChange={(e) => onChange({ ...value, from: e.target.value || undefined })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${idPrefix}-to`}>Sampai tanggal</Label>
        <Input
          id={`${idPrefix}-to`}
          type="date"
          value={value.to ?? ''}
          onChange={(e) => onChange({ ...value, to: e.target.value || undefined })}
        />
      </div>
    </div>
  );
}
