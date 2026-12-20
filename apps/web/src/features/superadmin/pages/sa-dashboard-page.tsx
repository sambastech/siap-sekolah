import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Building2,
  ClipboardList,
  MapPin,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { errorText } from '@/lib/error-text';
import { formatRupiah } from '@/lib/format';

import { SaDashboardAttentionCard } from '../components/sa-dashboard-attention';
import { SaDashboardMap } from '../components/sa-dashboard-map';
import { SaErrorAlert, SaPageHeader } from '../components/sa-ui';
import { saApi } from '../sa-api';
import { formatMonthLabel, type SaMapResponse, type SaOverview } from '../sa-types';

export function SaDashboardPage({ saPath }: { saPath: string }) {
  const overviewQuery = useQuery({
    queryKey: ['sa', saPath, 'overview'],
    queryFn: ({ signal }) => saApi.get<SaOverview>(saPath, '/analytics/overview', signal),
  });

  const mapQuery = useQuery({
    queryKey: ['sa', saPath, 'map'],
    queryFn: ({ signal }) => saApi.get<SaMapResponse>(saPath, '/analytics/map', signal),
    staleTime: 120_000,
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="space-y-6">
        <SaPageHeader
          title="Dashboard Operasional"
          description="Ringkasan pendapatan berulang, pertumbuhan sekolah, dan prioritas tindak lanjut."
        />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-72 rounded-xl" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <div className="space-y-4">
        <SaPageHeader title="Dashboard Operasional" />
        <SaErrorAlert
          message={errorText(overviewQuery.error, 'Gagal memuat ringkasan analitik')}
          onRetry={() => void overviewQuery.refetch()}
        />
      </div>
    );
  }

  const data = overviewQuery.data;
  const chartData = data.growthByMonth.map((item) => ({
    ...item,
    label: formatMonthLabel(item.month),
  }));
  const maxFunnel = Math.max(1, data.funnel.signups, data.funnel.trials, data.funnel.activePaid);
  const totalPlanSchools = Math.max(
    1,
    data.planComposition.reduce((sum, p) => sum + p.count, 0),
  );

  return (
    <div className="space-y-6">
      <SaPageHeader
        title="Dashboard Operasional"
        description={`Total ${data.totalActiveStudents.toLocaleString('id-ID')} siswa aktif di seluruh sekolah terkelola.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Pendapatan Bulanan (MRR)</span>
              <Wallet className="size-4 text-indigo-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 tabular-nums">
              {formatRupiah(data.mrr)}
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-slate-500 tabular-nums">
            Proyeksi ARR: <strong className="text-slate-700">{formatRupiah(data.arr)}</strong>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Total Sekolah</span>
              <Building2 className="size-4 text-indigo-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 tabular-nums">
              {data.schools.total.toLocaleString('id-ID')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5 pt-0 text-[11px] tabular-nums">
            <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
              Trial {data.schools.trial}
            </Badge>
            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
              Aktif {data.schools.active}
            </Badge>
            <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-800">
              Past Due {data.schools.pastDue}
            </Badge>
            <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
              Suspend {data.schools.suspended}
            </Badge>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Konversi Trial & Churn</span>
              <TrendingUp className="size-4 text-emerald-600" />
            </CardDescription>
            <CardTitle className="flex items-baseline gap-2 text-2xl font-bold text-slate-900 tabular-nums">
              <span>{data.trialConversionRate}%</span>
              <span className="text-sm font-medium text-rose-600">Churn {data.churnRate}%</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 text-xs text-slate-500 tabular-nums">
            ARPA aktif: <strong className="text-slate-700">{formatRupiah(data.arpa)}</strong>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white">
          <CardHeader className="pb-1">
            <CardDescription className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Antrean Tindak Lanjut</span>
              <ClipboardList className="size-4 text-amber-600" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold text-slate-900 tabular-nums">
              {data.pendingSignupsCount} Pendaftar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-1 pt-0 text-xs">
            <Link
              to={`/${saPath}/signups`}
              className="flex items-center justify-between font-medium text-indigo-600 hover:underline"
            >
              <span>Tinjau pendaftaran menunggu</span>
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to={`/${saPath}/invoices`}
              className="flex items-center justify-between text-slate-600 hover:text-indigo-600 hover:underline tabular-nums"
            >
              <span>
                {data.unpaidInvoicesCount} tagihan belum lunas (
                {formatRupiah(data.unpaidInvoicesTotal)})
              </span>
              <ArrowRight className="size-3.5" />
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="border-slate-200 bg-white lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Funnel Akuisisi & Komposisi Paket</CardTitle>
            <CardDescription>Alur pendaftar menuju pelanggan aktif berbayar.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-2.5">
              {[
                { label: 'Total Pendaftar', count: data.funnel.signups, color: 'bg-slate-600' },
                { label: 'Sedang Trial', count: data.funnel.trials, color: 'bg-indigo-500' },
                { label: 'Aktif Berbayar', count: data.funnel.activePaid, color: 'bg-emerald-600' },
              ].map((step) => (
                <div key={step.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-700">{step.label}</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {step.count.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${step.color}`}
                      style={{
                        width: `${Math.max(4, Math.round((step.count / maxFunnel) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="mb-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                Komposisi Paket
              </div>
              <div className="space-y-2.5">
                {data.planComposition.map((plan) => (
                  <div
                    key={plan.planId}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-semibold text-slate-800">{plan.name}</div>
                      <div className="text-slate-500 tabular-nums">
                        {plan.count} sekolah ({Math.round((plan.count / totalPlanSchools) * 100)}%)
                        · {plan.activeCount} aktif
                      </div>
                    </div>
                    <div className="text-right font-semibold text-slate-900 tabular-nums">
                      {formatRupiah(plan.mrr)}
                      <div className="text-[10px] font-normal text-slate-500">/bulan</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-white lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base">Pertumbuhan 6 Bulan Terakhir</CardTitle>
            <CardDescription>Penambahan sekolah baru dan estimasi MRR kumulatif.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#64748b' }} />
                  <YAxis
                    yAxisId="left"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    width={36}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickFormatter={(v: number) => `${Math.round(v / 1_000_000)}jt`}
                    width={46}
                  />
                  <Tooltip
                    formatter={(value, name) => {
                      const num = Number(value ?? 0);
                      if (name === 'estimatedMrr') return [formatRupiah(num), 'Estimasi MRR'];
                      return [`${num} sekolah`, 'Sekolah Baru'];
                    }}
                    contentStyle={{
                      borderRadius: '0.75rem',
                      borderColor: '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="newSchools"
                    name="newSchools"
                    fill="#4f46e5"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                  <Bar
                    yAxisId="right"
                    dataKey="estimatedMrr"
                    name="estimatedMrr"
                    fill="#10b981"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={36}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <SaDashboardAttentionCard saPath={saPath} attention={data.attention} />

      <Card className="border-slate-200 bg-white">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <MapPin className="size-4 text-indigo-600" />
            Peta Sebaran Sekolah
          </CardTitle>
          <CardDescription>
            {mapQuery.data
              ? `${mapQuery.data.points.length} sekolah terpetakan (${mapQuery.data.withoutLocation} sekolah belum mengisi koordinat lokasi).`
              : 'Memuat titik koordinat sekolah...'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {mapQuery.isLoading ? (
            <Skeleton className="h-96 w-full rounded-lg" />
          ) : mapQuery.isError ? (
            <SaErrorAlert
              message={errorText(mapQuery.error, 'Gagal memuat peta sebaran sekolah')}
              onRetry={() => void mapQuery.refetch()}
            />
          ) : (
            <div className="space-y-2">
              <SaDashboardMap saPath={saPath} points={mapQuery.data?.points ?? []} />
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#4f46e5]" /> Aktif
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#0284c7]" /> Trial
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#d97706]" /> Past Due
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-[#dc2626]" /> Ditangguhkan
                </span>
                <span className="ml-auto inline-flex items-center gap-1 text-slate-600">
                  <Users className="size-3.5" />
                  {data.totalActiveStudents.toLocaleString('id-ID')} siswa aktif
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
