import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { useAuthStore } from './store/auth.store';
import { useLocationStore } from './store/location.store';
import { ThemeProvider } from './providers/ThemeProvider';
import { ToastContainer } from './components/ui/ToastContainer';

// Pages
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import HomePageNew from './pages/HomePageNew';
import TrackingPage from './pages/TrackingPage';
import ContactsPage from './pages/ContactsPage';
import MapPage from './pages/MapPage';
import ChatPage from './pages/ChatPage';
import SettingsPage from './pages/SettingsPage';

// Layout components
import Sidebar from './components/layout/Sidebar';
import BottomNav from './components/layout/BottomNav';
import SosOverlay from './components/sos/SosOverlay';
import FakeCallOverlay from './components/FakeCallOverlay';
import OfflineBanner from './components/OfflineBanner';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useAuthStore(s => s.accessToken);
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// Compact banner shown when timed location sharing is active
function LocationSharingBanner() {
  const { activeSession, endSession } = useLocationStore();
  if (!activeSession) return null;

  return (
    <div
      className="flex items-center gap-3 px-4 py-2 flex-shrink-0"
      style={{
        background: 'linear-gradient(90deg, rgba(34,197,94,0.08), rgba(34,197,94,0.05))',
        borderBottom: '1px solid var(--color-success-border)',
        fontSize: 'var(--text-xs-size)',
      }}
    >
      <span className="flex h-1.5 w-1.5 rounded-full animate-pulse flex-shrink-0"
        style={{ background: 'var(--color-success)' }} aria-hidden />
      <p style={{ color: 'var(--color-success-text)', fontWeight: 600, fontSize: '12px' }}>
        📍 Live location sharing active
      </p>
      <div className="flex items-center gap-3 ml-auto">
        <Link to={`/track/${activeSession.shareToken}`}
          style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-success-text)', textDecoration: 'none' }}
          onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'underline')}
          onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'none')}>
          View tracking link →
        </Link>
        <button onClick={endSession}
          style={{ padding: '2px 10px', borderRadius: 6, fontSize: '11px', fontWeight: 600, cursor: 'pointer', border: '1px solid var(--color-danger-border)', background: 'var(--color-danger-surface)', color: 'var(--color-danger-text)' }}>
          Stop
        </button>
      </div>
    </div>
  );
}

/**
 * AppLayout — responsive shell
 *
 * Desktop (≥1024px): persistent sidebar + full content area
 * Mobile/tablet (<1024px): full-width content + fixed bottom nav
 *
 * The sidebar is hidden on mobile because it consumes 232px of width on a
 * 375px screen — unacceptable for a thumb-first PWA.
 */
function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-full w-full overflow-hidden" style={{ background: 'var(--color-bg-canvas)' }}>
      {/* Sidebar — desktop only */}
      <div className="hidden lg:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Main content column */}
      <div className="flex-1 flex flex-col overflow-hidden relative min-w-0">
        <OfflineBanner />
        <LocationSharingBanner />
        {/* Page content — extra bottom padding on mobile to clear the bottom nav */}
        <div className="flex-1 overflow-hidden flex flex-col lg:pb-0 pb-[72px]">
          {children}
        </div>
        <SosOverlay />
        <FakeCallOverlay />
      </div>

      {/* Bottom nav — mobile/tablet only */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}

export default function App() {
  const { initializeSessionFromStorage } = useLocationStore();
  const token = useAuthStore(s => s.accessToken);

  useEffect(() => {
    if (token) {
      initializeSessionFromStorage();
    }
  }, [token]);

  return (
    <ThemeProvider>
      <ToastContainer />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/track/:token" element={<TrackingPage />} />

          <Route path="/" element={
            <ProtectedRoute>
              <AppLayout>
                <HomePageNew />
              </AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/map" element={
            <ProtectedRoute>
              <AppLayout>
                <MapPage />
              </AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/chat" element={
            <ProtectedRoute>
              <AppLayout>
                <ChatPage />
              </AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/contacts" element={
            <ProtectedRoute>
              <AppLayout>
                <ContactsPage />
              </AppLayout>
            </ProtectedRoute>
          } />
          <Route path="/settings" element={
            <ProtectedRoute>
              <AppLayout>
                <SettingsPage />
              </AppLayout>
            </ProtectedRoute>
          } />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  );
}
