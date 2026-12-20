import { ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getEntityLabel } from '@/features/system/audit-labels';
import { ALL } from '@/lib/select-values';
import {
  ACTIVITY_FILTER_LABELS,
  ACTIVITY_MODULE_OPTIONS,
  ACTIVITY_SOURCE_OPTIONS,
  ADVANCED_FILTER_KEYS,
  activeFilterKeys,
  type ActivityFilterKey,
  type ActivityFilters,
} from '../activity-filters';
import type { PlatformActivityOptions } from '../types';

type Props = {
  filters: ActivityFilters;
  onChange: (patch: Partial<ActivityFilters>) => void;
  options?: PlatformActivityOptions;
  lockSchool?: boolean;
};

function OptionSelect({
  id,
  label,
  value,
  allLabel,
  items,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  allLabel: string;
  items: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value || ALL} onValueChange={(v) => onChange(v === ALL ? '' : v)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder={allLabel} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>{allLabel}</SelectItem>
          {items.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function TextFilter({
  id,
  label,
  placeholder,
  value,
  onChange,
  mono,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  mono?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        placeholder={placeholder}
        className={mono ? 'font-mono text-xs' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function PlatformActivityFilters({ filters, onChange, options, lockSchool }: Props) {
  const advancedCount = ADVANCED_FILTER_KEYS.filter((k) => filters[k]).length;
  const [showAdvanced, setShowAdvanced] = useState(advancedCount > 0);
  const schoolItems = (options?.schools ?? []).map((s) => ({ value: s.id, label: s.name }));
  const entityItems = (options?.entities ?? []).map((e) => ({
    value: e,
    label: getEntityLabel(e),
  }));
  const chips = activeFilterKeys(filters, lockSchool ? ['schoolId', 'search'] : ['search']);

  const chipValue = (key: ActivityFilterKey): string => {
    const value = filters[key];
    if (key === 'schoolId') return schoolItems.find((s) => s.value === value)?.label ?? value;
    if (key === 'source')
      return ACTIVITY_SOURCE_OPTIONS.find((o) => o.value === value)?.label ?? value;
    if (key === 'module')
      return ACTIVITY_MODULE_OPTIONS.find((o) => o.value === value)?.label ?? value;
    if (key === 'entity') return getEntityLabel(value);
    return value;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
          <Label htmlFor="activity-search">Cari</Label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="activity-search"
              className="pl-9"
              placeholder="Aksi, pelaku, sekolah, ID data, IP, lokasi..."
              value={filters.search}
              onChange={(e) => onChange({ search: e.target.value })}
            />
          </div>
        </div>
        {!lockSchool && (
          <OptionSelect
            id="activity-school"
            label="Sekolah"
            value={filters.schoolId}
            allLabel="Semua sekolah"
            items={schoolItems}
            onChange={(schoolId) => onChange({ schoolId })}
          />
        )}
        <OptionSelect
          id="activity-source"
          label="Sumber"
          value={filters.source}
          allLabel="Semua sumber"
          items={ACTIVITY_SOURCE_OPTIONS}
          onChange={(source) => onChange({ source })}
        />
        <OptionSelect
          id="activity-module"
          label="Modul"
          value={filters.module}
          allLabel="Semua modul"
          items={ACTIVITY_MODULE_OPTIONS}
          onChange={(module) => onChange({ module })}
        />
        <div className="grid min-w-0 grid-cols-2 gap-3 md:col-span-2 xl:col-span-2">
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="activity-from">Dari</Label>
            <Input
              id="activity-from"
              type="date"
              value={filters.from}
              onChange={(e) => onChange({ from: e.target.value })}
            />
          </div>
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor="activity-to">Sampai</Label>
            <Input
              id="activity-to"
              type="date"
              value={filters.to}
              onChange={(e) => onChange({ to: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={showAdvanced}
          onClick={() => setShowAdvanced((v) => !v)}
        >
          <SlidersHorizontal className="size-4" aria-hidden="true" />
          Filter lanjutan
          {advancedCount > 0 && <Badge variant="secondary">{advancedCount}</Badge>}
          <ChevronDown
            className={`size-4 transition-transform ${showAdvanced ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </Button>
      </div>

      {showAdvanced && (
        <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-3 md:grid-cols-3">
          <TextFilter
            id="activity-actor"
            label="Pelaku (nama/email)"
            placeholder="mis. admin@sekolah.sch.id"
            value={filters.actor}
            onChange={(actor) => onChange({ actor })}
          />
          <TextFilter
            id="activity-action"
            label="Kode aksi"
            placeholder="mis. payment.void"
            value={filters.action}
            onChange={(action) => onChange({ action })}
            mono
          />
          <OptionSelect
            id="activity-entity"
            label="Data terkait"
            value={filters.entity}
            allLabel="Semua data"
            items={entityItems}
            onChange={(entity) => onChange({ entity })}
          />
          <TextFilter
            id="activity-entity-id"
            label="ID data (persis)"
            placeholder="ID tagihan, siswa, pembayaran..."
            value={filters.entityId}
            onChange={(entityId) => onChange({ entityId })}
            mono
          />
          <TextFilter
            id="activity-ip"
            label="Alamat IP (awalan)"
            placeholder="mis. 36.86."
            value={filters.ip}
            onChange={(ip) => onChange({ ip })}
            mono
          />
          <TextFilter
            id="activity-location"
            label="Lokasi"
            placeholder="mis. Surabaya"
            value={filters.location}
            onChange={(location) => onChange({ location })}
          />
        </div>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {chips.map((key) => (
            <Badge key={key} variant="outline" className="gap-1 py-1 pr-1 font-normal">
              <span className="text-muted-foreground">{ACTIVITY_FILTER_LABELS[key]}:</span>
              <span className="max-w-48 truncate">{chipValue(key)}</span>
              <button
                type="button"
                className="rounded-sm p-0.5 hover:bg-muted"
                aria-label={`Hapus filter ${ACTIVITY_FILTER_LABELS[key]}`}
                onClick={() => onChange({ [key]: '' })}
              >
                <X className="size-3" aria-hidden="true" />
              </button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
