/**
 * MapPage — Professional Google Maps-like layout
 * Full-bleed map + glass floating panel + real Leaflet tiles
 */
import { useState, useEffect, useRef } from 'react';
import {
  MapPin, Navigation, AlertCircle, AlertTriangle, Plus, X,
  ThumbsUp, Flag, CheckCircle, ShieldAlert, Layers,
  Route, Search, Loader
} from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { useLocationStore } from '../store/location.store';
import { useContacts } from '../hooks/useContacts';
import { addToast } from '../hooks/useToast';
import InteractiveMap from '../components/map/InteractiveMap';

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

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lng: string;
}

function safetyLabel(score: number) {
  if (score >= 70) return { label: 'Safe', color: 'var(--color-success-text)', bg: 'var(--color-success-surface)', border: 'var(--color-success-border)' };
  if (score >= 40) return { label: 'Moderate', color: 'var(--color-warning-text)', bg: 'var(--color-warning-surface)', border: 'var(--color-warning-border)' };
  return { label: 'Risky', color: 'var(--color-danger-text)', bg: 'var(--color-danger-surface)', border: 'var(--color-danger-border)' };
}

export default function MapPage() {
  const accessToken = useAuthStore(s => s.accessToken);
  const { contacts, loading: loadingContacts } = useContacts();
  const { activeSession, startSession, endSession } = useLocationStore();

  const [view, setView] = useState<'community' | 'routes'>('community');
  const [reports, setReports] = useState<IncidentReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<IncidentReport | null>(null);
  const [showReportForm, setShowReportForm] = useState(false);
  const [reportType, setReportType] = useState('harassment');
  const [reportDesc, setReportDesc] = useState('');
  const [reportCoords, setReportCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [reportAnonymous, setReportAnonymous] = useState(true);

  const [destinationInput, setDestinationInput] = useState('');
  const [selectedDestCoords, setSelectedDestCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedRoute, setSelectedRoute] = useState<Route | null>(null);
  const [loadingRoutes, setLoadingRoutes] = useState(false);
  const [shareDuration, setShareDuration] = useState(30);
  const [selectedContactIds, setSelectedContactIds] = useState<string[]>([]);
  const [timeRemaining, setTimeRemaining] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [panelOpen, setPanelOpen] = useState(true);

  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>({
    lat: 28.6139, lng: 77.2090,
  });

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {}
      );
    }
  }, []);

  useEffect(() => {
    api.get('/api/reports').then(r => setReports(r.data.reports || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!accessToken) return;
    const socketUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
    const socket = io(`${socketUrl}/community`, { auth: { token: accessToken } });
    socket.on('connect', () => socket.emit('join', 'community:global'));
    socket.on('report:new', (r: IncidentReport) => {
      setReports(prev => [r, ...prev]);
      addToast(`New incident: ${r.type.replace('_', ' ')}`, 'warning');
    });
    return () => { socket.disconnect(); };
  }, [accessToken]);

  useEffect(() => {
    if (!activeSession) { setTimeRemaining(''); return; }
    const iv = setInterval(() => {
      const ms = new Date(activeSession.expiresAt).getTime() - Date.now();
      if (ms <= 0) { clearInterval(iv); endSession(); return; }
      const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000);
      setTimeRemaining(`${m}m ${s}s`);
    }, 1000);
    return () => clearInterval(iv);
  }, [activeSession]);

  function handleMapClick(lat: number, lng: number) {
    if (showReportForm) {
      setReportCoords({ lat, lng });
      addToast('Pin placed on map.', 'info');
    } else if (view === 'routes' && !activeSession) {
      setSelectedDestCoords({ lat, lng });
      setDestinationInput(`${lat.toFixed(4)}, ${lng.toFixed(4)}`);
      addToast('Destination set.', 'info');
    }
  }

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    if (!reportCoords) { addToast('Tap the map to set location.', 'warning'); return; }
    try {
      const res = await api.post('/api/reports', {
        type: reportType, description: reportDesc,
        lat: reportCoords.lat, lng: reportCoords.lng, anonymous: reportAnonymous,
      });
      setReports(prev => [res.data, ...prev]);
      setShowReportForm(false); setReportDesc(''); setReportCoords(null);
      addToast('Incident reported.', 'success');
    } catch { addToast('Failed to submit.', 'error'); }
  }

  async function handleUpvote(id: string) {
    try {
      await api.post(`/api/reports/${id}/vote`, { vote_type: 'upvote' });
      setReports(prev => prev.map(r => r.id === id ? { ...r, upvotes: r.upvotes + 1 } : r));
      addToast('Voted.', 'success');
    } catch (err: any) { addToast(err.response?.data?.error || 'Failed.', 'error'); }
  }

  async function handleFlag(id: string) {
    try {
      await api.post(`/api/reports/${id}/vote`, { vote_type: 'flag' });
      setReports(prev => prev.map(r => r.id === id ? { ...r, flags: r.flags + 1 } : r));
      addToast('Flagged.', 'warning');
    } catch (err: any) { addToast(err.response?.data?.error || 'Failed.', 'error'); }
  }

  async function findSafeRoutes() {
    if (!selectedDestCoords) { addToast('Select a destination.', 'warning'); return; }
    setLoadingRoutes(true);
    try {
      const res = await api.post('/api/routes/safe', { origin: userLocation, destination: selectedDestCoords });
      const r = res.data.routes || [];
      setRoutes(r);
      if (r.length > 0) setSelectedRoute(r[0]);
    } catch { addToast('Failed to get routes.', 'error'); }
    finally { setLoadingRoutes(false); }
  }

  async function handleStartSharing() {
    if (!selectedRoute) return;
    if (selectedContactIds.length === 0) { addToast('Select at least one contact.', 'warning'); return; }
    try {
      const dest = selectedRoute.polyline[selectedRoute.polyline.length - 1];
      const res = await api.post('/api/location/share', {
        duration_minutes: shareDuration, contact_ids: selectedContactIds,
        destination: { lat: dest[0], lng: dest[1], label: destinationInput || 'Destination' },
        route_polyline: selectedRoute.polyline,
      });
      startSession({
        shareId: res.data.share_id, shareToken: res.data.share_token,
        expiresAt: res.data.expires_at,
        destinationLabel: destinationInput || 'Destination',
        polyline: selectedRoute.polyline,
      });
      addToast('Live sharing started!', 'success');
    } catch { addToast('Failed to start sharing.', 'error'); }
  }

  function handleLocationSimulated(lat: number, lng: number) {
    setUserLocation({ lat, lng });
    if (activeSession) {
      api.post('/api/location/ping', { share_id: activeSession.shareId, lat, lng, accuracy_m: 10 }).catch(() => {});
    }
  }

  const FILTER_CHIPS = [
    { key: 'all', label: 'All' },
    { key: 'harassment', label: 'Harassment' },
    { key: 'poor_lighting', label: 'Lighting' },
    { key: 'suspicious', label: 'Suspicious' },
  ];
  const filteredReports = filterType === 'all' ? reports : reports.filter((r: IncidentReport) => r.type === filterType);

  return (
    <main className="relative flex-1 w-full h-full overflow-hidden" style={{ background: 'var(--color-bg-canvas)' }}>
      {/* Full-bleed map */}
      <div className="absolute inset-0 z-0">
        <InteractiveMap
          userLocation={userLocation}
          reports={filteredReports}
          selectedRoute={selectedRoute}
          onMapClick={handleMapClick}
          onSelectReport={r => { setSelectedReport(r); setPanelOpen(true); }}
          onLocationUpdate={handleLocationSimulated}
          isSharingActive={!!activeSession}
          shareId={activeSession?.shareId}
        />
      </div>

      {/* ── Top floating bar ── */}
      <div className="absolute top-4 left-4 right-4 z-10 flex items-center gap-3 pointer-events-none">
        {/* View toggle pill */}
        <div
          className="pointer-events-auto flex rounded-full p-1 gap-1"
          style={{
            background: 'rgba(22,27,34,0.95)',
            border: '1px solid rgba(240,246,255,0.1)',
            backdropFilter: 'blur(16px)',
          }}
        >
          {(['community', 'routes'] as const).map(v => (
            <button
              key={v}
              onClick={() => { setView(v); setSelectedReport(null); if (v === 'routes') setPanelOpen(true); }}
              style={{
                padding: '6px 18px',
                borderRadius: '999px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: 600,
                transition: 'all 150ms ease',
                background: view === v ? 'var(--color-accent)' : 'transparent',
                color: view === v ? 'white' : 'var(--color-text-secondary)',
              }}
            >
              {v === 'community' ? `Community Map${reports.length > 0 ? ` · ${reports.length}` : ''}` : 'Safe Routes'}
            </button>
          ))}
        </div>

        {/* Active share pill */}
        {activeSession && (
          <div
            className="pointer-events-auto flex items-center gap-2 px-3 py-2 rounded-full"
            style={{
              background: 'rgba(22,27,34,0.95)',
              border: '1px solid var(--color-success-border)',
              backdropFilter: 'blur(16px)',
            }}
          >
            <span
              className="rounded-full animate-pulse flex-shrink-0"
              style={{ width: '6px', height: '6px', background: 'var(--color-success)', display: 'inline-block' }}
            />
            <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-success-text)' }}>
              {timeRemaining || 'Active'}
            </span>
          </div>
        )}

        {/* Near me + panel toggle */}
        <div className="pointer-events-auto ml-auto flex items-center gap-2">
          <button
            onClick={() => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(pos => setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })); }}
            className="flex items-center justify-center rounded-full"
            style={{ width: 36, height: 36, background: 'rgba(22,27,34,0.95)', border: '1px solid rgba(240,246,255,0.1)', backdropFilter: 'blur(16px)', cursor: 'pointer', color: 'var(--color-text-link)' }}
            aria-label="Center map on my location"
            title="Near me"
          >
            <Navigation style={{ width: 16, height: 16 }} />
          </button>
          <button
            onClick={() => setPanelOpen(o => !o)}
            className="flex items-center justify-center rounded-full"
            style={{ width: 36, height: 36, background: 'rgba(22,27,34,0.95)', border: '1px solid rgba(240,246,255,0.1)', backdropFilter: 'blur(16px)', cursor: 'pointer', color: 'var(--color-text-secondary)' }}
            aria-label={panelOpen ? 'Close panel' : 'Open panel'}
          >
            <Layers style={{ width: 16, height: 16 }} />
          </button>
        </div>
      </div>

      {/* ── Floating side panel (desktop) ── */}
      {panelOpen && (
        <div
          className="absolute top-16 left-4 bottom-4 hidden lg:flex flex-col z-10 animate-panel-enter"
          style={{
            width: '340px',
            background: 'rgba(22,27,34,0.97)',
            border: '1px solid rgba(240,246,255,0.1)',
            borderRadius: '16px',
            backdropFilter: 'blur(24px)',
            overflow: 'hidden',
          }}
        >
          {/* Panel header */}
          <div
            className="px-5 py-4 flex-shrink-0 flex items-start justify-between"
            style={{ borderBottom: '1px solid rgba(240,246,255,0.08)' }}
          >
            <div>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: '2px' }}>
                {view === 'community' ? 'Community Incidents' : 'Safe Route Planner'}
              </h2>
              <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                {view === 'community'
                  ? `${filteredReports.length} reports${filterType !== 'all' ? ` · ${filterType}` : ' near you'}`
                  : 'AI-scored routes for your safety'}
              </p>
            </div>
            {view === 'community' && !showReportForm && (
              <button onClick={() => { setShowReportForm(true); addToast('Tap the map to pin the location.', 'info'); }}
                style={{ padding: '5px 10px', borderRadius: 8, cursor: 'pointer', fontSize: '11px', fontWeight: 600, background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', color: 'var(--color-text-link)', display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                <Plus style={{ width: 11, height: 11 }} /> Report
              </button>
            )}
            {view === 'community' && !showReportForm && (
              <>
                {/* Filter chips */}
                <div className="flex gap-1.5 overflow-x-auto mt-3 pb-1" style={{ borderTop: '1px solid rgba(240,246,255,0.08)', paddingTop: 10 }}>
                  {FILTER_CHIPS.map(c => (
                    <button key={c.key} onClick={() => setFilterType(c.key)}
                      style={{
                        padding: '3px 10px', borderRadius: 999, border: '1px solid', cursor: 'pointer',
                        fontSize: '11px', fontWeight: 600, whiteSpace: 'nowrap', flexShrink: 0,
                        background: filterType === c.key ? 'var(--color-accent)' : 'transparent',
                        borderColor: filterType === c.key ? 'var(--color-accent)' : 'rgba(240,246,255,0.12)',
                        color: filterType === c.key ? 'white' : 'var(--color-text-tertiary)',
                      }}>{c.label}</button>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <PanelContent
              view={view}
              reports={reports}
              showReportForm={showReportForm}
              reportType={reportType}
              reportDesc={reportDesc}
              reportCoords={reportCoords}
              reportAnonymous={reportAnonymous}
              setReportType={setReportType}
              setReportDesc={setReportDesc}
              setReportAnonymous={setReportAnonymous}
              submitReport={submitReport}
              cancelReport={() => { setShowReportForm(false); setReportCoords(null); }}
              destinationInput={destinationInput}
              setDestinationInput={setDestinationInput}
              setSelectedDestCoords={setSelectedDestCoords}
              routes={routes}
              selectedRoute={selectedRoute}
              setSelectedRoute={setSelectedRoute}
              loadingRoutes={loadingRoutes}
              findSafeRoutes={findSafeRoutes}
              shareDuration={shareDuration}
              setShareDuration={setShareDuration}
              contacts={contacts}
              loadingContacts={loadingContacts}
              selectedContactIds={selectedContactIds}
              setSelectedContactIds={setSelectedContactIds}
              handleStartSharing={handleStartSharing}
              activeSession={activeSession}
              timeRemaining={timeRemaining}
              endSession={endSession}
              onUpvote={handleUpvote}
              onFlag={handleFlag}
            />
          </div>
        </div>
      )}

      {/* ── Selected incident popup (desktop) ── */}
      {selectedReport && (
        <div
          className="absolute top-16 right-4 z-20 hidden lg:block animate-slide-left"
          style={{
            width: '280px',
            background: 'rgba(22,27,34,0.97)',
            border: '1px solid rgba(240,246,255,0.1)',
            borderRadius: '14px',
            backdropFilter: 'blur(24px)',
            overflow: 'hidden',
          }}
        >
          <div className="px-4 py-3 flex items-start justify-between" style={{ borderBottom: '1px solid rgba(240,246,255,0.08)' }}>
            <div>
              <p style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                color: selectedReport.status === 'verified' ? 'var(--color-success-text)' : 'var(--color-warning-text)',
                marginBottom: '4px' }}>
                {selectedReport.status}
              </p>
              <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)', textTransform: 'capitalize' }}>
                {selectedReport.type.replace(/_/g, ' ')}
              </h3>
            </div>
            <button
              onClick={() => setSelectedReport(null)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-tertiary)', padding: '2px' }}
            >
              <X style={{ width: '16px', height: '16px' }} />
            </button>
          </div>
          <div className="px-4 py-3 space-y-3">
            <p style={{ fontSize: '12px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              {selectedReport.description || 'No description provided.'}
            </p>
            <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)' }}>
              {new Date(selectedReport.reported_at).toLocaleString()}
            </p>
            <div className="flex gap-2 pt-1">
              <button
                onClick={() => handleUpvote(selectedReport.id)}
                className="flex-1 flex items-center justify-center gap-1.5 rounded-lg transition-colors"
                style={{ padding: '7px', fontSize: '11px', fontWeight: 600, background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border-default)', color: 'var(--color-text-secondary)', cursor: 'pointer' }}
              >
                <ThumbsUp style={{ width: '12px', height: '12px', color: 'var(--color-accent)' }} />
                Upvote ({selectedReport.upvotes})
              </button>
              <button
                onClick={() => handleFlag(selectedReport.id)}
                className="flex items-center justify-center gap-1 rounded-lg"
                style={{ padding: '7px 10px', fontSize: '11px', fontWeight: 600, background: 'var(--color-bg-elevated)',
                  border: '1px solid var(--color-border-default)', color: 'var(--color-text-tertiary)', cursor: 'pointer' }}
              >
                <Flag style={{ width: '12px', height: '12px' }} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile bottom sheet ── */}
      <div
        className="lg:hidden absolute bottom-0 left-0 right-0 z-10 flex flex-col"
        style={{
          background: 'rgba(22,27,34,0.97)',
          borderTop: '1px solid rgba(240,246,255,0.08)',
          borderRadius: '20px 20px 0 0',
          backdropFilter: 'blur(24px)',
          maxHeight: '45vh',
          overflow: 'hidden',
        }}
      >
        <div className="flex justify-center pt-2 pb-1">
          <div style={{ width: '36px', height: '4px', borderRadius: '999px', background: 'rgba(240,246,255,0.15)' }} />
        </div>
        <div className="overflow-y-auto custom-scrollbar px-4 pb-4">
          <PanelContent
            view={view}
            reports={reports}
            showReportForm={showReportForm}
            reportType={reportType}
            reportDesc={reportDesc}
            reportCoords={reportCoords}
            reportAnonymous={reportAnonymous}
            setReportType={setReportType}
            setReportDesc={setReportDesc}
            setReportAnonymous={setReportAnonymous}
            submitReport={submitReport}
            cancelReport={() => { setShowReportForm(false); setReportCoords(null); }}
            destinationInput={destinationInput}
            setDestinationInput={setDestinationInput}
            setSelectedDestCoords={setSelectedDestCoords}
            routes={routes}
            selectedRoute={selectedRoute}
            setSelectedRoute={setSelectedRoute}
            loadingRoutes={loadingRoutes}
            findSafeRoutes={findSafeRoutes}
            shareDuration={shareDuration}
            setShareDuration={setShareDuration}
            contacts={contacts}
            loadingContacts={loadingContacts}
            selectedContactIds={selectedContactIds}
            setSelectedContactIds={setSelectedContactIds}
            handleStartSharing={handleStartSharing}
            activeSession={activeSession}
            timeRemaining={timeRemaining}
            endSession={endSession}
            onUpvote={handleUpvote}
            onFlag={handleFlag}
          />
        </div>
      </div>
      {/* ── Safety legend ── */}
      <div className="absolute bottom-4 right-4 z-10 hidden lg:flex flex-col gap-1.5 pointer-events-none"
        style={{ background: 'rgba(10,13,20,0.88)', border: '1px solid rgba(148,163,184,0.12)', borderRadius: 10, padding: '10px 12px', backdropFilter: 'blur(12px)' }}>
        <p style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--color-text-tertiary)', marginBottom: 2 }}>Safety Zones</p>
        {[
          { color: '#4ADE80', label: 'Safe (70–100)' },
          { color: '#FBBF24', label: 'Moderate (40–69)' },
          { color: '#F87171', label: 'Risky (0–39)' },
        ].map(({ color, label }) => (
          <div key={label} className="flex items-center gap-2">
            <div style={{ width: 10, height: 10, borderRadius: 3, background: color, flexShrink: 0 }} />
            <span style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>{label}</span>
          </div>
        ))}
      </div>
    </main>
  );
}

/* ── Panel content (shared mobile/desktop) ── */
function PanelContent({
  view, reports, showReportForm, reportType, reportDesc, reportCoords, reportAnonymous,
  setReportType, setReportDesc, setReportAnonymous, submitReport, cancelReport,
  destinationInput, setDestinationInput, setSelectedDestCoords, routes, selectedRoute,
  setSelectedRoute, loadingRoutes, findSafeRoutes, shareDuration, setShareDuration,
  contacts, loadingContacts, selectedContactIds, setSelectedContactIds,
  handleStartSharing, activeSession, timeRemaining, endSession, onUpvote, onFlag,
}: any) {
  if (view === 'community' && showReportForm) {
    return (
      <form onSubmit={submitReport} className="p-4 space-y-3 animate-fade-in">
        <div>
          <label className="label">Incident Type</label>
          <select
            value={reportType}
            onChange={e => setReportType(e.target.value)}
            className="input"
            style={{ height: '40px' }}
          >
            <option value="harassment">Harassment / Catcalling</option>
            <option value="poor_lighting">Poor Lighting</option>
            <option value="suspicious">Suspicious Activity</option>
            <option value="other">Other Concern</option>
          </select>
        </div>
        <div>
          <label className="label">Description</label>
          <textarea
            value={reportDesc}
            onChange={e => setReportDesc(e.target.value)}
            rows={3}
            placeholder="Describe the incident…"
            required
            style={{
              width: '100%', padding: '8px 12px', resize: 'none',
              background: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border-default)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--color-text-primary)',
              fontSize: 'var(--text-sm-size)',
              outline: 'none',
            }}
          />
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg"
          style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Submit Anonymously</span>
          <button
            type="button"
            role="switch"
            aria-checked={reportAnonymous}
            onClick={() => setReportAnonymous(!reportAnonymous)}
            className={`toggle ${reportAnonymous ? 'on' : ''}`}
            style={{ cursor: 'pointer' }}
          />
        </div>
        <div
          className="flex items-center gap-2 p-3 rounded-lg"
          style={{
            background: reportCoords ? 'var(--color-success-surface)' : 'var(--color-warning-surface)',
            border: `1px solid ${reportCoords ? 'var(--color-success-border)' : 'var(--color-warning-border)'}`,
          }}
        >
          {reportCoords
            ? <><CheckCircle style={{ width: '14px', height: '14px', color: 'var(--color-success-text)', flexShrink: 0 }} />
                <p style={{ fontSize: '11px', color: 'var(--color-success-text)' }}>
                  Pin set: {reportCoords.lat.toFixed(4)}, {reportCoords.lng.toFixed(4)}
                </p></>
            : <><AlertTriangle style={{ width: '14px', height: '14px', color: 'var(--color-warning-text)', flexShrink: 0 }} />
                <p style={{ fontSize: '11px', color: 'var(--color-warning-text)' }}>Tap the map to place pin</p></>
          }
        </div>
        <div className="flex gap-2 pt-1">
          <button type="button" onClick={cancelReport}
            className="btn-ghost btn-sm flex-1">Cancel</button>
          <button type="submit" className="btn-primary btn-sm" style={{ flex: 2 }}>Submit Report</button>
        </div>
      </form>
    );
  }

  if (view === 'community') {
    return (
      <div className="p-4 space-y-2 animate-fade-in">
        {reports.length === 0 ? (
          <div className="text-center py-12">
            <ShieldAlert style={{ width: '32px', height: '32px', color: 'var(--color-text-tertiary)', margin: '0 auto 8px' }} />
            <p style={{ fontSize: '13px', color: 'var(--color-text-tertiary)' }}>No incidents reported nearby.</p>
          </div>
        ) : reports.slice(0, 15).map((r: IncidentReport) => {
          const isVerified = r.status === 'verified';
          return (
            <div
              key={r.id}
              className="flex items-start gap-3 p-3 rounded-xl cursor-pointer transition-colors"
              style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}
              onClick={() => {}}
            >
              <div
                className="feature-icon flex-shrink-0"
                style={{
                  width: '32px', height: '32px', borderRadius: '8px',
                  background: isVerified ? 'var(--color-success-surface)' : 'var(--color-warning-surface)',
                  color: isVerified ? 'var(--color-success-text)' : 'var(--color-warning-text)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <AlertCircle style={{ width: '14px', height: '14px' }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <p style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-primary)', textTransform: 'capitalize' }}>
                    {r.type.replace(/_/g, ' ')}
                  </p>
                  {isVerified && (
                    <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase',
                      background: 'var(--color-success-surface)', color: 'var(--color-success-text)',
                      padding: '1px 5px', borderRadius: '4px', border: '1px solid var(--color-success-border)' }}>
                      Verified
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', lineHeight: 1.4 }} className="line-clamp-2">
                  {r.description || 'No description'}
                </p>
                <div className="flex items-center gap-3 mt-1.5">
                  <button
                    onClick={e => { e.stopPropagation(); onUpvote(r.id); }}
                    style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                  >
                    <ThumbsUp style={{ width: '10px', height: '10px' }} /> {r.upvotes}
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); onFlag(r.id); }}
                    style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '3px' }}
                  >
                    <Flag style={{ width: '10px', height: '10px' }} /> {r.flags}
                  </button>
                  <span style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginLeft: 'auto' }}>
                    {new Date(r.reported_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Routes view
  if (activeSession) {
    return (
      <div className="p-4 animate-fade-in">
        <div
          className="p-4 rounded-xl space-y-3"
          style={{ background: 'var(--color-success-surface)', border: '2px solid var(--color-success-border)' }}
        >
          <div className="flex items-center gap-2">
            <span className="rounded-full animate-pulse" style={{ width: '8px', height: '8px', background: 'var(--color-success)', display: 'inline-block' }} />
            <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-success-text)' }}>Live Sharing Active</h3>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Destination</span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-text-primary)' }}>{activeSession.destinationLabel}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)' }}>Time remaining</span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: 'var(--color-success-text)' }}>
                {timeRemaining || '--:--'}
              </span>
            </div>
          </div>
          <div style={{ background: 'var(--color-bg-elevated)', padding: '8px 10px', borderRadius: '6px' }}>
            <p style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase', color: 'var(--color-text-tertiary)', marginBottom: '3px' }}>Tracking link</p>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--color-text-link)', wordBreak: 'break-all', userSelect: 'all' }}>
              {`${window.location.origin}/track/${activeSession.shareToken}`}
            </p>
          </div>
          <button
            onClick={endSession}
            className="btn-danger btn-sm w-full"
          >End Session</button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      {/* Destination picker */}
      <div className="space-y-2">
        <label className="label">Start</label>
        <div className="flex items-center gap-2 px-3 rounded-lg" style={{ height: '38px', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
          <Navigation style={{ width: '14px', height: '14px', color: 'var(--color-accent)', flexShrink: 0 }} />
          <span style={{ fontSize: '12px', color: 'var(--color-text-secondary)' }}>Current Location</span>
        </div>
        <label className="label">Destination</label>
        <select
          value={destinationInput}
          onChange={e => {
            const val = e.target.value;
            setDestinationInput(val);
            if (val === 'custom') { setSelectedDestCoords(null); addToast('Tap map to set destination.', 'info'); }
            else {
              const p = PLACES.find(pl => pl.name === val);
              if (p) setSelectedDestCoords({ lat: p.lat, lng: p.lng });
            }
          }}
          className="input"
          style={{ height: '40px' }}
        >
          <option value="">-- Choose destination --</option>
          {PLACES.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
          <option value="custom">Pick on map…</option>
        </select>
        <button
          type="button"
          onClick={findSafeRoutes}
          disabled={loadingRoutes || !destinationInput}
          className="btn-primary w-full"
          style={{ height: '40px', width: '100%' }}
        >
          {loadingRoutes ? (
            <span className="animate-spin" style={{ width: '14px', height: '14px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', display: 'inline-block' }} />
          ) : (
            <><Route style={{ width: '14px', height: '14px' }} /> Find Safe Routes</>
          )}
        </button>
      </div>

      {/* Route results */}
      {routes.length > 0 && (
        <div className="space-y-2">
          <p className="section-title">Suggested Routes</p>
          {routes.map((route: Route) => {
            const s = safetyLabel(route.safety_score);
            const isSelected = selectedRoute?.route_id === route.route_id;
            return (
              <div
                key={route.route_id}
                onClick={() => setSelectedRoute(route)}
                className="p-3 rounded-xl cursor-pointer transition-all"
                style={{
                  background: isSelected ? 'var(--color-accent-surface)' : 'var(--color-bg-elevated)',
                  border: `1px solid ${isSelected ? 'var(--color-accent-border)' : 'var(--color-border-default)'}`,
                }}
              >
                <div className="flex items-center justify-between mb-1">
                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--color-text-primary)' }}>{route.label}</span>
                  <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase',
                    background: s.bg, color: s.color, border: `1px solid ${s.border}`,
                    padding: '1px 6px', borderRadius: '4px' }}>
                    {s.label} {route.safety_score}
                  </span>
                </div>
                <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                  {(route.distance_m / 1000).toFixed(1)} km · {Math.round(route.duration_s / 60)} min walk
                </p>
              </div>
            );
          })}

          {selectedRoute && (
            <div className="pt-2 mt-2 space-y-3 animate-fade-in" style={{ borderTop: '1px solid var(--color-border-default)' }}>
              <p className="section-title">Share Live Journey</p>
              <div className="flex gap-2">
                {[15, 30, 60].map(m => (
                  <button key={m} type="button" onClick={() => setShareDuration(m)}
                    className="flex-1 font-medium"
                    style={{
                      height: '32px', borderRadius: '6px', border: '1px solid', cursor: 'pointer',
                      fontSize: '11px', fontWeight: 600,
                      background: shareDuration === m ? 'var(--color-accent)' : 'var(--color-bg-elevated)',
                      borderColor: shareDuration === m ? 'var(--color-accent)' : 'var(--color-border-default)',
                      color: shareDuration === m ? 'white' : 'var(--color-text-secondary)',
                    }}>{m} min</button>
                ))}
              </div>
              <div>
                <p className="label">Notify Contacts</p>
                {loadingContacts ? (
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>Loading...</p>
                ) : contacts.length === 0 ? (
                  <p style={{ fontSize: '11px', color: 'var(--color-danger-text)' }}>No contacts saved.</p>
                ) : (
                  <div className="space-y-1.5 max-h-28 overflow-y-auto custom-scrollbar">
                    {contacts.map((c: any) => (
                      <label key={c.id} className="flex items-center gap-2 p-2 rounded-lg cursor-pointer"
                        style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
                        <input
                          type="checkbox"
                          checked={selectedContactIds.includes(c.id)}
                          onChange={e => {
                            if (e.target.checked) setSelectedContactIds((prev: string[]) => [...prev, c.id]);
                            else setSelectedContactIds((prev: string[]) => prev.filter((id: string) => id !== c.id));
                          }}
                          style={{ accentColor: 'var(--color-accent)' }}
                        />
                        <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--color-text-primary)' }}>{c.name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleStartSharing}
                disabled={selectedContactIds.length === 0}
                className="btn-safe w-full"
                style={{ height: '42px', width: '100%' }}
              >
                <Navigation style={{ width: '14px', height: '14px' }} /> Start Safe Route
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
