import { useState, type FormEvent } from 'react';
import { Lock, Mail, UserPlus } from 'lucide-react';
import {
  registerWithEmail,
  requestPasswordReset,
  signInWithEmail,
  signInWithGoogle,
} from '../../lib/firebase';
import { SocialLogo3X } from './SocialLogo3X';

function friendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before finishing.';
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return 'Email/Password sign-in is not enabled yet in Firebase Console. Use Sign in with Google or enable Email/Password in Firebase Authentication.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters.';
    case 'auth/invalid-email':
      return 'Enter a valid email address.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export function SocialAuthPanel() {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const handleGoogle = async () => {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password);
      } else if (mode === 'register') {
        await registerWithEmail(email.trim(), password, displayName.trim());
      } else {
        await requestPasswordReset(email.trim());
        setNotice('Password reset link sent to your email if an account exists.');
      }
    } catch (err) {
      setError(friendlyAuthError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl bg-[#0B0F1E] border border-[#6366F1]/35 p-6 sm:p-10 max-w-lg mx-auto shadow-2xl shadow-blue-950/40 space-y-6">
      <div className="text-center space-y-2.5 flex flex-col items-center">
        <SocialLogo3X size={42} />
        <h3 className="font-display text-2xl font-extrabold text-white tracking-tight">
          {mode === 'login'
            ? 'Sign in to 3X SOCIAL'
            : mode === 'register'
            ? 'Create your 3X SOCIAL account'
            : 'Reset your password'}
        </h3>
        <p className="text-xs sm:text-sm text-[#94A3B8] max-w-sm">
          Share posts, photos &amp; videos, message friends in real time, create group chats, and start real voice or video calls.
        </p>
      </div>

      <button
        type="button"
        onClick={handleGoogle}
        disabled={busy}
        className="w-full py-3 px-4 rounded-xl bg-white text-[#0F172A] font-display font-bold text-sm hover:bg-slate-100 disabled:opacity-60 inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z" />
          <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.8-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z" />
          <path fill="#FBBC05" d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z" />
          <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.2 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c1-2.9 3.6-4.9 6.8-4.9z" />
        </svg>
        Continue with Google
      </button>

      <div className="flex items-center gap-3 text-[11px] text-[#64748B] uppercase tracking-wider">
        <span className="h-px flex-1 bg-white/10" />
        or with email
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {mode === 'register' && (
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Display Name</label>
            <input
              type="text"
              required
              maxLength={50}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/12 focus:border-[#38BDF8] text-sm text-white outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Email</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/12 focus:border-[#38BDF8] text-sm text-white outline-none"
            />
          </div>
        </div>

        {mode !== 'reset' && (
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1] mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-[#07090F] border border-white/12 focus:border-[#38BDF8] text-sm text-white outline-none"
              />
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}

        {notice && (
          <p className="text-xs text-[#34D399] bg-[#10B981]/10 border border-[#10B981]/30 rounded-xl px-3 py-2">
            {notice}
          </p>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#9333EA] hover:opacity-95 disabled:opacity-50 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          {mode === 'register' && <UserPlus className="w-4 h-4" />}
          {busy
            ? 'Please wait...'
            : mode === 'login'
            ? 'Sign In'
            : mode === 'register'
            ? 'Create Account'
            : 'Send Reset Link'}
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#94A3B8] pt-1">
        {mode === 'login' ? (
          <>
            <button type="button" onClick={() => { setMode('register'); setError(''); setNotice(''); }} className="hover:text-[#38BDF8] cursor-pointer">
              Need an account? Register
            </button>
            <button type="button" onClick={() => { setMode('reset'); setError(''); setNotice(''); }} className="hover:text-[#A855F7] cursor-pointer">
              Forgot password?
            </button>
          </>
        ) : (
          <button type="button" onClick={() => { setMode('login'); setError(''); setNotice(''); }} className="hover:text-[#38BDF8] cursor-pointer">
            Back to Sign In
          </button>
        )}
      </div>
    </div>
  );
}
