import { ArrowRight, Check, Globe, Users } from 'lucide-react';

import { Skeleton } from '@/components/ui/skeleton';
import { formatRupiah } from '@/lib/format';
import { APP_DOMAIN, BRAND } from '@/lib/site-host';

import { MODULE_SHORT_LABELS, type BillingCycle, type PublicSaasPlan } from '../landing-content';

interface PricingSectionProps {
  plans: readonly PublicSaasPlan[];
  isLoading: boolean;
  isFallback: boolean;
  billingCycle: BillingCycle;
  onBillingCycleChange: (cycle: BillingCycle) => void;
  selectedPlanCode: string;
  onSelectPlan: (plan: PublicSaasPlan) => void;
  onRequestDomainHelp: () => void;
}

function summarizeModules(modules: readonly string[]): string {
  if (modules.length >= 18) {
    return `Seluruh ${modules.length} modul operasional aktif`;
  }
  const preview = modules
    .slice(0, 4)
    .map((key) => MODULE_SHORT_LABELS[key] ?? key)
    .join(', ');
  const remaining = modules.length - 4;
  return remaining > 0
    ? `${modules.length} modul (${preview}, +${remaining} lainnya)`
    : `${modules.length} modul (${preview})`;
}

export function PricingSection({
  plans,
  isLoading,
  isFallback,
  billingCycle,
  onBillingCycleChange,
  selectedPlanCode,
  onSelectPlan,
  onRequestDomainHelp,
}: PricingSectionProps) {
  const recommendedCode =
    plans.find((p) => p.code === 'pro')?.code ?? plans[Math.floor(plans.length / 2)]?.code ?? '';

  return (
    <section
      id="paket"
      className="scroll-mt-20 border-t border-slate-200 bg-[#f8fafc] py-16 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-4">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Paket Langganan Transparan untuk Setiap Sekolah
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600">
            Sesuaikan kapasitas siswa dan modul yang dipakai sekolah. Mulai dengan uji coba gratis
            tanpa biaya pemasangan awal.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Pilih siklus penagihan"
            className="inline-flex rounded-lg border border-slate-200 bg-white p-1 shadow-xs"
          >
            <button
              type="button"
              onClick={() => onBillingCycleChange('MONTHLY')}
              aria-pressed={billingCycle === 'MONTHLY'}
              className={`rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                billingCycle === 'MONTHLY'
                  ? 'bg-[#14377a] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Bulanan
            </button>
            <button
              type="button"
              onClick={() => onBillingCycleChange('YEARLY')}
              aria-pressed={billingCycle === 'YEARLY'}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                billingCycle === 'YEARLY'
                  ? 'bg-[#14377a] text-white'
                  : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span>Tahunan</span>
              <span
                className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                  billingCycle === 'YEARLY'
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-amber-100 text-amber-900'
                }`}
              >
                Hemat 2 Bulan
              </span>
            </button>
          </div>

          {isFallback && !isLoading && (
            <p className="text-xs text-slate-600">
              Menampilkan tarif standar. Ketersediaan paket dikonfirmasi saat aktivasi.
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="flex flex-col rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7"
              >
                <Skeleton className="h-6 w-32" />
                <Skeleton className="mt-3 h-4 w-full" />
                <Skeleton className="mt-1.5 h-4 w-4/5" />
                <Skeleton className="mt-6 h-10 w-44" />
                <div className="mt-6 space-y-3 border-t border-slate-100 pt-5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-11/12" />
                  <Skeleton className="h-4 w-10/12" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
                <Skeleton className="mt-8 h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {plans.map((plan) => {
              const isRecommended = plan.code === recommendedCode;
              const isSelected = plan.code === selectedPlanCode;
              const displayPrice = billingCycle === 'YEARLY' ? plan.yearlyPrice : plan.monthlyPrice;
              const periodLabel = billingCycle === 'YEARLY' ? '/ tahun' : '/ bulan';
              const monthlyEquivalent =
                billingCycle === 'YEARLY' ? Math.round(plan.yearlyPrice / 12) : null;

              return (
                <article
                  key={plan.code}
                  className={`flex flex-col rounded-2xl bg-white p-6 transition-shadow sm:p-7 ${
                    isRecommended
                      ? 'border-2 border-[#14377a] shadow-md'
                      : 'border border-slate-200 shadow-xs hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-xl font-bold tracking-tight text-slate-900">{plan.name}</h3>
                    {isRecommended && (
                      <span className="shrink-0 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-amber-900">
                        Paling Populer
                      </span>
                    )}
                  </div>

                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{plan.description}</p>

                  <div className="mt-6">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold tracking-tight tabular-nums text-slate-900">
                        {formatRupiah(displayPrice)}
                      </span>
                      <span className="text-sm font-medium text-slate-600">{periodLabel}</span>
                    </div>
                    <p className="mt-1 min-h-5 text-xs text-slate-600">
                      {monthlyEquivalent !== null
                        ? `Setara ${formatRupiah(monthlyEquivalent)} per bulan`
                        : `Atau ${formatRupiah(plan.yearlyPrice)} per tahun`}
                    </p>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5 text-sm text-slate-700">
                    <li className="flex items-start gap-2.5">
                      <Users
                        className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>
                        {plan.maxStudents !== null
                          ? `Kapasitas hingga ${plan.maxStudents.toLocaleString('id-ID')} peserta didik`
                          : 'Kapasitas peserta didik tanpa batas'}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>{summarizeModules(plan.includedModules)}</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>
                        {plan.allowCustomDomain
                          ? `Dukungan domain resmi .sch.id dan subdomain *.${APP_DOMAIN}`
                          : `Subdomain sekolah gratis *.${APP_DOMAIN}`}
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check
                        className="mt-0.5 size-4 shrink-0 text-[#14377a]"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span>
                        {plan.trialDays > 0
                          ? `Masa uji coba gratis ${plan.trialDays} hari`
                          : 'Aktivasi langsung dengan pendampingan setup'}
                      </span>
                    </li>
                  </ul>

                  <div className="mt-auto pt-7">
                    <button
                      type="button"
                      onClick={() => onSelectPlan(plan)}
                      className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold whitespace-nowrap transition-all active:translate-y-px ${
                        isRecommended
                          ? 'bg-[#14377a] text-white shadow-xs hover:bg-[#1d4ed8]'
                          : isSelected
                            ? 'border-2 border-[#14377a] bg-[#14377a]/5 text-[#14377a] hover:bg-[#14377a]/10'
                            : 'border border-slate-300 bg-white text-slate-900 hover:border-[#14377a] hover:text-[#14377a]'
                      }`}
                    >
                      <span>
                        {isSelected ? `Paket ${plan.name} Dipilih` : `Pilih ${plan.name}`}
                      </span>
                      <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <div className="mt-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[#14377a]/8 text-[#14377a]">
              <Globe className="size-5" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="max-w-2xl">
              <h3 className="text-base font-bold text-slate-900 sm:text-lg">
                Bantuan Pendaftaran Domain .sch.id &amp; Pilot Sekolah
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Belum memiliki domain resmi sekolah? Tim {BRAND.company} membantu pengurusan domain
                .sch.id di PANDI, pengaturan DNS dan SSL otomatis, serta pendampingan impor data
                Dapodik bagi sekolah pilot.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestDomainHelp}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold whitespace-nowrap text-slate-900 transition-all hover:border-[#14377a] hover:text-[#14377a] active:translate-y-px"
          >
            <span>Ajukan Bantuan Domain</span>
            <ArrowRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
