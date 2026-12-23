import { useEffect, useState } from 'react';
import { X, Lock, Mail, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Logo3X } from './Logo3X';

export function AuthModal() {
  const { authModalOpen, authModalTab, closeAuthModal, signUp, logIn } = useAuth();
  const [tab, setTab] = useState<'login' | 'signup'>(authModalTab);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setTab(authModalTab);
    setError('');
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res =
        tab === 'signup'
          ? await signUp({ username, email, password })
          : await logIn({ identifier: email, password });
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        setUsername('');
        setEmail('');
        setPassword('');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#0F1320] border border-white/12 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <Logo3X size={30} />
          <button
            type="button"
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <h2 className="font-display text-2xl font-extrabold text-white">
          {tab === 'login' ? 'Welcome back' : 'Create your 3X profile'}
        </h2>
        <p className="mt-1 text-sm text-[#94A3B8]">
          {tab === 'login'
            ? 'Log in to access your saved favorites and high scores.'
            : 'Save favorite games, track personal bests, and climb leaderboards.'}
        </p>

        {/* Segmented tab switcher */}
        <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#07090F] border border-white/8">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'login' ? 'bg-[#161C2E] text-white shadow-sm' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => { setTab('signup'); setError(''); }}
            className={`py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              tab === 'signup' ? 'bg-[#161C2E] text-white shadow-sm' : 'text-[#94A3B8] hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={submit} className="mt-5 space-y-4">
          {tab === 'signup' && (
            <label className="block">
              <span className="text-xs font-medium text-[#CBD5E1]">Gamer Tag</span>
              <div className="relative mt-1.5">
                <UserIcon className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="ShadowApex"
                  maxLength={20}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#07090F] border border-white/12 text-white text-sm placeholder:text-[#475569] focus:border-[#38BDF8] outline-none"
                />
              </div>
            </label>
          )}

          <label className="block">
            <span className="text-xs font-medium text-[#CBD5E1]">
              {tab === 'signup' ? 'Email Address' : 'Email or Gamer Tag'}
            </span>
            <div className="relative mt-1.5">
              <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={tab === 'signup' ? 'email' : 'text'}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={tab === 'signup' ? 'player@example.com' : 'Email or username'}
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#07090F] border border-white/12 text-white text-sm placeholder:text-[#475569] focus:border-[#38BDF8] outline-none"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#CBD5E1]">Password</span>
            <div className="relative mt-1.5">
              <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#07090F] border border-white/12 text-white text-sm placeholder:text-[#475569] focus:border-[#38BDF8] outline-none"
              />
            </div>
          </label>

          {error && (
            <p className="text-xs text-[#FCA5A5] bg-[#EF4444]/12 border border-[#EF4444]/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold text-sm hover:opacity-95 disabled:opacity-60 transition-opacity cursor-pointer"
          >
            {busy ? 'Please wait...' : tab === 'login' ? 'Log In' : 'Create Account'}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-[#64748B]">
          Profiles and scores are stored securely in your browser.
        </p>
      </div>
    </div>
  );
}
