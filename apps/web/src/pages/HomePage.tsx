import { useEffect, useState } from 'react';
import { Shield, MapPin, Users, Phone, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../store/auth.store';
import { useSosStore } from '../store/sos.store';
import SosButton from '../components/sos/SosButton';
import ActiveSosBanner from '../components/sos/ActiveSosBanner';
import QuickActions from '../components/QuickActions';

export default function HomePage() {
  const user = useAuthStore(s => s.user);
  const sosPhase = useSosStore(s => s.phase);
  const [greeting, setGreeting] = useState('');

  useEffect(() => {
    const h = new Date().getHours();
    if (h < 12) setGreeting('Good morning');
    else if (h < 17) setGreeting('Good afternoon');
    else setGreeting('Good evening');
  }, []);

  return (
    <main className="flex-1 pb-24 overflow-y-auto">
      {/* Header */}
      <div className="px-6 pt-12 pb-6">
        <p className="text-slate-400 text-sm">{greeting}</p>
        <h2 className="text-2xl font-bold text-white mt-1">
          {user?.display_name?.split(' ')[0] ?? 'Stay safe'} 👋
        </h2>
      </div>

      {/* Active SOS banner */}
      {sosPhase === 'active' && <ActiveSosBanner />}

      {/* SOS Button — center stage */}
      <div className="flex flex-col items-center py-8 px-6">
        <p className="text-slate-400 text-sm mb-6 text-center">
          Tap the button below in an emergency
        </p>
        <SosButton />
        <p className="text-slate-500 text-xs mt-4 text-center">
          Hold for 5 seconds · Auto-sends to your contacts
        </p>
      </div>

      {/* Quick Actions */}
      <QuickActions />

      {/* Safety Status Card */}
      <div className="mx-6 mt-4">
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="bg-safe-600/20 p-2 rounded-lg">
              <Shield className="w-5 h-5 text-safe-500" aria-hidden="true" />
            </div>
            <div>
              <p className="text-white font-medium text-sm">Safety Status</p>
              <p className="text-safe-500 text-xs">All systems active</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3">
            <Link to="/contacts" className="bg-slate-700/50 rounded-xl p-3 flex flex-col gap-1 hover:bg-slate-700 transition-colors">
              <Users className="w-4 h-4 text-brand-400" />
              <span className="text-white text-sm font-medium">Contacts</span>
              <span className="text-slate-400 text-xs">Manage trusted contacts</span>
            </Link>
            <Link to="/map" className="bg-slate-700/50 rounded-xl p-3 flex flex-col gap-1 hover:bg-slate-700 transition-colors">
              <MapPin className="w-4 h-4 text-brand-400" />
              <span className="text-white text-sm font-medium">Safe Routes</span>
              <span className="text-slate-400 text-xs">Find safe paths</span>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
