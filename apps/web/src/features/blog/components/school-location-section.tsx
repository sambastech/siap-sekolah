import { ExternalLink, MapPin, Navigation } from 'lucide-react';
import { lazy, Suspense } from 'react';

import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

const SchoolLocationMap = lazy(() =>
  import('@/components/location-map').then((m) => ({ default: m.SchoolLocationMap })),
);

export function SchoolLocationSection({
  schoolName,
  address,
  latitude,
  longitude,
}: {
  schoolName: string;
  address: string;
  latitude: number | null | undefined;
  longitude: number | null | undefined;
}) {
  if (latitude == null || longitude == null) return null;
  const coords = `${latitude},${longitude}`;

  return (
    <section aria-labelledby="school-location-title" className="bg-background py-14">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4">
        <div className="flex flex-col gap-2 text-center">
          <h2
            id="school-location-title"
            className="text-2xl font-bold tracking-tight text-primary md:text-3xl"
          >
            Lokasi Sekolah
          </h2>
          {address && (
            <p className="mx-auto flex max-w-2xl items-start justify-center gap-2 text-sm text-muted-foreground">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <span>{address}</span>
            </p>
          )}
        </div>
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-xl" />}>
          <SchoolLocationMap
            point={{ latitude, longitude }}
            title={schoolName}
            className="h-80 shadow-sm md:h-112"
            actions={
              <>
                <Button asChild size="sm" className="shadow-md">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${coords}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Navigation className="size-4" aria-hidden="true" />
                    Petunjuk Arah
                  </a>
                </Button>
                <Button asChild size="sm" variant="outline" className="bg-background shadow-md">
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${latitude}&mlon=${longitude}#map=17/${latitude}/${longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="size-4" aria-hidden="true" />
                    OpenStreetMap
                  </a>
                </Button>
              </>
            }
          />
        </Suspense>
      </div>
    </section>
  );
}
