import { Phone, MapPin, Users, MessageCircle } from 'lucide-react';
import { useSosStore } from '../store/sos.store';

export default function QuickActions() {
  const setFakeCall = useSosStore(s => s.setFakeCall);

  const actions = [
    {
      icon: <Phone className="w-6 h-6" aria-hidden="true" />,
      label: 'Fake Call',
      sublabel: 'Exit a situation',
      color: 'text-amber-400 bg-amber-400/10',
      onClick: () => setFakeCall(true),
    },
    {
      icon: <MapPin className="w-6 h-6" aria-hidden="true" />,
      label: 'Share Location',
      sublabel: 'Track with contacts',
      color: 'text-blue-400 bg-blue-400/10',
      href: '/map',
    },
    {
      icon: <MessageCircle className="w-6 h-6" aria-hidden="true" />,
      label: 'Safety Chat',
      sublabel: 'AI assistant',
      color: 'text-brand-400 bg-brand-400/10',
      href: '/chat',
    },
    {
      icon: <Users className="w-6 h-6" aria-hidden="true" />,
      label: 'Contacts',
      sublabel: 'Manage network',
      color: 'text-green-400 bg-green-400/10',
      href: '/contacts',
    },
  ];

  return (
    <section className="px-6 mt-2" aria-label="Quick actions">
      <h3 className="text-slate-400 text-xs font-semibold uppercase tracking-wider mb-3">
        Quick Actions
      </h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map((action) => {
          const inner = (
            <>
              <div className={`p-2 rounded-xl w-fit ${action.color}`}>{action.icon}</div>
              <p className="text-white font-semibold text-sm mt-2">{action.label}</p>
              <p className="text-slate-400 text-xs">{action.sublabel}</p>
            </>
          );

          if (action.href) {
            return (
              <a
                key={action.label}
                href={action.href}
                className="card flex flex-col p-4 hover:bg-slate-700 transition-colors active:scale-95"
                aria-label={action.label}
              >
                {inner}
              </a>
            );
          }

          return (
            <button
              key={action.label}
              onClick={action.onClick}
              className="card flex flex-col p-4 text-left hover:bg-slate-700 transition-colors active:scale-95"
              aria-label={action.label}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </section>
  );
}
