import { divIcon, type DivIcon, type LatLngTuple } from 'leaflet';

export const INDONESIA_CENTER: LatLngTuple = [-2.5, 118];
export const INDONESIA_ZOOM = 4;

export const OSM_TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const SCHOOL_GLYPH =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 5v16"/>' +
  '<path d="m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6"/>' +
  '<path d="m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11"/>' +
  '<path d="M6 5v16"/><circle cx="12" cy="9" r="2"/></svg>';

const cache = new Map<string, DivIcon>();

export function schoolMarkerIcon(color: string): DivIcon {
  const hit = cache.get(color);
  if (hit) return hit;
  const icon = divIcon({
    className: '',
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -40],
    html:
      `<div style="position:relative;width:36px;height:44px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))">` +
      `<div style="position:absolute;left:4px;bottom:6px;width:28px;height:28px;background:${color};transform:rotate(45deg);border-radius:50% 50% 0 50%;border:2px solid #fff"></div>` +
      `<div style="position:absolute;left:0;top:0;width:36px;height:36px;border-radius:9999px;background:${color};border:2px solid #fff;display:flex;align-items:center;justify-content:center">${SCHOOL_GLYPH}</div>` +
      `</div>`,
  });
  cache.set(color, icon);
  return icon;
}
