/**
 * RegisterPage
 *
 * Same institutional two-panel design as LoginPage.
 * Left panel surfaces privacy commitment and what's included.
 * Form panel: 4 fields, password strength meter, error states.
 */

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  AlertTriangle, Eye, EyeOff, User, Mail, Lock,
  ArrowRight, CheckCircle, Shield,
} from 'lucide-react';
import api from '../lib/api';
import { useAuthStore } from '../store/auth.store';
import { addToast } from '../hooks/useToast';

interface RegisterForm {
  display_name: string;
  email: string;
  password: string;
  confirm_password: string;
}

const INCLUDED = [
  'Real-time SOS alerts with live GPS location',
  'AI safety assistant, available 24/7',
  'Up to 5 emergency contacts notified instantly',
  'Live location sharing via secure link',
  'Fake call overlay for unsafe situations',
  'End-to-end encrypted data storage',
];

const PRIVACY_POINTS = [
  'Your location data is never stored without your permission',
  'All communications are end-to-end encrypted',
  'Data is never sold to third parties',
  'You can delete your account and all data at any time',
];

function passwordStrength(p: string): 0 | 1 | 2 | 3 | 4 {
  if (!p) return 0;
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/[0-9]/.test(p)) score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  return score as 0 | 1 | 2 | 3 | 4;
}

