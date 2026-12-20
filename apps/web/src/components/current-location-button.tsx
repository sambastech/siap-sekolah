import { Loader2, LocateFixed } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

type Point = { latitude: number; longitude: number };

const GEO_ERRORS: Record<number, string> = {
  1: 'Izin lokasi ditolak. Izinkan akses lokasi di pengaturan browser, lalu coba lagi.',
  2: 'Lokasi tidak dapat ditentukan. Pastikan GPS/lokasi perangkat aktif.',
  3: 'Waktu mencari lokasi habis. Coba lagi di tempat dengan sinyal lebih baik.',
};

export function CurrentLocationButton({
  onLocate,
  disabled = false,
}: {
  onLocate: (point: Point) => void;
  disabled?: boolean;
}) {
  const [busy, setBusy] = useState(false);

  const locate = () => {
    if (!('geolocation' in navigator) || !window.isSecureContext) {
      toast.error('Browser ini tidak mendukung lokasi saat ini (butuh koneksi HTTPS).');
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onLocate({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
        });
        const accuracy = Math.round(pos.coords.accuracy);
        if (accuracy > 100) {
          toast.warning(
            `Lokasi terisi, tapi akurasinya rendah (±${accuracy.toLocaleString('id-ID')} m). Periksa titik di peta dan geser bila perlu.`,
          );
        } else {
          toast.success(`Lokasi saat ini terisi (akurasi ±${accuracy} m).`);
        }
      },
      (err) => {
        setBusy(false);
        toast.error(GEO_ERRORS[err.code] ?? 'Gagal mengambil lokasi saat ini.');
      },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 0 },
    );
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="h-7 text-xs"
      disabled={disabled || busy}
      onClick={locate}
    >
      {busy ? (
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      ) : (
        <LocateFixed className="size-3.5" aria-hidden="true" />
      )}
      {busy ? 'Mencari lokasi...' : 'Gunakan lokasi saat ini'}
    </Button>
  );
}
