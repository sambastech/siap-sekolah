import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MessageCircle, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { errorText } from '@/lib/error-text';
import { INSTITUTION_TYPE_OPTIONS } from '@/lib/institution';
import { schoolSubdomainUrl } from '@/lib/site-host';

import { saApi } from '../sa-api';
import {
  formatSaDateTime,
  normalizeWaMePhone,
  SA_TIMEZONES,
  type SaSchoolDetail,
} from '../sa-types';
import { SaToggle } from './sa-ui';

export function SaSchoolOverviewTab({
  saPath,
  school,
}: {
  saPath: string;
  school: SaSchoolDetail;
}) {
  const qc = useQueryClient();
  const [name, setName] = useState(school.name);
  const [slug, setSlug] = useState(school.slug ?? '');
  const [npsn, setNpsn] = useState(school.npsn ?? '');
  const [institutionType, setInstitutionType] = useState(school.institutionType);
  const [timezone, setTimezone] = useState(school.timezone);
  const [picName, setPicName] = useState(school.picName ?? '');
  const [picEmail, setPicEmail] = useState(school.picEmail ?? '');
  const [picPhone, setPicPhone] = useState(school.picPhone ?? '');
  const [isDemo, setIsDemo] = useState(school.isDemo);

  const updateMutation = useMutation({
    mutationFn: () =>
      saApi.patch(saPath, `/schools/${school.id}`, {
        name: name.trim(),
        ...(slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
        npsn: npsn.trim() || null,
        institutionType,
        timezone,
        picName: picName.trim() || null,
        picEmail: picEmail.trim().toLowerCase() || null,
        picPhone: picPhone.trim() || null,
        isDemo,
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'school', school.id] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'schools'] });
      void qc.invalidateQueries({ queryKey: ['sa', saPath, 'overview'] });
      toast.success('Identitas sekolah dan data PIC berhasil disimpan');
    },
    onError: (err) => toast.error(errorText(err, 'Gagal memperbarui data sekolah')),
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateMutation.mutate();
  };

  const waPhone = normalizeWaMePhone(picPhone);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="border-slate-200 bg-white lg:col-span-8">
        <CardHeader>
          <CardTitle className="text-base">Identitas Sekolah & Kontak PIC</CardTitle>
          <CardDescription>
            Perbarui profil dasar sekolah, subdomain, NPSN, serta kontak penanggung jawab.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="so-name">Nama Sekolah</Label>
                <Input
                  id="so-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="so-slug">Subdomain (Slug)</Label>
                <Input
                  id="so-slug"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="so-npsn">NPSN (8 Digit)</Label>
                <Input
                  id="so-npsn"
                  maxLength={8}
                  value={npsn}
                  onChange={(e) => setNpsn(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="30100123"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Jenjang</Label>
                <Select value={institutionType} onValueChange={setInstitutionType}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {INSTITUTION_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label} ({opt.description})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Zona Waktu</Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SA_TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="so-pic-name">Nama PIC</Label>
                <Input
                  id="so-pic-name"
                  value={picName}
                  onChange={(e) => setPicName(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="so-pic-email">Email PIC</Label>
                <Input
                  id="so-pic-email"
                  type="email"
                  value={picEmail}
                  onChange={(e) => setPicEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="so-pic-phone">Nomor WhatsApp PIC</Label>
                <Input
                  id="so-pic-phone"
                  value={picPhone}
                  onChange={(e) => setPicPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                />
              </div>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Tandai sebagai Tenant Demo
                </div>
                <div className="text-[11px] text-slate-500">
                  Tenant demo dikecualikan dari MRR, billing otomatis, dan penangguhan otomatis.
                </div>
              </div>
              <SaToggle checked={isDemo} onCheckedChange={setIsDemo} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              {waPhone ? (
                <Button type="button" variant="outline" asChild>
                  <a href={`https://wa.me/${waPhone}`} target="_blank" rel="noreferrer">
                    <MessageCircle className="size-4 text-emerald-600" />
                    Hubungi PIC via WhatsApp
                  </a>
                </Button>
              ) : (
                <span />
              )}
              <Button
                type="submit"
                disabled={updateMutation.isPending}
                className="bg-indigo-600 text-white hover:bg-indigo-700"
              >
                <Save className="size-4" />
                {updateMutation.isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-slate-200 bg-white lg:col-span-4">
        <CardHeader>
          <CardTitle className="text-base">Ringkasan Tenant</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-xs">
          <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-slate-500">ID Tenant</span>
            <span className="font-mono text-slate-800">{school.id.slice(0, 8)}...</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-slate-500">Portal Subdomain</span>
            {school.slug ? (
              <a
                href={schoolSubdomainUrl(school.slug, '/login')}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-indigo-600 hover:underline"
              >
                {school.slug}.{school.appDomain}
              </a>
            ) : (
              <span>-</span>
            )}
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-slate-500">Siswa Aktif</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {school.activeStudentsCount.toLocaleString('id-ID')}
              {school.maxStudents
                ? ` / ${school.maxStudents.toLocaleString('id-ID')}`
                : ' (Tak Terbatas)'}
            </span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-slate-500">Akun Staf Aktif</span>
            <span className="font-semibold text-slate-900 tabular-nums">
              {school.activeUsersCount.toLocaleString('id-ID')}
            </span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-100 pb-2">
            <span className="text-slate-500">Terdaftar</span>
            <span className="text-slate-700">{formatSaDateTime(school.createdAt)}</span>
          </div>
          {school.suspendedReason && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-rose-800">
              <div className="font-semibold">Alasan Penangguhan</div>
              <div className="mt-0.5">{school.suspendedReason}</div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
