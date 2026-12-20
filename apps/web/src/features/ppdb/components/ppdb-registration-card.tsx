import { AlertCircle, Loader2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { ageOn } from '../types';
import { PpdbDocumentsField } from './ppdb-documents-field';
import { type PublicPpdbState } from './use-public-ppdb-state';

export function PpdbRegistrationCard({ ppdb }: { ppdb: PublicPpdbState }) {
  const {
    address,
    applyMut,
    birthDate,
    birthPlace,
    compressingDoc,
    data,
    fullName,
    gender,
    guardianName,
    guardianPhone,
    majorId,
    nisn,
    periodId,
    phone,
    previousSchool,
    setAddress,
    setBirthDate,
    setBirthPlace,
    setFullName,
    setGender,
    setGuardianName,
    setGuardianPhone,
    setMajorId,
    setNisn,
    setPeriodId,
    setPhone,
    setPreviousSchool,
    setTrackId,
    terms,
    trackId,
  } = ppdb;
  if (!data) return null;

  const effectivePeriodId = periodId || data.periods[0]?.id || '';

  const selectedPeriod = data.periods.find((p) => p.id === effectivePeriodId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Formulir Pendaftaran SPMB</CardTitle>
        <CardDescription>Lengkapi data calon peserta didik dengan benar.</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            applyMut.mutate({
              periodId: effectivePeriodId,
              trackId: trackId === 'NONE' ? undefined : trackId,
              majorId: majorId === 'NONE' ? undefined : majorId,
              fullName: fullName.trim(),
              nisn: nisn.trim() || undefined,
              gender,
              birthPlace: birthPlace.trim() || undefined,
              birthDate: birthDate || undefined,
              previousSchool: previousSchool.trim() || undefined,
              phone: phone.trim() || undefined,
              address: address.trim() || undefined,
              guardianName: guardianName.trim(),
              guardianPhone: guardianPhone.trim() || undefined,
            });
          }}
        >
          {applyMut.error && (
            <Alert variant="destructive">
              <AlertCircle className="size-4" />
              <AlertDescription>{applyMut.error.message}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label>Gelombang Pendaftaran</Label>
              <Select
                value={effectivePeriodId}
                onValueChange={(v) => {
                  setPeriodId(v);
                  setTrackId('NONE');
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {data.periods.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Jalur Pendaftaran</Label>
              <Select value={trackId} onValueChange={setTrackId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">Umum</SelectItem>
                  {selectedPeriod?.tracks.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                      {t.quota !== null
                        ? ` (Sisa ${Math.max(0, t.quota - t.registeredCount)})`
                        : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedPeriod && selectedPeriod.requirements.length > 0 && (
            <div className="rounded-md border bg-muted/40 p-3 text-xs text-muted-foreground">
              <strong className="text-foreground">Syarat Berkas:</strong>{' '}
              {selectedPeriod.requirements.join(', ')}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-name">Nama Lengkap Calon Siswa</Label>
              <Input
                id="pub-name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Jenis Kelamin</Label>
              <Select value={gender} onValueChange={(v) => setGender(v as 'MALE' | 'FEMALE')}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Laki-laki</SelectItem>
                  <SelectItem value="FEMALE">Perempuan</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-nisn">NISN (opsional)</Label>
              <Input id="pub-nisn" value={nisn} onChange={(e) => setNisn(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-bplace">Tempat Lahir</Label>
              <Input
                id="pub-bplace"
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-bdate">Tanggal Lahir</Label>
              <Input
                id="pub-bdate"
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
              {birthDate && ageOn(birthDate) && (
                <p className="text-xs text-muted-foreground">Usia saat ini: {ageOn(birthDate)}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-prev">Asal Sekolah</Label>
              <Input
                id="pub-prev"
                value={previousSchool}
                onChange={(e) => setPreviousSchool(e.target.value)}
                placeholder={terms.previousSchoolHint}
              />
            </div>
            {terms.usesMajors && data.majors.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <Label>Pilihan {terms.major}</Label>
                <Select value={majorId} onValueChange={setMajorId}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">Belum memilih</SelectItem>
                    {data.majors.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        {m.code} — {m.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-gname">Nama Orang Tua / Wali</Label>
              <Input
                id="pub-gname"
                required
                value={guardianName}
                onChange={(e) => setGuardianName(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-gphone">No. HP / WhatsApp Orang Tua</Label>
              <Input
                id="pub-gphone"
                value={guardianPhone}
                onChange={(e) => setGuardianPhone(e.target.value)}
                placeholder="08xxxxxxxxxx"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-phone">No. HP Siswa (opsional)</Label>
              <Input id="pub-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="pub-addr">Alamat Lengkap</Label>
              <Input id="pub-addr" value={address} onChange={(e) => setAddress(e.target.value)} />
            </div>
          </div>

          <PpdbDocumentsField ppdb={ppdb} selectedPeriod={selectedPeriod} />

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={applyMut.isPending || compressingDoc}>
              {applyMut.isPending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Kirim Pendaftaran
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
