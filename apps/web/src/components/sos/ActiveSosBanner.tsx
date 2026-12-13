import { AlertTriangle } from 'lucide-react';
import { useSosStore } from '../../store/sos.store';

export default function ActiveSosBanner() {
  const { trackingUrl } = useSosStore();
  return (
    <div
      className="mx-4 mb-4 bg-danger-600 rounded-2xl p-4 flex items-center gap-3"
      role="status"
      aria-label="SOS is active"
    >
      <AlertTriangle className="w-5 h-5 text-white flex-shrink-0 animate-pulse" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-white font-bold text-sm">SOS Active</p>
        <p className="text-danger-100 text-xs truncate">
          {trackingUrl ? 'Contacts are tracking your location' : 'Waiting for connection...'}
        </p>
      </div>
    </div>
  );
}
