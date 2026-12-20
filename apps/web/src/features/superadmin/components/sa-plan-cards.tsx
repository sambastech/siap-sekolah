import { Check, Edit3, Globe, Trash2, Users } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRupiah } from '@/lib/format';

import type { SaPlan } from '../sa-types';
import { SaErrorAlert, SaStatusBadge } from './sa-ui';

export function SaPlanCardsSection({
  plans,
  isLoading,
  isError,
  errorMessage,
  onRetry,
  onEdit,
  onDelete,
  isDeleting,
}: {
  plans: SaPlan[];
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  onRetry: () => void;
  onEdit: (plan: SaPlan) => void;
  onDelete: (plan: SaPlan) => void;
  isDeleting: boolean;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Katalog Paket Tier
      </h2>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-56 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <SaErrorAlert message={errorMessage} onRetry={onRetry} />
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <Card key={plan.id} className="flex flex-col border-slate-200 bg-white">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base text-slate-900">{plan.name}</CardTitle>
                      <Badge variant="outline" className="font-mono text-[10px]">
                        {plan.code}
                      </Badge>
                    </div>
                    <CardDescription className="mt-1 line-clamp-2 text-xs">
                      {plan.description || 'Tanpa deskripsi'}
                    </CardDescription>
                  </div>
                  <SaStatusBadge
                    status={plan.isActive ? 'ACTIVE' : 'INACTIVE'}
                    label={plan.isActive ? 'Aktif' : 'Nonaktif'}
                  />
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="rounded-lg bg-slate-50 p-3 tabular-nums">
                    <div className="text-lg font-bold text-slate-900">
                      {formatRupiah(plan.monthlyPrice)}
                      <span className="text-xs font-normal text-slate-500"> /bulan</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Tahunan:{' '}
                      <strong className="text-slate-700">{formatRupiah(plan.yearlyPrice)}</strong>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-600">
                    <li className="flex items-center gap-2">
                      <Users className="size-3.5 text-indigo-600" />
                      <span>
                        Kuota:{' '}
                        <strong className="text-slate-800">
                          {plan.maxStudents
                            ? `${plan.maxStudents.toLocaleString('id-ID')} siswa`
                            : 'Tanpa batas siswa'}
                        </strong>
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-emerald-600" />
                      <span>
                        <strong className="text-slate-800">{plan.includedModules.length}</strong>{' '}
                        modul termasuk · Trial {plan.trialDays} hari
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Globe className="size-3.5 text-indigo-600" />
                      <span>
                        Domain .sch.id:{' '}
                        <strong className="text-slate-800">
                          {plan.allowCustomDomain ? 'Diizinkan' : 'Subdomain saja'}
                        </strong>
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-xs text-slate-500 tabular-nums">
                    {plan.schoolsCount ?? 0} sekolah · {plan.isPublic ? 'Publik' : 'Privat'}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="outline" onClick={() => onEdit(plan)}>
                      <Edit3 className="size-3.5" />
                      Edit
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      disabled={(plan.schoolsCount ?? 0) > 0 || isDeleting}
                      title={
                        (plan.schoolsCount ?? 0) > 0
                          ? 'Tidak dapat dihapus karena masih digunakan sekolah'
                          : 'Hapus paket'
                      }
                      onClick={() => onDelete(plan)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </section>
  );
}
