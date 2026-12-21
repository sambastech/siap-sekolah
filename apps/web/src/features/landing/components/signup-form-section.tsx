import { useMutation } from '@tanstack/react-query';
import { AlertCircle, Loader2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { api } from '@/lib/api';
import { formatRupiah } from '@/lib/format';
import { INSTITUTION_TYPE_OPTIONS, type InstitutionType } from '@/lib/institution';
import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { slugifySchoolName, type BillingCycle, type PublicSaasPlan } from '../landing-content';
import {
  buildSignupPayload,
  INITIAL_SIGNUP_FORM,
  mapSignupApiError,
  validateSignupForm,
  type FieldErrors,
  type SignupFormState,
  type SignupPayload,
  type SignupResponse,
} from '../signup-validation';
import { SignupConfirmation } from './signup-confirmation';
import { SignupField, SignupTextInput } from './signup-fields';

interface SignupFormSectionProps {
  plans: readonly PublicSaasPlan[];
  selectedPlanCode: string;
  onPlanCodeChange: (code: string) => void;
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  needDomainAssistance: boolean;
  onNeedDomainAssistanceChange: (checked: boolean) => void;
}

const SELECT_TRIGGER_CLASS = 'h-10 w-full rounded-lg border-slate-300 bg-white text-slate-900';

export function SignupFormSection({
  plans,
  selectedPlanCode,
  onPlanCodeChange,
  billingCycle,
  onBillingCycleChange,
  needDomainAssistance,
  onNeedDomainAssistanceChange,
}: SignupFormSectionProps) {
  const [form, setForm] = useState<SignupFormState>(INITIAL_SIGNUP_FORM);
  const [slugEditedManually, setSlugEditedManually] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SignupResponse | null>(null);

  const selectedPlan = plans.find((p) => p.code === selectedPlanCode) ?? plans[0] ?? null;

  const mutation = useMutation({
    mutationFn: (payload: SignupPayload) =>
      api.post<SignupResponse>('/public/saas/signups', payload),
    onSuccess: (data) => {
      setSubmitted(data);
      setFieldErrors({});
      setFormError(null);
    },
    onError: (err) => {
      const mapped = mapSignupApiError(err);
      setFieldErrors(mapped.fieldErrors);
      setFormError(mapped.formError);
    },
  });

  const handleSchoolNameChange = (value: string) => {
    setForm((prev) => ({
      ...prev,
      schoolName: value,
      desiredSlug: slugEditedManually ? prev.desiredSlug : slugifySchoolName(value),
    }));
    setFieldErrors((prev) => ({ ...prev, schoolName: undefined, desiredSlug: undefined }));
  };

  const handleSlugChange = (value: string) => {
    const cleaned = value.toLowerCase().replace(/[^a-z0-9-]/g, '');
    setSlugEditedManually(cleaned.length > 0);
    setForm((prev) => ({ ...prev, desiredSlug: cleaned }));
    setFieldErrors((prev) => ({ ...prev, desiredSlug: undefined }));
  };

  const handleFieldChange = <K extends keyof SignupFormState>(
    key: K,
    value: SignupFormState[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const errors = validateSignupForm(form);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setFormError('Lengkapi kolom wajib terlebih dahulu sebelum mengirim pendaftaran.');
      return;
    }

    mutation.mutate(buildSignupPayload(form, selectedPlan, billingCycle, needDomainAssistance));
  };

  const handleReset = () => {
    setSubmitted(null);
    setForm(INITIAL_SIGNUP_FORM);
    setSlugEditedManually(false);
    setFieldErrors({});
    setFormError(null);
  };

  const previewSlug = form.desiredSlug || 'nama-sekolah';

  return (
    <section id="daftar" className="scroll-mt-20 border-t border-slate-200 bg-white py-16 lg:py-24">
      <div className="mx-auto max-w-4xl px-4">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#14377a]">
            Pendaftaran Sekolah
          </p>
          <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Daftarkan Sekolah Anda untuk Trial Gratis
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Lengkapi profil singkat sekolah dan kontak penanggung jawab. Tim {BRAND.company} akan
            menyiapkan ruang portal terisolasi beserta akun admin sekolah Anda.
          </p>
        </div>

        {submitted ? (
          <SignupConfirmation submitted={submitted} onReset={handleReset} />
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="mt-8 rounded-2xl border border-slate-200 bg-[#f8fafc] p-6 shadow-xs sm:p-8"
          >
            <input
              type="text"
              name="website"
              value={form.website}
              onChange={(e) => handleFieldChange('website', e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              className="hidden"
            />

            {formError && (
              <Alert variant="destructive" className="mb-6 rounded-lg border-red-200 bg-red-50">
                <AlertCircle className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <AlertTitle>Pendaftaran belum dapat dikirim</AlertTitle>
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <SignupTextInput
                id="signup-school-name"
                name="schoolName"
                label="Nama Sekolah"
                required
                value={form.schoolName}
                onChange={handleSchoolNameChange}
                placeholder="Contoh: SMAN 1 Sambas"
                error={fieldErrors.schoolName}
              />

              <SignupField id="signup-institution-type" label="Jenjang Pendidikan" required>
                <Select
                  value={form.institutionType}
                  onValueChange={(val) =>
                    handleFieldChange('institutionType', val as InstitutionType)
                  }
                >
                  <SelectTrigger id="signup-institution-type" className={SELECT_TRIGGER_CLASS}>
                    <SelectValue placeholder="Pilih jenjang" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {INSTITUTION_TYPE_OPTIONS.map((opt) => (
                      <SelectItem key={opt.id} value={opt.id}>
                        {opt.label} ({opt.description})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </SignupField>

              <SignupTextInput
                id="signup-npsn"
                name="npsn"
                label="NPSN (Opsional)"
                inputMode="numeric"
                maxLength={8}
                value={form.npsn}
                onChange={(val) => handleFieldChange('npsn', val.replace(/\D/g, '').slice(0, 8))}
                placeholder="Contoh: 30100356"
                error={fieldErrors.npsn}
                help="Isi 8 digit angka NPSN sekolah jika tersedia."
              />

              <SignupTextInput
                id="signup-city"
                name="city"
                label="Kota / Kabupaten"
                maxLength={120}
                value={form.city}
                onChange={(val) => handleFieldChange('city', val)}
                placeholder="Contoh: Kabupaten Sambas"
              />

              <SignupTextInput
                id="signup-slug"
                name="desiredSlug"
                label="Subdomain Diinginkan"
                required
                mono
                maxLength={60}
                value={form.desiredSlug}
                onChange={handleSlugChange}
                placeholder="sman1-sambas"
                error={fieldErrors.desiredSlug}
                help={
                  <>
                    Pratinjau portal:{' '}
                    <span className="font-mono font-semibold text-[#14377a]">
                      {previewSlug}.{APP_DOMAIN}
                    </span>
                  </>
                }
              />

              <SignupTextInput
                id="signup-custom-domain"
                name="desiredCustomDomain"
                label="Domain .sch.id Saat Ini (Opsional)"
                value={form.desiredCustomDomain}
                onChange={(val) => handleFieldChange('desiredCustomDomain', val)}
                placeholder="Contoh: sman1sambas.sch.id"
                error={fieldErrors.desiredCustomDomain}
                help="Kosongkan jika sekolah belum memiliki domain resmi."
              />

              <div className="md:col-span-2">
                <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                  <Checkbox
                    id="signup-domain-assist"
                    checked={needDomainAssistance}
                    onCheckedChange={(checked) => onNeedDomainAssistanceChange(checked === true)}
                    className="mt-0.5"
                  />
                  <Label
                    htmlFor="signup-domain-assist"
                    className="cursor-pointer text-sm leading-relaxed font-medium text-slate-800"
                  >
                    Sekolah belum memiliki domain .sch.id dan ingin dibantu pendaftaran oleh tim{' '}
                    {BRAND.company}
                  </Label>
                </div>
              </div>

              <SignupField id="signup-plan" label="Pilihan Paket">
                <Select value={selectedPlanCode} onValueChange={onPlanCodeChange}>
                  <SelectTrigger id="signup-plan" className={SELECT_TRIGGER_CLASS}>
                    <SelectValue placeholder="Pilih paket layanan" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    {plans.map((plan) => {
                      const price =
                        billingCycle === 'YEARLY' ? plan.yearlyPrice : plan.monthlyPrice;
                      const unit = billingCycle === 'YEARLY' ? 'thn' : 'bln';
                      return (
                        <SelectItem key={plan.code} value={plan.code}>
                          {plan.name} ({formatRupiah(price)}/{unit})
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </SignupField>

              <SignupField id="signup-billing-cycle" label="Siklus Penagihan">
                <Select
                  value={billingCycle}
                  onValueChange={(val) => onBillingCycleChange(val as BillingCycle)}
                >
                  <SelectTrigger id="signup-billing-cycle" className={SELECT_TRIGGER_CLASS}>
                    <SelectValue placeholder="Pilih siklus" />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="MONTHLY">Bulanan</SelectItem>
                    <SelectItem value="YEARLY">Tahunan (Hemat 2 Bulan)</SelectItem>
                  </SelectContent>
                </Select>
              </SignupField>

              <div className="border-t border-slate-200 pt-5 md:col-span-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Kontak Penanggung Jawab (PIC) Sekolah
                </h3>
              </div>

              <SignupTextInput
                id="signup-pic-name"
                name="picName"
                label="Nama Lengkap PIC"
                required
                value={form.picName}
                onChange={(val) => handleFieldChange('picName', val)}
                placeholder="Contoh: Ahmad Kurniawan, S.Pd."
                error={fieldErrors.picName}
              />

              <SignupTextInput
                id="signup-pic-email"
                name="picEmail"
                label="Email PIC"
                type="email"
                required
                value={form.picEmail}
                onChange={(val) => handleFieldChange('picEmail', val)}
                placeholder="Contoh: operator@sman1sambas.sch.id"
                error={fieldErrors.picEmail}
              />

              <SignupTextInput
                id="signup-pic-phone"
                name="picPhone"
                label="Nomor WhatsApp PIC"
                type="tel"
                required
                maxLength={25}
                value={form.picPhone}
                onChange={(val) => handleFieldChange('picPhone', val)}
                placeholder="Contoh: 081234567890"
                error={fieldErrors.picPhone}
                help="Tautan portal dan akun admin awal dikirim ke nomor WhatsApp ini."
                className="md:col-span-2"
              />
            </div>

            <div className="mt-7 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-slate-600">
                Dengan mendaftar, sekolah menyetujui{' '}
                <Link
                  to="/kebijakan-privasi"
                  className="font-medium text-[#14377a] hover:underline"
                >
                  Kebijakan Privasi
                </Link>{' '}
                dan{' '}
                <Link to="/syarat-ketentuan" className="font-medium text-[#14377a] hover:underline">
                  Syarat &amp; Ketentuan
                </Link>{' '}
                {BRAND.name}.
              </p>
              <button
                type="submit"
                disabled={mutation.isPending}
                className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#14377a] px-6 text-sm font-semibold whitespace-nowrap text-white shadow-xs transition-all hover:bg-[#1d4ed8] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60"
              >
                {mutation.isPending ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    <span>Mengirim Pendaftaran...</span>
                  </>
                ) : (
                  <span>Kirim Pendaftaran Sekolah</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
