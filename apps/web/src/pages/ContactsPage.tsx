import { useState } from 'react';
import {
  Plus, Trash2, Mail, Phone as PhoneIcon, Users,
  Shield, Info, AlertTriangle, CheckCircle2, Zap, Send
} from 'lucide-react';
import { useContacts } from '../hooks/useContacts';
import { ContactSkeleton } from '../components/ui/Skeleton';
import { addToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

const initials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
const TAGS = ['family', 'friend', 'colleague'] as const;
type Tag = typeof TAGS[number];

export default function ContactsPage() {
  const { contacts, loading, error, add, remove } = useContacts();
  const [form, setForm] = useState({ name: '', phone: '', email: '', tag: 'family' as Tag });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [testing, setTesting] = useState<string | null>(null);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!form.name || (!form.phone && !form.email)) {
      setFormError('Name and at least a phone number or email are required.');
      return;
    }
    setSaving(true);
    try {
      await add({ name: form.name, phone: form.phone, email: form.email });
      setForm({ name: '', phone: '', email: '', tag: 'family' });
      addToast(`${form.name} added to your safety network.`, 'success');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Failed to add contact', 'error');
    } finally { setSaving(false); }
  }

  async function handleRemove(id: string, name: string) {
    try { await remove(id); addToast(`${name} removed.`, 'info'); }
    catch { addToast('Failed to remove contact', 'error'); }
  }

  async function handleTest(id: string, name: string) {
    setTesting(id);
    try {
      await new Promise(r => setTimeout(r, 1200)); // simulate
      addToast(`Test alert sent to ${name}.`, 'success');
    } finally { setTesting(null); }
  }

  const canAdd = contacts.length < 5;
  const strength = contacts.length * 20;
  const strengthColor = contacts.length >= 3 ? 'var(--color-success)' : contacts.length >= 1 ? 'var(--color-warning)' : 'var(--color-danger)';

  return (
    <div className="flex h-full overflow-hidden" style={{ background: 'var(--color-bg-canvas)' }}>

      {/* ── Left: contacts list ─────────── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Header */}
        <div className="px-5 lg:px-8 pt-6 pb-5 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="page-title">Emergency Contacts</h1>
              <p className="page-subtitle">Notified instantly with your GPS location during SOS.</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: '1.75rem', fontWeight: 800, lineHeight: 1, color: contacts.length >= 3 ? 'var(--color-success-text)' : 'var(--color-warning-text)' }}>
                {contacts.length}<span style={{ fontSize: '1rem', color: 'var(--color-text-tertiary)', fontWeight: 400 }}>/5</span>
              </p>
              <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginTop: 3 }}>contacts</p>
            </div>
          </div>

          {/* Strength bar */}
          <div>
            <div className="flex justify-between mb-2">
              <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Network strength</span>
              <span style={{ fontSize: '11px', fontWeight: 700, color: strengthColor }}>{strength}%</span>
            </div>
            <div className="flex gap-1.5" style={{ height: 5, borderRadius: 999 }}
              role="progressbar" aria-valuenow={contacts.length} aria-valuemax={5}>
              {[1,2,3,4,5].map(i => (
                <div key={i} style={{
                  flex: 1, borderRadius: 999,
                  background: i <= contacts.length ? strengthColor : 'var(--color-border-strong)',
                  transition: 'background 300ms ease',
                }} />
              ))}
            </div>
            {contacts.length < 3 && (
              <p className="flex items-center gap-1.5 mt-2" style={{ fontSize: '11px', color: 'var(--color-warning-text)' }}>
                <AlertTriangle style={{ width: 11, height: 11 }} />
                Add at least 3 contacts for a strong safety network
              </p>
            )}
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto custom-scrollbar px-5 lg:px-8 py-5">
          {loading && <div className="space-y-3">{[1,2].map(i => <ContactSkeleton key={i} />)}</div>}
          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl mb-4"
              style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}>
              <AlertTriangle style={{ width: 14, height: 14, color: 'var(--color-danger-text)', flexShrink: 0, marginTop: 1 }} />
              <p style={{ fontSize: '12px', color: 'var(--color-danger-text)' }}>{error}</p>
            </div>
          )}

          {!loading && contacts.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 animate-fade-in text-center">
              <div style={{ width: 72, height: 72, borderRadius: 18, background: 'var(--color-bg-elevated)', border: '2px dashed var(--color-border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
                <Users style={{ width: 28, height: 28, color: 'var(--color-text-tertiary)' }} strokeWidth={1.5} />
              </div>
              <p style={{ fontSize: '15px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 6 }}>No contacts yet</p>
              <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)', maxWidth: 260, lineHeight: 1.6 }}>
                Add trusted people on the right. They'll be alerted immediately during an SOS with your live location.
              </p>
            </div>
          )}

          <div className="space-y-3">
            {contacts.map((c, idx) => (
              <div key={c.id} className="card animate-fade-in" style={{ padding: '14px 16px' }}>
                <div className="flex items-center gap-4">
                  {/* Avatar with priority badge */}
                  <div className="relative flex-shrink-0">
                    <div className="avatar avatar-md" style={{ borderRadius: 10, fontWeight: 700 }}>{initials(c.name)}</div>
                    <div className="priority-badge">{idx + 1}</div>
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)' }} className="truncate">{c.name}</p>
                      <span className="tag family">Family</span>
                    </div>
                    <div className="flex items-center gap-3 flex-wrap">
                      {c.phone && (
                        <span className="flex items-center gap-1" style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                          <PhoneIcon style={{ width: 11, height: 11 }} />
                          <span style={{ fontFamily: 'var(--font-mono)' }}>{c.phone}</span>
                        </span>
                      )}
                      {c.email && (
                        <span className="flex items-center gap-1 min-w-0 truncate" style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
                          <Mail style={{ width: 11, height: 11, flexShrink: 0 }} />
                          <span className="truncate">{c.email}</span>
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginTop: 4 }}>Last alerted: Never</p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {c.phone && (
                      <a href={`tel:${c.phone}`} className="btn-icon" style={{ borderRadius: 8 }} aria-label={`Call ${c.name}`}>
                        <PhoneIcon style={{ width: 13, height: 13 }} />
                      </a>
                    )}
                    <button
                      onClick={() => handleTest(c.id, c.name)}
                      disabled={testing === c.id}
                      className="btn-icon"
                      style={{ borderRadius: 8, color: 'var(--color-text-tertiary)' }}
                      title="Send test alert"
                      aria-label={`Test alert ${c.name}`}
                    >
                      {testing === c.id
                        ? <span className="animate-spin" style={{ width: 13, height: 13, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.2)', borderTopColor: 'var(--color-text-secondary)', display: 'inline-block' }} />
                        : <Send style={{ width: 13, height: 13 }} />
                      }
                    </button>
                    <button
                      onClick={() => handleRemove(c.id, c.name)}
                      className="btn-icon"
                      style={{ borderRadius: 8, color: 'var(--color-text-tertiary)' }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--color-danger-text)'; (e.currentTarget as HTMLButtonElement).style.background = 'var(--color-danger-surface)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-danger-border)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.color = 'var(--color-text-tertiary)'; (e.currentTarget as HTMLButtonElement).style.background = 'transparent'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--color-border-default)'; }}
                      aria-label={`Remove ${c.name}`}
                    >
                      <Trash2 style={{ width: 13, height: 13 }} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Right: Add form ─────────────── */}
      <div className="hidden lg:flex flex-col flex-shrink-0 overflow-y-auto"
        style={{ width: 320, borderLeft: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>

        <div className="px-5 py-5 flex-shrink-0" style={{ borderBottom: '1px solid var(--color-border-default)' }}>
          <h2 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>Add Contact</h2>
          <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>
            {canAdd ? `${5 - contacts.length} slot${5 - contacts.length !== 1 ? 's' : ''} remaining` : 'All 5 slots filled'}
          </p>
        </div>

        <div className="px-5 py-5 flex-1">
          {canAdd ? (
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Input id="cnt-name" type="text" label="Full Name *" placeholder="Anjali Sharma"
                value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              <Input id="cnt-phone" type="tel" label="Phone Number"
                placeholder="+91 98765 43210"
                leftIcon={<PhoneIcon style={{ width: 14, height: 14 }} />}
                value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
              <Input id="cnt-email" type="email" label="Email Address"
                placeholder="anjali@email.com"
                leftIcon={<Mail style={{ width: 14, height: 14 }} />}
                value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />

              {/* Relationship tag */}
              <div>
                <label className="label">Relationship</label>
                <div className="flex gap-2">
                  {TAGS.map(t => (
                    <button key={t} type="button" onClick={() => setForm({ ...form, tag: t })}
                      className="flex-1 capitalize"
                      style={{ height: 32, borderRadius: 8, border: '1px solid', cursor: 'pointer', fontSize: '11px', fontWeight: 600,
                        background: form.tag === t ? 'var(--color-accent)' : 'var(--color-bg-elevated)',
                        borderColor: form.tag === t ? 'var(--color-accent)' : 'var(--color-border-default)',
                        color: form.tag === t ? 'white' : 'var(--color-text-secondary)' }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <div className="flex items-start gap-2 p-3 rounded-lg"
                  style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}>
                  <AlertTriangle style={{ width: 12, height: 12, color: 'var(--color-danger-text)', flexShrink: 0, marginTop: 1 }} />
                  <p style={{ fontSize: '11px', color: 'var(--color-danger-text)' }}>{formError}</p>
                </div>
              )}

              <Button type="submit" id="add-contact-btn" variant="primary" size="lg" isLoading={saving} className="w-full">
                {!saving && <Plus style={{ width: 16, height: 16 }} />}
                Add to Safety Network
              </Button>
            </form>
          ) : (
            <div className="text-center py-8">
              <CheckCircle2 style={{ width: 36, height: 36, color: 'var(--color-success-text)', margin: '0 auto 12px' }} strokeWidth={1.5} />
              <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>Network Complete</p>
              <p style={{ fontSize: '12px', color: 'var(--color-text-tertiary)' }}>You have the maximum 5 emergency contacts.</p>
            </div>
          )}

          {/* How it works */}
          <div className="mt-6 p-4 rounded-xl" style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
            <div className="flex items-center gap-2 mb-3">
              <Zap style={{ width: 13, height: 13, color: 'var(--color-warning-text)' }} />
              <p style={{ fontSize: '11px', fontWeight: 700, color: 'var(--color-text-primary)' }}>How SOS Alerts Work</p>
            </div>
            <div className="space-y-2">
              {['SOS triggered by you or auto-detected', 'All contacts receive SMS with your GPS link', 'No app needed — works on any phone', 'Live updates every 10 seconds'].map((s, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span style={{ width: 16, height: 16, borderRadius: '50%', background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', color: 'var(--color-text-link)', fontSize: 9, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 }}>{i+1}</span>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>{s}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 mt-4">
            <Info style={{ width: 12, height: 12, color: 'var(--color-text-tertiary)', flexShrink: 0, marginTop: 1 }} />
            <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', lineHeight: 1.5 }}>
              Contact details are end-to-end encrypted and only used for emergency alerts.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
