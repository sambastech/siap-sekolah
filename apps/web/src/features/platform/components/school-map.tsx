import 'leaflet/dist/leaflet.css';

import type { LatLngBoundsExpression } from 'leaflet';
import { useEffect } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import { Link } from 'react-router';

import { getInstitutionOption } from '@/lib/institution';
import {
  INDONESIA_CENTER,
  INDONESIA_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  schoolMarkerIcon,
} from '@/lib/map-icons';

import type { PlatformMapPoint } from '../types';

const COLORS = { ACTIVE: '#059669', SUSPENDED: '#dc2626' } as const;

const SOURCE_LABELS: Record<string, string> = {
  MANUAL: 'Lokasi diatur pemilik platform',
  SCHOOL: 'Lokasi diisi sekolah',
  GEOCODED: 'Lokasi dari alamat',
};

function FitToPoints({ points }: { points: PlatformMapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].latitude, points[0].longitude], 11);
      return;
    }
    const bounds: LatLngBoundsExpression = points.map((p) => [p.latitude, p.longitude]);
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 });
  }, [map, points]);
  return null;
}

export function SchoolsMap({ points }: { points: PlatformMapPoint[] }) {
  return (
    <div className="isolate h-105 overflow-hidden rounded-lg border">
      <MapContainer
        center={INDONESIA_CENTER}
        zoom={INDONESIA_ZOOM}
        scrollWheelZoom={false}
        className="size-full"
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <FitToPoints points={points} />
        {points.map((p) => (
          <Marker
            key={p.schoolId}
            position={[p.latitude, p.longitude]}
            icon={schoolMarkerIcon(COLORS[p.status])}
            title={p.name}
            alt={p.name}
          >
            <Popup>
              <div className="flex flex-col gap-0.5 text-sm">
                <span className="font-semibold">{p.name}</span>
                <span>
                  {getInstitutionOption(p.institutionType).label} ·{' '}
                  {p.activeStudents.toLocaleString('id-ID')} siswa aktif
                </span>
                {p.status === 'SUSPENDED' && <span className="text-red-600">Ditangguhkan</span>}
                <span className="text-xs text-gray-500">
                  {SOURCE_LABELS[p.locationSource ?? ''] ?? ''}
                </span>
                <Link to={`/platform/schools/${p.schoolId}`} className="font-medium underline">
                  Kelola sekolah
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
