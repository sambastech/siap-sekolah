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

import type { SaMapPoint } from '../sa-types';

const MARKER_COLOR: Record<string, string> = {
  ACTIVE: '#4f46e5',
  TRIAL: '#0284c7',
  PAST_DUE: '#d97706',
  SUSPENDED: '#dc2626',
};

function FitToPoints({ points }: { points: SaMapPoint[] }) {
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

export function SaDashboardMap({ saPath, points }: { saPath: string; points: SaMapPoint[] }) {
  return (
    <div className="isolate h-96 overflow-hidden rounded-lg border border-slate-200">
      <MapContainer
        center={INDONESIA_CENTER}
        zoom={INDONESIA_ZOOM}
        scrollWheelZoom={false}
        className="size-full"
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <FitToPoints points={points} />
        {points.map((p) => {
          const color =
            p.status === 'SUSPENDED'
              ? MARKER_COLOR.SUSPENDED
              : (MARKER_COLOR[p.subscriptionStatus ?? 'ACTIVE'] ?? MARKER_COLOR.ACTIVE);

          return (
            <Marker
              key={p.schoolId}
              position={[p.latitude, p.longitude]}
              icon={schoolMarkerIcon(color)}
              title={p.name}
              alt={p.name}
            >
              <Popup>
                <div className="flex flex-col gap-1 text-xs">
                  <span className="font-semibold text-slate-900">{p.name}</span>
                  <span className="text-slate-600">
                    {getInstitutionOption(p.institutionType).label}
                    {p.planName ? ` · Paket ${p.planName}` : ''}
                    {p.isDemo ? ' · Demo' : ''}
                  </span>
                  <Link
                    to={`/${saPath}/schools/${p.schoolId}`}
                    className="mt-0.5 font-semibold text-indigo-600 underline"
                  >
                    Buka Detail Sekolah
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
