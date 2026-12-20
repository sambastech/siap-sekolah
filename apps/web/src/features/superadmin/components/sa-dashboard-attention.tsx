import { AlertTriangle, ArrowRight, Globe } from 'lucide-react';
import { Link } from 'react-router';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import { formatSaDate, type SaOverview } from '../sa-types';
import { SaStatusBadge } from './sa-ui';

export function SaDashboardAttentionCard({
  saPath,
  attention,
}: {
  saPath: string;
  attention: SaOverview['attention'];
}) {
  return (
    <Card className="border-slate-200 bg-white">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="size-4 text-amber-600" />
          Perlu Perhatian Operasional
        </CardTitle>
        <CardDescription>
          Daftar sekolah yang membutuhkan tindak lanjut penagihan, perpanjangan domain, atau
          pendampingan.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="dueSoon">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="dueSoon">
              Langganan Jatuh Tempo &lt;= 7 Hari ({attention.dueSoon.length})
            </TabsTrigger>
            <TabsTrigger value="domainExpiring">
              Domain .sch.id &lt;= 30 Hari ({attention.domainExpiring.length})
            </TabsTrigger>
            <TabsTrigger value="inactive">
              Kurang Aktif &gt;= 14 Hari ({attention.inactiveSchools.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dueSoon" className="pt-3">
            {attention.dueSoon.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Tidak ada langganan yang jatuh tempo dalam 7 hari ke depan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {attention.dueSoon.map((item) => (
                  <div
                    key={item.schoolId}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <Link
                        to={`/${saPath}/schools/${item.schoolId}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {item.schoolName}
                      </Link>
                      <div className="text-xs text-slate-500">
                        Paket {item.planName} · Berakhir {formatSaDate(item.currentPeriodEnd)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <SaStatusBadge status={item.status} />
                      <Badge
                        variant="outline"
                        className={
                          item.daysLeft <= 0
                            ? 'border-rose-200 bg-rose-50 text-rose-700 tabular-nums'
                            : 'border-amber-200 bg-amber-50 text-amber-800 tabular-nums'
                        }
                      >
                        {item.daysLeft <= 0
                          ? `Lewat ${Math.abs(item.daysLeft)} hari`
                          : `H-${item.daysLeft}`}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="domainExpiring" className="pt-3">
            {attention.domainExpiring.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Tidak ada domain .sch.id yang akan berakhir dalam 30 hari ke depan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {attention.domainExpiring.map((item) => (
                  <div
                    key={item.schoolId}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <Link
                        to={`/${saPath}/schools/${item.schoolId}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {item.schoolName}
                      </Link>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Globe className="size-3.5" />
                        <span>{item.customDomain}</span>
                        <span>· Kadaluarsa {formatSaDate(item.customDomainExpiresAt)}</span>
                      </div>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        item.daysLeft <= 7
                          ? 'border-rose-200 bg-rose-50 text-rose-700 tabular-nums'
                          : 'border-amber-200 bg-amber-50 text-amber-800 tabular-nums'
                      }
                    >
                      {item.daysLeft <= 0 ? 'Kadaluarsa' : `${item.daysLeft} hari lagi`}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="inactive" className="pt-3">
            {attention.inactiveSchools.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Semua sekolah aktif mencatat aktivitas operasional dalam 14 hari terakhir.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {attention.inactiveSchools.map((item) => (
                  <div
                    key={item.schoolId}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <div>
                      <Link
                        to={`/${saPath}/schools/${item.schoolId}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600"
                      >
                        {item.schoolName}
                      </Link>
                      <div className="text-xs text-slate-500">
                        Aktivitas terakhir:{' '}
                        {item.lastActiveAt ? formatSaDate(item.lastActiveAt) : 'Belum tercatat'}
                      </div>
                    </div>
                    <Link
                      to={`/${saPath}/schools/${item.schoolId}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                    >
                      Detail
                      <ArrowRight className="size-3.5" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
