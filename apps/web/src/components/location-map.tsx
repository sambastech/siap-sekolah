import 'leaflet/dist/leaflet.css';

import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';

import {
  INDONESIA_CENTER,
  INDONESIA_ZOOM,
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  schoolMarkerIcon,
} from '@/lib/map-icons';
import { cn } from '@/lib/utils';

export type LatLng = { latitude: number; longitude: number };

function AutoResize() {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(el);
    return () => observer.disconnect();
  }, [map]);
  return null;
}

function ClickToPick({ onPick }: { onPick: (point: LatLng) => void }) {
  useMapEvents({
    click(e) {
      onPick({
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

function Recenter({ value }: { value: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (value) map.setView([value.latitude, value.longitude], Math.max(map.getZoom(), 13));
  }, [map, value]);
  return null;
}

export function LocationPicker({
  value,
  onChange,
  disabled = false,
  className,
}: {
  value: LatLng | null;
  onChange: (point: LatLng) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={cn('isolate h-56 overflow-hidden rounded-md border', className)}>
      <MapContainer
        center={value ? [value.latitude, value.longitude] : INDONESIA_CENTER}
        zoom={value ? 15 : INDONESIA_ZOOM}
        className={cn('size-full', !disabled && 'cursor-crosshair')}
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <AutoResize />
        {!disabled && <ClickToPick onPick={onChange} />}
        <Recenter value={value} />
        {value && (
          <Marker
            position={[value.latitude, value.longitude]}
            icon={schoolMarkerIcon('var(--primary, #2563eb)')}
          />
        )}
      </MapContainer>
    </div>
  );
}

function WheelZoomGuard({ onHint }: { onHint: () => void }) {
  const map = useMap();
  useEffect(() => {
    const el = map.getContainer();
    let active = false;
    let lastCtrlZoom = 0;
    map.scrollWheelZoom.disable();

    const onWheel = (e: WheelEvent) => {
      if (active) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        const now = Date.now();
        if (now - lastCtrlZoom < 200) return;
        lastCtrlZoom = now;
        map.setZoomAround(
          map.mouseEventToContainerPoint(e),
          map.getZoom() + (e.deltaY < 0 ? 1 : -1),
        );
        return;
      }
      onHint();
    };
    const activate = () => {
      active = true;
      map.scrollWheelZoom.enable();
    };
    const deactivate = () => {
      active = false;
      map.scrollWheelZoom.disable();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    map.on('click', activate);
    map.on('mouseout', deactivate);
    return () => {
      el.removeEventListener('wheel', onWheel);
      map.off('click', activate);
      map.off('mouseout', deactivate);
    };
  }, [map, onHint]);
  return null;
}

export function SchoolLocationMap({
  point,
  title,
  className,
  actions,
}: {
  point: LatLng;
  title: string;
  className?: string;
  actions?: ReactNode;
}) {
  const [hint, setHint] = useState(false);
  const hintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showHint = useCallback(() => {
    setHint(true);
    if (hintTimer.current) clearTimeout(hintTimer.current);
    hintTimer.current = setTimeout(() => setHint(false), 1500);
  }, []);
  useEffect(
    () => () => {
      if (hintTimer.current) clearTimeout(hintTimer.current);
    },
    [],
  );

  return (
    <div className={cn('relative isolate h-80 overflow-hidden rounded-xl border', className)}>
      <MapContainer
        center={[point.latitude, point.longitude]}
        zoom={16}
        scrollWheelZoom={false}
        className="size-full"
      >
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} />
        <AutoResize />
        <WheelZoomGuard onHint={showHint} />
        <Marker
          position={[point.latitude, point.longitude]}
          icon={schoolMarkerIcon('var(--primary, #2563eb)')}
          title={title}
          alt={title}
        />
      </MapContainer>
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-0 z-1000 flex items-center justify-center bg-black/40 p-4 text-center text-sm font-medium text-white transition-opacity duration-300',
          hint ? 'opacity-100' : 'opacity-0',
        )}
      >
        Klik peta untuk zoom dengan roda mouse, atau tahan Ctrl + gulir
      </div>
      {actions && (
        <div className="absolute bottom-8 left-3 z-1000 flex flex-wrap gap-2 sm:top-3 sm:right-3 sm:bottom-auto sm:left-auto sm:justify-end">
          {actions}
        </div>
      )}
    </div>
  );
}
