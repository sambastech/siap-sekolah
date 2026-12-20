import { Input } from '@/components/ui/input';

import { Label } from '@/components/ui/label';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { currentYm } from '../invoice-period';

export function InvoicePeriodField({
  id,
  recurrence,
  value,
  onChange,
}: {
  id: string;
  recurrence?: 'MONTHLY' | 'SEMESTER' | 'ONCE';
  value: string;
  onChange: (next: string) => void;
}) {
  if (recurrence === 'ONCE') {
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Periode tagihan</Label>
        <Input
          id={id}
          value="Sekali bayar (ONCE)"
          disabled
          className="bg-muted text-muted-foreground"
        />
      </div>
    );
  }

  if (recurrence === 'SEMESTER') {
    const y = new Date().getFullYear();
    const options = [`${y}-Ganjil`, `${y}-Genap`, `${y + 1}-Ganjil`, `${y + 1}-Genap`];
    const selected = options.includes(value) ? value : options[0];
    return (
      <div className="flex flex-col gap-2">
        <Label htmlFor={id}>Periode semester</Label>
        <Select value={selected} onValueChange={onChange}>
          <SelectTrigger id={id}>
            <SelectValue placeholder="Pilih semester" />
          </SelectTrigger>
          <SelectContent>
            {options.map((opt) => (
              <SelectItem key={opt} value={opt}>
                {opt}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Bulan / Periode tagihan</Label>
      <Input
        id={id}
        type="month"
        value={/^\d{4}-\d{2}$/.test(value) ? value : currentYm()}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
