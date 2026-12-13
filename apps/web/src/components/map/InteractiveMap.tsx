/**
 * InteractiveMap — Leaflet/OpenStreetMap
 * - Works anywhere in the world (no hardcoded bounds)
 * - Click anywhere on the map to place a pin
 * - Auto-centers on user's real GPS location
 * - Tap-to-place works globally
 */

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon paths in Vite
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

interface IncidentReport {
  id: string; type: string; description: string;
  lat: number; lng: number; upvotes: number;
  flags: number; status: string; reported_at: string;
}

interface Route {
  route_id: string; polyline: Array<[number, number]>;
  distance_m: number; duration_s: number;
  safety_score: number; label: string;
}

interface InteractiveMapProps {
  userLocation: { lat: number; lng: number } | null;
  reports?: IncidentReport[];
  selectedRoute?: Route | null;
  onMapClick?: (lat: number, lng: number) => void;
  onSelectReport?: (report: IncidentReport) => void;
  onLocationUpdate?: (lat: number, lng: number) => void;
  isSharingActive?: boolean;
  shareId?: string | null;
}

function safetyColor(score: number) {
  if (score >= 70) return '#22c55e';
  if (score >= 40) return '#f59e0b';
  return '#ef4444';
}

function createIncidentIcon(verified: boolean) {
  const color = verified ? '#22c55e' : '#f59e0b';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
    <defs><filter id="sh"><feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="rgba(0,0,0,0.4)"/></filter></defs>
    <path d="M14 0C6.268 0 0 6.268 0 14c0 9.333 14 22 14 22s14-12.667 14-22C28 6.268 21.732 0 14 0z" fill="${color}" filter="url(#sh)"/>
    <circle cx="14" cy="14" r="5.5" fill="white" opacity="0.92"/>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [28, 36], iconAnchor: [14, 36], popupAnchor: [0, -38] });
}

function createUserIcon() {
  const html = `<div style="position:relative;width:48px;height:48px;">
    <div style="position:absolute;inset:0;border-radius:50%;background:rgba(13,148,136,0.25);animation:user-ping 2s ease-out infinite;"></div>
    <div style="position:absolute;inset:8px;border-radius:50%;background:rgba(13,148,136,0.2);"></div>
    <div style="position:absolute;inset:16px;border-radius:50%;background:#0d9488;border:3px solid white;box-shadow:0 2px 8px rgba(13,148,136,0.5);"></div>
    <div style="position:absolute;inset:20px;border-radius:50%;background:white;"></div>
  </div>`;
  return L.divIcon({ html, className: '', iconSize: [48, 48], iconAnchor: [24, 24] });
}

function createDestIcon() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
    <defs><filter id="ds"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="rgba(0,0,0,0.45)"/></filter></defs>
    <path d="M16 0C7.163 0 0 7.163 0 16c0 10.667 16 26 16 26s16-15.333 16-26C32 7.163 24.837 0 16 0z" fill="#ef4444" filter="url(#ds)"/>
    <circle cx="16" cy="16" r="7" fill="white"/>
    <circle cx="16" cy="16" r="4" fill="#ef4444"/>
  </svg>`;
  return L.divIcon({ html: svg, className: '', iconSize: [32, 42], iconAnchor: [16, 42], popupAnchor: [0, -44] });
}

function createClickPinIcon() {
  const html = `<div style="
    width:20px;height:20px;border-radius:50%;
    background:#0d9488;border:3px solid white;
    box-shadow:0 2px 8px rgba(0,0,0,0.4);
    animation:user-ping 1.5s ease-out infinite;
  "></div>`;
  return L.divIcon({ html, className: '', iconSize: [20, 20], iconAnchor: [10, 10] });
}

const DARK_TILES  = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
const LIGHT_TILES = 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
const ATTRIBUTION = '&copy; <a href="https://carto.com">CARTO</a> &copy; <a href="https://openstreetmap.org">OSM</a>';

