import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, ArrowRight, Lock, Mail, Shield, MapPin, Phone, MessageCircle, Users, CheckCircle } from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { addToast } from '../hooks/useToast';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';

interface LoginForm { email: string; password: string; }

const FEATURES = [
  { icon: Shield,        label: 'One-tap SOS emergency alert',       desc: '5-second countdown, instant GPS broadcast' },
  { icon: MapPin,        label: 'Live location sharing',             desc: 'Real-time tracking link for trusted contacts' },
  { icon: MessageCircle, label: '24/7 AI safety assistant',         desc: 'Powered by Groq LLaMA 3, always online' },
  { icon: Phone,         label: 'Fake call shield',                  desc: 'Escape uncomfortable situations instantly' },
  { icon: Users,         label: 'Emergency contact network',         desc: 'Up to 5 contacts auto-notified during SOS' },
];

const HELPLINES = [
  { num: '112', label: 'Emergency' },
  { num: '100', label: 'Police' },
  { num: '1091', label: "Women's Helpline" },
];

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAccessToken, setUser } = useAuthStore();
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>();

  async function onSubmit(data: LoginForm) {
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', data);
      setAccessToken(res.data.access_token);
      setUser(res.data.user);
      navigate('/');
    } catch (err: any) {
      addToast(err.response?.data?.error || 'Login failed. Check your credentials.', 'error');
    } finally { setLoading(false); }
  }

  return (
    <div className="auth-layout">

      {/* ── Brand panel ─────────────────── */}
      <div className="auth-brand-panel" style={{ background: 'var(--color-bg-surface)', position: 'relative', overflow: 'hidden' }}>
        {/* Subtle bg pattern */}
        <div aria-hidden style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(circle at 20% 50%, rgba(15,118,110,0.06) 0%, transparent 60%), radial-gradient(circle at 80% 20%, rgba(15,118,110,0.04) 0%, transparent 50%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1, maxWidth: 440, width: '100%' }}>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-12">
            <div style={{ width: 40, height: 40, background: 'linear-gradient(135deg, #0F766E, #0D9488)', borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, boxShadow: '0 4px 16px rgba(15,118,110,0.35)' }}>
              <Shield className="text-white" style={{ width: 20, height: 20 }} strokeWidth={2.5} />
            </div>
            <div>
              <p style={{ fontSize: '1.125rem', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1, letterSpacing: '-0.02em' }}>SafeNet AI</p>
              <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: 3 }}>Women's Safety Network</p>
            </div>
          </div>

          {/* Headline */}
          <div style={{ marginBottom: 36 }}>
            <h1 style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--color-text-primary)', lineHeight: 1.1, letterSpacing: '-0.03em', marginBottom: 14 }}>
              Your safety network,<br />always one tap away.
            </h1>
            <p style={{ fontSize: '15px', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              AI-powered personal safety for every woman. Real-time alerts, live GPS sharing, and 24/7 emergency support.
            </p>
          </div>

          {/* Feature list */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 36 }}>
            {FEATURES.map(({ icon: Icon, label, desc }) => (
              <div key={label} className="flex items-center gap-3">
                <div style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon style={{ width: 14, height: 14, color: 'var(--color-text-link)' }} strokeWidth={2} />
                </div>
                <div>
                  <p style={{ fontSize: '13px', fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.3 }}>{label}</p>
                  <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Helplines */}
          <div style={{ padding: '16px 20px', background: 'var(--color-bg-canvas)', borderRadius: 12, borderLeft: '3px solid var(--color-danger)' }}>
            <p style={{ fontSize: '10px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--color-text-tertiary)', marginBottom: 12 }}>National Helplines</p>
            <div className="flex flex-wrap gap-x-8 gap-y-3">
              {HELPLINES.map(({ num, label }) => (
                <a key={num} href={`tel:${num}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', gap: 2 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '1.25rem', fontWeight: 800, color: 'var(--color-danger-text)', lineHeight: 1 }}>{num}</span>
                  <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>{label}</span>
                </a>
              ))}
            </div>
          </div>

          {/* Trust badges */}
          <div className="flex items-center gap-5 mt-8">
            {['256-bit encrypted', 'GDPR compliant', 'Privacy-first'].map((t, i) => (
              <div key={t} className="flex items-center gap-1.5">
                <CheckCircle style={{ width: 11, height: 11, color: 'var(--color-success-text)', flexShrink: 0 }} />
                <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', fontWeight: 500 }}>{t}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Form panel ──────────────────── */}
      <div className="auth-form-panel">
        <div style={{ width: '100%', maxWidth: 340 }}>

          <div style={{ marginBottom: 32 }}>
            <h2 style={{ fontSize: '1.625rem', fontWeight: 800, color: 'var(--color-text-primary)', marginBottom: 8, letterSpacing: '-0.02em' }}>
              Welcome back
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>
              Sign in to access your safety network.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
            <Input
              id="email" type="email" label="Email address"
              autoComplete="email" placeholder="you@example.com"
              leftIcon={<Mail style={{ width: 15, height: 15 }} />}
              error={errors.email?.message}
              {...register('email', { required: 'Email is required', pattern: { value: /\S+@\S+/, message: 'Enter a valid email' } })}
            />
            <Input
              id="password" type={showPass ? 'text' : 'password'}
              label="Password" autoComplete="current-password" placeholder="Your password"
              leftIcon={<Lock style={{ width: 15, height: 15 }} />}
              rightIcon={
                <button type="button" onClick={() => setShowPass(!showPass)}
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'inherit', display: 'flex', alignItems: 'center' }}
                  aria-label={showPass ? 'Hide password' : 'Show password'}>
                  {showPass ? <EyeOff style={{ width: 15, height: 15 }} /> : <Eye style={{ width: 15, height: 15 }} />}
                </button>
              }
              error={errors.password?.message}
              {...register('password', { required: 'Password is required' })}
            />
            <Button type="submit" id="login-submit-btn" variant="primary" size="lg" isLoading={loading} className="w-full mt-1">
              Sign in <ArrowRight style={{ width: 16, height: 16 }} />
            </Button>
          </form>

          <div className="flex items-center gap-3 my-8">
            <div className="flex-1" style={{ height: 1, background: 'var(--color-border-default)' }} />
            <span style={{ fontSize: '11px', color: 'var(--color-text-tertiary)' }}>or</span>
            <div className="flex-1" style={{ height: 1, background: 'var(--color-border-default)' }} />
          </div>

          <p style={{ textAlign: 'center', fontSize: '13px', color: 'var(--color-text-secondary)' }}>
            Don't have an account?{' '}
            <Link to="/register" style={{ color: 'var(--color-text-primary)', fontWeight: 700, textDecoration: 'none' }}
              onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'underline')}
              onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'none')}>
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
