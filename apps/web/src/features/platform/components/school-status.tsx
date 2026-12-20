import { Badge } from '@/components/ui/badge';
import { type SchoolStatus } from '../types';

export function SchoolStatusBadge({ status }: { status: SchoolStatus }) {
  return status === 'SUSPENDED' ? (
    <Badge variant="destructive">Ditangguhkan</Badge>
  ) : (
    <Badge variant="outline" className="border-emerald-300 text-emerald-700">
      Aktif
    </Badge>
  );
}

export type SchoolIdentity = {
  id: string;
  name: string;
  slug: string | null;
  npsn: string | null;
  timezone: string;
  institutionType: string;
  latitude: number | null;
  longitude: number | null;
  locationSource: string | null;
  address: string | null;
};