export default function InteractiveMap({
  userLocation,
  reports = [],
  selectedRoute,
  onMapClick,
  onSelectReport,
  onLocationUpdate,
  isSharingActive = false,
}: InteractiveMapProps) {
  const containerRef   = useRef<HTMLDivElement>(null);
  const mapRef         = useRef<L.Map | null>(null);
  const userMarkerRef  = useRef<L.Marker | null>(null);
  const clickMarkerRef = useRef<L.Marker | null>(null);
  const destMarkerRef  = useRef<L.Marker | null>(null);
  const routeLayerRef  = useRef<L.LayerGroup | null>(null);
  const reportLayerRef = useRef<L.LayerGroup | null>(null);
  const tileRef        = useRef<L.TileLayer | null>(null);
  const centeredRef    = useRef(false); // track if we've flown to GPS yet

  const [simulating, setSimulating]   = useState(false);
  const [deviating,  setDeviating]    = useState(false);
  const [stepIndex,  setStepIndex]    = useState(0);
  const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

  /* ── 1. Initialize map once ────────────────────── */
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    // Start at user location if already known, else world view
    const startCenter: [number, number] = userLocation
      ? [userLocation.lat, userLocation.lng]
      : [20, 0]; // world center
    const startZoom = userLocation ? 15 : 3;

    const map = L.map(containerRef.current, {
      center: startCenter,
      zoom: startZoom,
      zoomControl: false,
      attributionControl: true,
      // No maxBounds — allow free pan anywhere on earth
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tile = L.tileLayer(isDark ? DARK_TILES : LIGHT_TILES, {
      attribution: ATTRIBUTION,
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);
    tileRef.current = tile;

    // Layer groups for clean management
    routeLayerRef.current  = L.layerGroup().addTo(map);
    reportLayerRef.current = L.layerGroup().addTo(map);

    // Global click → place pin anywhere
    map.on('click', (e: L.LeafletMouseEvent) => {
      const { lat, lng } = e.latlng;

      // Show a temporary click-pin on map
      if (clickMarkerRef.current) {
        clickMarkerRef.current.setLatLng([lat, lng]);
      } else {
        clickMarkerRef.current = L.marker([lat, lng], {
          icon: createClickPinIcon(),
          zIndexOffset: 900,
        }).addTo(map)
          .bindPopup(`<div style="font-family:Inter;font-size:12px;color:#E6EDF3;background:#111827;padding:8px 12px;border-radius:8px;">
            📍 <b>${lat.toFixed(5)}, ${lng.toFixed(5)}</b>
          </div>`, { className: 'map-popup' });
      }

      if (onMapClick) onMapClick(lat, lng);
    });

    mapRef.current = map;
    if (userLocation) centeredRef.current = true;

    return () => { map.remove(); mapRef.current = null; centeredRef.current = false; };
  }, []); // eslint-disable-line

  /* ── 2. Swap tile layer on theme change ────────── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !tileRef.current) return;
    map.removeLayer(tileRef.current);
    tileRef.current = L.tileLayer(isDark ? DARK_TILES : LIGHT_TILES, {
      attribution: ATTRIBUTION, maxZoom: 19, subdomains: 'abcd',
    }).addTo(map);
  }, [isDark]);

  /* ── 3. User location marker + auto-center ──────── */
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userLocation) return;

    const ll: [number, number] = [userLocation.lat, userLocation.lng];

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(ll);
    } else {
      userMarkerRef.current = L.marker(ll, {
        icon: createUserIcon(),
        zIndexOffset: 1000,
      }).addTo(map)
        .bindPopup('<div style="font-family:Inter;font-size:12px;color:#E6EDF3;background:#111827;padding:8px 12px;border-radius:8px;"><b>📍 Your Location</b><br>Live GPS position</div>',
          { className: 'map-popup' });
    }

    // First time we get real GPS → fly there smoothly
    if (!centeredRef.current) {
      map.flyTo(ll, 15, { animate: true, duration: 1.2 });
      centeredRef.current = true;
    } else {
      map.panTo(ll, { animate: true, duration: 0.6 });
    }
  }, [userLocation]);

  /* ── 4. Incident markers (world-wide) ──────────── */
  useEffect(() => {
    const layer = reportLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    reports.forEach(report => {
      const marker = L.marker([report.lat, report.lng], {
        icon: createIncidentIcon(report.status === 'verified'),
      });

      const typeLabel = report.type.replace(/_/g, ' ');
      const badge = report.status === 'verified'
        ? '<span style="background:#dcfce7;color:#166534;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;">✓ Verified</span>'
        : '<span style="background:#fef9c3;color:#854d0e;padding:1px 6px;border-radius:4px;font-size:10px;font-weight:700;text-transform:uppercase;">Unverified</span>';

      marker.bindPopup(
        `<div style="min-width:180px;font-family:Inter,sans-serif;background:#111827;color:#E6EDF3;border-radius:8px;padding:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <b style="text-transform:capitalize;font-size:13px;">${typeLabel}</b>
            ${badge}
          </div>
          <p style="color:#94A3B8;font-size:11px;margin:0 0 6px;line-height:1.5;">${report.description || 'No description'}</p>
          <p style="color:#64748B;font-size:10px;margin:0;">👍 ${report.upvotes} · ${new Date(report.reported_at).toLocaleDateString()}</p>
        </div>`,
        { className: 'map-popup' }
      );

      marker.on('click', e => {
        (e as any).originalEvent?.stopPropagation();
        if (onSelectReport) onSelectReport(report);
      });

      marker.addTo(layer);
    });
  }, [reports]);

  /* ── 5. Route polyline ─────────────────────────── */
  useEffect(() => {
    const layer = routeLayerRef.current;
    const map   = mapRef.current;
    if (!layer || !map) return;
    layer.clearLayers();

    if (destMarkerRef.current) {
      map.removeLayer(destMarkerRef.current);
      destMarkerRef.current = null;
    }

    if (!selectedRoute || !selectedRoute.polyline.length) return;

    const pts = selectedRoute.polyline.map(([lat, lng]) => [lat, lng] as [number, number]);
    const color = safetyColor(selectedRoute.safety_score);

    // Shadow
    L.polyline(pts, { color: 'rgba(0,0,0,0.35)', weight: 10, lineCap: 'round', lineJoin: 'round' }).addTo(layer);
    // Main
    L.polyline(pts, { color, weight: 5, opacity: 0.95, lineCap: 'round', lineJoin: 'round' }).addTo(layer);

    // Destination marker
    destMarkerRef.current = L.marker(pts[pts.length - 1], { icon: createDestIcon() })
      .addTo(map)
      .bindPopup(
        `<div style="font-family:Inter;font-size:12px;background:#111827;color:#E6EDF3;padding:8px 12px;border-radius:8px;">
          <b>🏁 Destination</b><br>Safety: ${selectedRoute.safety_score}/100
        </div>`,
        { className: 'map-popup' }
      );

    // Fit entire route into view
    map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], animate: true, duration: 1 });
  }, [selectedRoute]);

  /* ── 6. Walk simulator ─────────────────────────── */
  useEffect(() => {
    if (simulating && selectedRoute?.polyline.length) {
      const path = selectedRoute.polyline;
      simTimerRef.current = setInterval(() => {
        setStepIndex(prev => {
          const next = prev + 1;
          if (next >= path.length) {
            setSimulating(false);
            clearInterval(simTimerRef.current!);
            return prev;
          }
          let [lat, lng] = path[next];
          if (deviating) { lat += 0.0035; lng += 0.0035; }
          if (onLocationUpdate) onLocationUpdate(lat, lng);
          return next;
        });
      }, 2500);
    } else {
      if (simTimerRef.current) clearInterval(simTimerRef.current);
    }
    return () => { if (simTimerRef.current) clearInterval(simTimerRef.current); };
  }, [simulating, deviating, selectedRoute]);

  useEffect(() => {
    setSimulating(false); setDeviating(false); setStepIndex(0);
  }, [selectedRoute]);

  return (
    <div className="relative w-full h-full">
      <style>{`
        @keyframes user-ping {
          0%   { opacity:0.8; transform:scale(1); }
          70%  { opacity:0; transform:scale(2.2); }
          100% { opacity:0; transform:scale(2.2); }
        }
        .leaflet-container {
          font-family:'Inter',sans-serif !important;
          background:#0A0D14 !important;
          cursor:crosshair !important;
        }
        .map-popup .leaflet-popup-content-wrapper {
          background:#111827 !important;
          color:#E6EDF3 !important;
          border:1px solid rgba(148,163,184,0.15) !important;
          border-radius:10px !important;
          box-shadow:0 8px 32px rgba(0,0,0,0.6) !important;
          padding:0 !important;
        }
        .map-popup .leaflet-popup-content { margin:0 !important; }
        .map-popup .leaflet-popup-tip    { background:#111827 !important; }
        .map-popup .leaflet-popup-close-button { color:#64748B !important; top:6px !important; right:8px !important; }
        .leaflet-control-zoom a {
          background:#111827 !important; color:#E6EDF3 !important;
          border-color:rgba(148,163,184,0.15) !important;
          font-size:16px !important;
        }
        .leaflet-control-zoom a:hover { background:#1A2233 !important; }
        .leaflet-control-attribution {
          background:rgba(10,13,20,0.75) !important;
          color:#64748B !important; font-size:9px !important;
          backdrop-filter:blur(8px) !important;
        }
        .leaflet-control-attribution a { color:#2DD4BF !important; }
      `}</style>

      <div ref={containerRef} className="w-full h-full" aria-label="Interactive safety map" />

      {/* Walk simulator strip */}
      {selectedRoute && isSharingActive && (
        <div className="absolute top-3 left-3 right-3 z-[500] flex items-center justify-between gap-3 px-4 py-3 rounded-xl"
          style={{ background:'rgba(17,24,39,0.95)', border:'1px solid rgba(148,163,184,0.12)', backdropFilter:'blur(12px)' }}>
          <div className="flex items-center gap-2">
            <span className="rounded-full animate-pulse" style={{ width:8,height:8,background:'#22c55e',display:'inline-block' }} />
            <p style={{ fontSize:12, fontWeight:600, color:'#F1F5F9' }}>Route Simulator</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setSimulating(s => !s)}
              style={{ padding:'5px 14px', borderRadius:8, border:'none', cursor:'pointer', fontSize:11, fontWeight:700, background:simulating?'#374151':'#0d9488', color:'white' }}>
              {simulating ? '⏸ Pause' : '▶ Start Walk'}
            </button>
            {simulating && (
              <button onClick={() => setDeviating(d => !d)}
                style={{ padding:'5px 14px', borderRadius:8, border:'none', cursor:'pointer', fontSize:11, fontWeight:700,
                  background:deviating?'#dc2626':'#d97706', color:'white' }}>
                {deviating ? '⚠ Deviating' : 'Test Deviation'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
