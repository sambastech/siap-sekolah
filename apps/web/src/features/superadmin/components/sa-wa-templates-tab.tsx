import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { cn } from 'cn';
import { Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { errorText } from '@/lib/error-text';

import { saApi } from '../sa-api';
import type { SaWaTemplate } from '../sa-types';
import { SaEmptyState, SaErrorAlert, SaStatusBadge, SaToggle } from './sa-ui';

const SAMPLE_VARS: Record<string, string> = {
  school_name: 'SMAN 1 Nusantara',
  pic_name: 'Budi Santoso',
  login_url: 'https://sman1.siapsekolah.sambastech.web.id/login',
  admin_email: 'admin@sman1.sch.id',
  temp_password: 'Siap#2026Abc',
  trial_ends_at: '2026-07-15',
  invoice_number: 'INV-202607-0001',
  total: 'Rp 550.000',
  due_date: '25 Juli 2026',
  bank_info: 'Bank BCA 1234567890 a.n. Sambastech Indonesia',
  reason: 'Langganan melewati masa tenggang',
  custom_domain: 'sman1nusantara.sch.id',
  expires_at: '10 Agustus 2026',
};

function renderPreview(body: string): string {
  return body.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (_m, k: string) => SAMPLE_VARS[k] ?? `[${k}]`,
  );
}

function WaTemplateEditor({ saPath, template }: { saPath: string; template: SaWaTemplate }) {
  const qc = useQueryClient();
  const [name, setName] = useState(template.name);
  const [bodyTemplate, setBodyTemplate] = useState(template.bodyTemplate);
  const [isActive, setIsActive] = useState(template.isActive);

  const saveMutation = useMutation({
    mutationFn: () =>
      saApi.put<SaWaTemplate>(saPath, `/whatsapp/templates/${template.key}`, {
        name: name.trim(),
        bodyTemplate,
        isActive,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'wa-templates'] });
      toast.success(`Template "${template.key}" disimpan`);
    },
    onError: (err) => toast.error(errorText(err, 'Gagal menyimpan template WhatsApp')),
  });

  return (
    <form
      onSubmit={(e: FormEvent) => {
        e.preventDefault();
        saveMutation.mutate();
      }}
      className="space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="outline" className="font-mono text-xs">
          {template.key}
        </Badge>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-600">Aktifkan Template</span>
          <SaToggle checked={isActive} onCheckedChange={setIsActive} />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="tpl-name">Nama Template</Label>
        <Input id="tpl-name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>

      <div className="space-y-1.5">
        <Label>Variabel Tersedia (Klik untuk Sisipkan)</Label>
        <div className="flex flex-wrap gap-1.5">
          {template.variables.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setBodyTemplate((prev) => `${prev}{{${v}}}`)}
              className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-xs text-indigo-700 hover:bg-indigo-100"
            >
              {`{{${v}}}`}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="tpl-body">Isi Pesan</Label>
        <Textarea
          id="tpl-body"
          rows={6}
          value={bodyTemplate}
          onChange={(e) => setBodyTemplate(e.target.value)}
          className="font-mono text-xs"
          required
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs text-slate-500">Pratinjau Pesan (Data Contoh)</Label>
        <div className="whitespace-pre-wrap rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs leading-relaxed text-slate-800">
          {renderPreview(bodyTemplate)}
        </div>
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          disabled={saveMutation.isPending}
          className="bg-indigo-600 text-white hover:bg-indigo-700"
        >
          <Save className="size-4" />
          {saveMutation.isPending ? 'Menyimpan...' : 'Simpan Template'}
        </Button>
      </div>
    </form>
  );
}

export function SaWaTemplatesTab({ saPath }: { saPath: string }) {
  const [selectedKey, setSelectedKey] = useState('');

  const templatesQuery = useQuery({
    queryKey: ['sa', saPath, 'wa-templates'],
    queryFn: ({ signal }) => saApi.get<SaWaTemplate[]>(saPath, '/whatsapp/templates', signal),
  });

  if (templatesQuery.isLoading) {
    return <Skeleton className="h-80 w-full rounded-xl" />;
  }
  if (templatesQuery.isError) {
    return (
      <SaErrorAlert
        message={errorText(templatesQuery.error, 'Gagal memuat template pesan')}
        onRetry={() => void templatesQuery.refetch()}
      />
    );
  }

  const templates = templatesQuery.data ?? [];
  if (templates.length === 0) {
    return <SaEmptyState title="Belum ada template WhatsApp" />;
  }

  const activeTemplate = templates.find((t) => t.key === selectedKey) ?? templates[0];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="border-slate-200 bg-white lg:col-span-4">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Daftar Template Global ({templates.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {templates.map((tpl) => {
            const selected = activeTemplate.key === tpl.key;
            return (
              <button
                key={tpl.key}
                type="button"
                onClick={() => setSelectedKey(tpl.key)}
                className={cn(
                  'w-full rounded-lg border px-3 py-2.5 text-left transition-colors',
                  selected
                    ? 'border-indigo-500 bg-indigo-50/80'
                    : 'border-slate-200 hover:bg-slate-50',
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-semibold text-slate-900">{tpl.name}</span>
                  <SaStatusBadge
                    status={tpl.isActive ? 'ACTIVE' : 'INACTIVE'}
                    label={tpl.isActive ? 'Aktif' : 'Off'}
                  />
                </div>
                <div className="mt-0.5 font-mono text-[11px] text-slate-500">{tpl.key}</div>
              </button>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white lg:col-span-8">
        <CardHeader>
          <CardTitle className="text-base">Editor Template & Pratinjau</CardTitle>
        </CardHeader>
        <CardContent>
          <WaTemplateEditor
            key={`${activeTemplate.key}-${activeTemplate.updatedAt}`}
            saPath={saPath}
            template={activeTemplate}
          />
        </CardContent>
      </Card>
    </div>
  );
}