const STRENGTH_LABELS = ['', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLORS = [
  '',
  'var(--color-danger)',
  'var(--color-warning)',
  'var(--color-success)',
  'var(--color-success)',
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { setAccessToken, setUser } = useAuthStore();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const { register, handleSubmit, watch, formState: { errors } } = useForm<RegisterForm>();
  const password = watch('password', '');
  const strength = passwordStrength(password);

  async function onSubmit(data: RegisterForm) {
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/register', {
        display_name: data.display_name,
        email: data.email,
        password: data.password,
      });
      setAccessToken(res.data.access_token);
      setUser(res.data.user);
      addToast('Account created. Welcome to SafeNet AI.', 'success');
      navigate('/');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-layout">

      {/* ── Brand panel ─────────────────────────────── */}
      <div className="auth-brand-panel">
        <div style={{ position: 'relative', zIndex: 1, maxWidth: '420px', width: '100%' }}>

          {/* Logo mark + wordmark */}
          <div className="flex items-center gap-3 mb-12">
            <div
              style={{
                width: '40px',
                height: '40px',
                background: 'var(--color-danger)',
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AlertTriangle className="text-white" style={{ width: '20px', height: '20px' }} strokeWidth={2} aria-hidden />
            </div>
            <div>
              <p style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1, letterSpacing: '-0.01em' }}>
                SafeNet AI
              </p>
              <p style={{ fontSize: '11px', color: 'var(--color-text-tertiary)', marginTop: '3px', lineHeight: 1 }}>
                Women's Safety Network
              </p>
            </div>
          </div>

          {/* Headline */}
          <div style={{ marginBottom: '28px' }}>
            <h1
              style={{
                fontSize: '1.875rem',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                lineHeight: 1.2,
                letterSpacing: '-0.02em',
                marginBottom: '12px',
              }}
            >
              Everything you need<br />to stay safe.
            </h1>
            <p style={{ fontSize: 'var(--text-sm-size)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              Free account. No credit card required. Ready in under a minute.
            </p>
          </div>

          {/* What's included — structured list */}
          <div style={{ marginBottom: '24px' }}>
            <p className="section-title mb-3">What's included</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {INCLUDED.map((item) => (
                <div key={item} className="flex items-center gap-3">
                  <CheckCircle
                    style={{ width: '14px', height: '14px', flexShrink: 0, color: 'var(--color-accent)' }}
                    strokeWidth={2}
                    aria-hidden
                  />
                  <p style={{ fontSize: 'var(--text-xs-size)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                    {item}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Privacy commitment — institutional tone */}
          <div
            style={{
              border: '1px solid var(--color-border-default)',
              borderRadius: 'var(--radius-md)',
              overflow: 'hidden',
            }}
          >
            <div
              className="flex items-center gap-2 px-4 py-2.5"
              style={{ borderBottom: '1px solid var(--color-border-default)', background: 'var(--color-bg-elevated)' }}
            >
              <Shield
                style={{ width: '12px', height: '12px', color: 'var(--color-text-tertiary)' }}
                strokeWidth={2}
                aria-hidden
              />
              <p style={{ fontSize: 'var(--text-xs-size)', fontWeight: 600, color: 'var(--color-text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                Privacy commitments
              </p>
            </div>
            {PRIVACY_POINTS.map((pt, i) => (
              <div
                key={i}
                className="flex items-start gap-3 px-4 py-2.5"
                style={{
                  borderBottom: i < PRIVACY_POINTS.length - 1
                    ? '1px solid var(--color-border-default)'
                    : 'none',
                }}
              >
                <span
                  style={{
                    width: '4px', height: '4px',
                    borderRadius: '50%',
                    background: 'var(--color-text-tertiary)',
                    display: 'inline-block',
                    flexShrink: 0,
                    marginTop: '6px',
                  }}
                  aria-hidden
                />
                <p style={{ fontSize: 'var(--text-xs-size)', color: 'var(--color-text-tertiary)', lineHeight: 1.5 }}>
                  {pt}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Form panel ─────────────────────────────── */}
      <div className="auth-form-panel">
        <div style={{ width: '100%', maxWidth: '340px', margin: '0 auto' }}>

          {/* Shield mark */}
          <div className="flex items-center gap-2 mb-8">
            <Shield
              style={{ width: '16px', height: '16px', color: 'var(--color-accent)' }}
              strokeWidth={2}
              aria-hidden
            />
            <span style={{ fontSize: 'var(--text-xs-size)', color: 'var(--color-text-tertiary)', fontWeight: 500 }}>
              SafeNet AI · Create account
            </span>
          </div>

          <div style={{ marginBottom: '28px' }}>
            <h2
              style={{
                fontSize: '1.375rem',
                fontWeight: 700,
                color: 'var(--color-text-primary)',
                marginBottom: '6px',
                letterSpacing: '-0.01em',
              }}
            >
              Create account
            </h2>
            <p style={{ fontSize: 'var(--text-sm-size)', color: 'var(--color-text-secondary)' }}>
              Set up your safety network in under a minute.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }} noValidate>

            {/* Full name */}
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <div style={{ position: 'relative' }}>
                <User
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', color: 'var(--color-text-tertiary)', pointerEvents: 'none' }}
                  aria-hidden
                />
                <input
                  id="name"
                  type="text"
                  autoComplete="name"
                  className={`input ${errors.display_name ? 'error' : ''}`}
                  style={{ paddingLeft: '36px' }}
                  placeholder="Your full name"
                  aria-invalid={!!errors.display_name}
                  {...register('display_name', {
                    required: 'Name is required',
                    minLength: { value: 2, message: 'Name must be at least 2 characters' },
                  })}
                />
              </div>
              {errors.display_name && (
                <p className="error-text" role="alert">
                  <AlertTriangle style={{ width: '12px', height: '12px', flexShrink: 0 }} aria-hidden />
                  {errors.display_name.message}
                </p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="label">Email address</label>
              <div style={{ position: 'relative' }}>
                <Mail
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', color: 'var(--color-text-tertiary)', pointerEvents: 'none' }}
                  aria-hidden
                />
                <input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  className={`input ${errors.email ? 'error' : ''}`}
                  style={{ paddingLeft: '36px' }}
                  placeholder="you@example.com"
                  aria-invalid={!!errors.email}
                  {...register('email', {
                    required: 'Email is required',
                    pattern: { value: /\S+@\S+\.\S+/, message: 'Enter a valid email' },
                  })}
                />
              </div>
              {errors.email && (
                <p className="error-text" role="alert">
                  <AlertTriangle style={{ width: '12px', height: '12px', flexShrink: 0 }} aria-hidden />
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="label">Password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', color: 'var(--color-text-tertiary)', pointerEvents: 'none' }}
                  aria-hidden
                />
                <input
                  id="reg-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.password ? 'error' : ''}`}
                  style={{ paddingLeft: '36px', paddingRight: '40px' }}
                  placeholder="Minimum 8 characters"
                  aria-invalid={!!errors.password}
                  {...register('password', {
                    required: 'Password is required',
                    minLength: { value: 8, message: 'Minimum 8 characters' },
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--color-text-tertiary)', display: 'flex' }}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff style={{ width: '14px', height: '14px' }} aria-hidden /> : <Eye style={{ width: '14px', height: '14px' }} aria-hidden />}
                </button>
              </div>

              {/* Strength meter */}
              {password && (
                <div style={{ marginTop: '6px' }}>
                  <div className="flex gap-1 mb-1">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1, height: '2px', borderRadius: '999px',
                          background: i <= strength ? STRENGTH_COLORS[strength] : 'var(--color-border-strong)',
                          transition: `background var(--motion-micro) var(--ease-std)`,
                        }}
                      />
                    ))}
                  </div>
                  <p style={{ fontSize: 'var(--text-2xs-size)', color: STRENGTH_COLORS[strength] || 'var(--color-text-tertiary)' }}>
                    {STRENGTH_LABELS[strength]}
                  </p>
                </div>
              )}
              {errors.password && (
                <p className="error-text" role="alert">
                  <AlertTriangle style={{ width: '12px', height: '12px', flexShrink: 0 }} aria-hidden />
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm password */}
            <div>
              <label htmlFor="confirm-password" className="label">Confirm password</label>
              <div style={{ position: 'relative' }}>
                <Lock
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', width: '14px', height: '14px', color: 'var(--color-text-tertiary)', pointerEvents: 'none' }}
                  aria-hidden
                />
                <input
                  id="confirm-password"
                  type={showConfirm ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={`input ${errors.confirm_password ? 'error' : ''}`}
                  style={{ paddingLeft: '36px', paddingRight: '40px' }}
                  placeholder="Repeat your password"
                  aria-invalid={!!errors.confirm_password}
                  {...register('confirm_password', {
                    required: 'Please confirm your password',
                    validate: v => v === password || 'Passwords do not match',
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--color-text-tertiary)', display: 'flex' }}
                  aria-label={showConfirm ? 'Hide' : 'Show'}
                >
                  {showConfirm ? <EyeOff style={{ width: '14px', height: '14px' }} aria-hidden /> : <Eye style={{ width: '14px', height: '14px' }} aria-hidden />}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="error-text" role="alert">
                  <AlertTriangle style={{ width: '12px', height: '12px', flexShrink: 0 }} aria-hidden />
                  {errors.confirm_password.message}
                </p>
              )}
            </div>

            {/* Server error */}
            {error && (
              <div
                className="flex items-start gap-2 p-3 rounded-[8px]"
                style={{ background: 'var(--color-danger-surface)', border: '1px solid var(--color-danger-border)' }}
                role="alert"
              >
                <AlertTriangle style={{ width: '14px', height: '14px', color: 'var(--color-danger-text)', flexShrink: 0, marginTop: '1px' }} aria-hidden />
                <p style={{ fontSize: 'var(--text-xs-size)', color: 'var(--color-danger-text)' }}>{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              id="register-submit-btn"
              disabled={loading}
              className="btn-primary btn-lg"
              style={{ width: '100%', marginTop: '4px' }}
              aria-busy={loading}
            >
              {loading ? (
                <>
                  <span
                    className="animate-spin"
                    style={{ width: '16px', height: '16px', borderRadius: '50%', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: 'white', display: 'inline-block' }}
                    aria-hidden
                  />
                  Creating account…
                </>
              ) : (
                <>Create account <ArrowRight style={{ width: '16px', height: '16px' }} aria-hidden /></>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1" style={{ height: '1px', background: 'var(--color-border-default)' }} />
            <span style={{ fontSize: 'var(--text-xs-size)', color: 'var(--color-text-tertiary)' }}>or</span>
            <div className="flex-1" style={{ height: '1px', background: 'var(--color-border-default)' }} />
          </div>

          <p style={{ textAlign: 'center', fontSize: 'var(--text-sm-size)', color: 'var(--color-text-secondary)' }}>
            Already have an account?{' '}
            <Link
              to="/login"
              style={{ color: 'var(--color-text-primary)', fontWeight: 600, textDecoration: 'none' }}
              onMouseEnter={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'underline')}
              onMouseLeave={e => ((e.currentTarget as HTMLAnchorElement).style.textDecoration = 'none')}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
