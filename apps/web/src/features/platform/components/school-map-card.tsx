import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, MapPin } from 'lucide-react';
import { lazy, Suspense } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';

import type { GeocodeResult, PlatformMap } from '../types';

const SchoolsMap = lazy(() => import('./school-map').then((m) => ({ default: m.SchoolsMap })));

const MAP_KEY = ['platform', 'map'] as const;

export function SchoolMapCard() {
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: MAP_KEY,
    queryFn: () => api.get<PlatformMap>('/platform/map'),
  });

  const geocode = useMutation({
    mutationFn: () => api.post<GeocodeResult>('/platform/map/geocode'),
    onSuccess: (r) => {
      const parts = [`${r.found} lokasi ditemukan`];
      if (r.notFound) parts.push(`${r.notFound} alamat tidak ditemukan`);
      if (r.remaining) parts.push(`${r.remaining} sekolah lagi bisa dicari`);
      toast.success(parts.join(' · '));
      void qc.invalidateQueries({ queryKey: MAP_KEY });
    },
    onError: (err) =>
      toast.error(err instanceof Error ? err.message : 'Gagal mencari lokasi dari alamat'),
  });

  const active = data?.points.filter((p) => p.status === 'ACTIVE').length ?? 0;
  const suspended = (data?.points.length ?? 0) - active;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="text-base">Sebaran Sekolah</CardTitle>
          <CardDescription>
            {data
              ? `${data.points.length} sekolah di peta${data.withoutLocation ? ` · ${data.withoutLocation} belum punya lokasi` : ''}. Lokasi diatur di "Ubah Identitas" sekolah, atau dicari dari alamat website sekolah.`
              : 'Lokasi sekolah di peta OpenStreetMap.'}
          </CardDescription>
        </div>
        {data && data.geocodable > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={geocode.isPending}
            onClick={() => geocode.mutate()}
          >
            {geocode.isPending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <MapPin className="size-4" aria-hidden="true" />
            )}
            {geocode.isPending
              ? 'Mencari lokasi...'
              : `Cari dari alamat (${data.geocodable.toLocaleString('id-ID')})`}
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {isLoading ? (
          <Skeleton className="h-105 w-full rounded-lg" />
        ) : error || !data ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {error?.message ?? 'Peta tidak dapat dimuat.'}
          </p>
        ) : (
          <>
            <Suspense fallback={<Skeleton className="h-105 w-full rounded-lg" />}>
              <SchoolsMap points={data.points} />
            </Suspense>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-600" aria-hidden="true" />
                Aktif ({active})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-red-600" aria-hidden="true" />
                Ditangguhkan ({suspended})
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
