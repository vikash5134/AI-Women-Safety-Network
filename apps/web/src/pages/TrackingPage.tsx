/**
 * TrackingPage — Professional real-time tracking view
 * Public page (no auth). Uses Leaflet map.
 */
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { MapPin, Shield, AlertTriangle, CheckCircle, Clock, Navigation, RefreshCw } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../lib/api';
import InteractiveMap from '../components/map/InteractiveMap';

interface TrackingData {
  type: 'sos' | 'share';
  user_name: string;
  status: string;
  triggered_at?: string;
  expires_at?: string;
  initial_location?: { lat: number; lng: number };
  destination?: { lat: number; lng: number; label: string } | null;
  route_polyline?: Array<[number, number]> | null;
  pings: Array<{ lat: number; lng: number; recorded_at: string }>;
}

interface IncidentReport {
  id: string; type: string; description: string;
  lat: number; lng: number; upvotes: number; flags: number;
  status: string; reported_at: string;
}

export default function TrackingPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<TrackingData | null>(null);
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastPing, setLastPing] = useState<{ lat: number; lng: number; recorded_at: string } | null>(null);
  const [error, setError] = useState('');
  const [deviationAlert, setDeviationAlert] = useState<{ lat: number; lng: number; distance_m: number } | null>(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/location/track/${token}`);
        if (!res.ok) throw new Error('Tracking session not found');
        const json = await res.json();
        setData(json);
        if (json.pings?.length > 0) setLastPing(json.pings[0]);
      } catch (err: any) {
        setError(err.message || 'Failed to load tracking data');
      } finally {
        setLoading(false);
      }
    }
    async function fetchReports() {
      try {
        const res = await api.get('/api/reports');
        setReports(res.data.reports || []);
      } catch {}
    }
    fetchData();
    fetchReports();
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const socket = io(`${socketUrl}/sos`, { query: { trackToken: token } });
    socket.on('sos:location', (ping) => {
      setLastPing(ping);
      setData(prev => prev ? { ...prev, pings: [ping, ...(prev.pings || [])].slice(0, 200) } : prev);
    });
    socket.on('sos:resolved', (payload) => {
      setData(prev => prev ? { ...prev, status: payload.resolution } : prev);
    });
    socket.on('location:update', (ping) => {
      setLastPing(ping);
      setData(prev => prev ? { ...prev, pings: [ping, ...(prev.pings || [])].slice(0, 200) } : prev);
    });
    socket.on('share:ended', () => setData(prev => prev ? { ...prev, status: 'ended' } : prev));
    socket.on('share:deviation', (payload) => setDeviationAlert(payload));
    socket.on('share:on_route', () => setDeviationAlert(null));
    return () => { socket.disconnect(); };
  }, [token]);

  function timeAgo(dateStr: string) {
    const secs = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (secs < 60) return `${secs}s ago`;
    if (secs < 3600) return `${Math.floor(secs / 60)}m ago`;
    return `${Math.floor(secs / 3600)}h ago`;
  }

  const isSos = data?.type === 'sos';
  const isResolved = data?.status === 'resolved' || data?.status === 'false_alarm';
  const isActive = data?.status === 'active';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--color-bg-canvas)' }}>
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 animate-spin mx-auto mb-4"
            style={{ borderColor: 'var(--color-border-default)', borderTopColor: 'var(--color-accent)' }} />
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--text-sm-size)' }}>Loading tracking data…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6" style={{ background: 'var(--color-bg-canvas)' }}>
        <div className="text-center">
          <div
            className="flex items-center justify-center w-16 h-16 rounded-2xl mx-auto mb-4"
            style={{ background: 'var(--color-warning-surface)', border: '1px solid var(--color-warning-border)' }}
          >
            <AlertTriangle style={{ width: '28px', height: '28px', color: 'var(--color-warning-text)' }} />
          </div>
          <h2 style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--color-text-primary)', marginBottom: '8px' }}>Not Found</h2>
          <p style={{ fontSize: 'var(--text-sm-size)', color: 'var(--color-text-secondary)' }}>{error}</p>
        </div>
      </div>
    );
  }

  const displayLocation = lastPing || (data?.initial_location ? { lat: data.initial_location.lat, lng: data.initial_location.lng } : null);

  const selectedRouteObj = data?.route_polyline ? {
    route_id: 'tracking-polyline',
    polyline: data.route_polyline,
    distance_m: 0,
    duration_s: 0,
    safety_score: 90,
    label: 'Assigned Route',
  } : null;

  return (
    <div className="min-h-screen flex flex-col" style={{ background: 'var(--color-bg-canvas)', maxWidth: '480px', margin: '0 auto' }}>

      {/* Header */}
      <div
        className="px-5 pt-8 pb-5 flex-shrink-0"
        style={{
          background: isSos && isActive
            ? 'linear-gradient(135deg, rgba(218,54,51,0.15), var(--color-bg-surface))'
            : 'var(--color-bg-surface)',
          borderBottom: '1px solid var(--color-border-default)',
        }}
      >
        {/* Brand */}
        <div className="flex items-center gap-2 mb-5">
          <div style={{ width: '28px', height: '28px', background: 'var(--color-accent)', borderRadius: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield style={{ width: '14px', height: '14px', color: 'white' }} />
          </div>
          <span style={{ fontWeight: 700, fontSize: '13px', color: 'var(--color-text-primary)' }}>SafeNet AI</span>
          <span style={{ marginLeft: 'auto', fontSize: '11px', color: 'var(--color-text-tertiary)' }}>Live Tracking</span>
        </div>

        {/* Person info */}
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center flex-shrink-0 avatar avatar-lg"
            style={{ fontSize: '18px', fontWeight: 700 }}
          >
            {(data?.user_name?.[0] ?? '?').toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h1 style={{ fontWeight: 700, fontSize: '1.125rem', color: 'var(--color-text-primary)', lineHeight: 1.2 }}>
              {data?.user_name}
            </h1>
            <div className="flex items-center gap-2 mt-1">
              {isResolved ? (
                <span className="status-pill live"><CheckCircle style={{ width: '10px', height: '10px' }} />Marked Safe</span>
              ) : isActive && isSos ? (
                <span className="status-pill danger animate-pulse">🚨 SOS Active</span>
              ) : (
                <span className="status-pill live"><Navigation style={{ width: '10px', height: '10px' }} />Sharing Location</span>
              )}
            </div>
          </div>
          {data?.triggered_at && (
            <div className="text-right flex-shrink-0">
              <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Started</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                {new Date(data.triggered_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Deviation alert */}
      {deviationAlert && (
        <div
          className="mx-4 mt-4 flex items-start gap-3 p-3 rounded-xl animate-glow-pulse"
          style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}
        >
          <AlertTriangle style={{ width: '16px', height: '16px', color: 'var(--color-danger-text)', flexShrink: 0, marginTop: '1px' }} />
          <div>
            <p style={{ fontWeight: 700, fontSize: '12px', color: 'var(--color-danger-text)' }}>Route Deviation Warning</p>
            <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '2px' }}>
              {data?.user_name} has deviated {deviationAlert.distance_m}m from the planned route.
            </p>
          </div>
        </div>
      )}

      {/* Map */}
      <div
        className="mx-4 mt-4 rounded-2xl overflow-hidden flex-shrink-0"
        style={{ height: '300px', border: '1px solid var(--color-border-default)' }}
      >
        {displayLocation ? (
          <InteractiveMap
            userLocation={{ lat: displayLocation.lat, lng: displayLocation.lng }}
            reports={reports}
            selectedRoute={selectedRouteObj}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center" style={{ background: 'var(--color-bg-elevated)' }}>
            <MapPin style={{ width: '32px', height: '32px', color: 'var(--color-text-tertiary)', marginBottom: '8px' }} />
            <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)' }}>Waiting for location…</p>
          </div>
        )}
      </div>

      {/* Status cards */}
      <div className="px-4 mt-4 space-y-3 flex-1 overflow-y-auto pb-6">
        {/* Status */}
        <div className="card" style={{ padding: '16px' }}>
          <p className="section-title" style={{ marginBottom: '10px' }}>Status</p>
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{
              background: isResolved ? 'var(--color-success)' : isActive ? 'var(--color-danger)' : 'var(--color-warning)',
              animation: isActive && !isResolved ? 'map-pulse 1.5s ease-in-out infinite' : 'none',
            }} />
            <span style={{ fontWeight: 600, fontSize: '14px', color: 'var(--color-text-primary)', textTransform: 'capitalize' }}>
              {data?.status || 'Unknown'}
            </span>
            {lastPing && (
              <span className="ml-auto flex items-center gap-1" style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                <RefreshCw style={{ width: '10px', height: '10px' }} />
                Updated {timeAgo(lastPing.recorded_at)}
              </span>
            )}
          </div>
        </div>

        {/* Destination */}
        {data?.destination && (
          <div className="card" style={{ padding: '16px' }}>
            <p className="section-title" style={{ marginBottom: '8px' }}>Destination</p>
            <div className="flex items-center gap-2">
              <MapPin style={{ width: '14px', height: '14px', color: 'var(--color-danger-text)', flexShrink: 0 }} />
              <p style={{ fontWeight: 600, fontSize: '13px', color: 'var(--color-text-primary)' }}>{data.destination.label}</p>
            </div>
          </div>
        )}

        {/* Location history */}
        {data && data.pings.length > 0 && (
          <div className="card" style={{ padding: '16px' }}>
            <p className="section-title" style={{ marginBottom: '10px' }}>
              Location History ({data.pings.length} pings)
            </p>
            <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar">
              {data.pings.slice(0, 8).map((ping, i) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--color-text-secondary)' }}>
                    {ping.lat.toFixed(5)}, {ping.lng.toFixed(5)}
                  </span>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', flexShrink: 0 }}>{timeAgo(ping.recorded_at)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Footer helplines */}
      <div className="px-4 py-5 text-center flex-shrink-0" style={{ borderTop: '1px solid var(--color-border-default)' }}>
        <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)' }}>
          Emergency: <strong>100</strong> (Police) · <strong>112</strong> (Emergency) · <strong>1091</strong> (Women's Helpline)
        </p>
      </div>
    </div>
  );
}
