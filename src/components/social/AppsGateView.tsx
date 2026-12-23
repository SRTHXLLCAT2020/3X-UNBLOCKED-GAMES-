import { useEffect, useState, type FormEvent } from 'react';
import { Delete, Lock, ShieldCheck } from 'lucide-react';
import { SocialLogo3X } from './SocialLogo3X';

interface AppsGateViewProps {
  onUnlocked: (token: string) => void;
  onCancel?: () => void;
}

const KEYPAD = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'DEL'];

export function AppsGateView({ onUnlocked, onCancel }: AppsGateViewProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/apps-gate/status')
      .then((r) => r.json())
      .then((data) => {
        if (!active) return;
        setNeedsSetup(data.configured === false);
      })
      .catch(() => {
        if (!active) return;
        setNeedsSetup(false);
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const submitPasscode = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!passcode.trim() || loading) return;
    setError('');
    setLoading(true);
    try {
      const endpoint = needsSetup ? '/api/apps-gate/setup' : '/api/apps-gate/verify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.needsSetup) {
          setNeedsSetup(true);
        }
        setError(data.error || 'Incorrect password. Try again.');
        setPasscode('');
        return;
      }
      if (data.unlocked && typeof data.token === 'string') {
        onUnlocked(data.token);
      } else {
        setError('Incorrect password. Try again.');
        setPasscode('');
      }
    } catch {
      setError('Unable to reach server. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (key: string) => {
    setError('');
    if (key === 'C') {
      setPasscode('');
      return;
    }
    if (key === 'DEL') {
      setPasscode((prev) => prev.slice(0, -1));
      return;
    }
    setPasscode((prev) => (prev.length < 12 ? prev + key : prev));
  };

  return (
    <section className="max-w-md mx-auto py-8 sm:py-12">
      <div className="rounded-3xl bg-[#0B0F1E] border border-[#6366F1]/40 shadow-2xl shadow-blue-950/60 overflow-hidden">
        <div className="p-6 sm:p-8 bg-gradient-to-br from-[#0F172A] via-[#13112C] to-[#0B0F1E] space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <SocialLogo3X size={44} showWordmark={false} />
            <div className="inline-flex items-center gap-2 text-xs font-display font-bold tracking-[0.2em] uppercase text-[#38BDF8]">
              <Lock className="w-3.5 h-3.5" />
              Apps &amp; Social Media
            </div>
            <h1 className="font-display text-2xl font-extrabold text-white tracking-tight">
              {needsSetup ? 'Set Access Passcode' : 'Enter Passcode'}
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] max-w-xs">
              {checkingStatus
                ? 'Checking lock status...'
                : needsSetup
                ? 'Choose a numeric passcode (4–12 digits) to lock this category on the server.'
                : 'Enter the numeric passcode to unlock Popular Social Apps and 3X SOCIAL.'}
            </p>
          </div>

          <form onSubmit={submitPasscode} className="space-y-4">
            <div className="relative">
              <input
                type="password"
                inputMode="numeric"
                autoComplete="off"
                value={passcode}
                onChange={(e) => {
                  setError('');
                  setPasscode(e.target.value.replace(/\D/g, '').slice(0, 12));
                }}
                placeholder="••••"
                aria-label="Category passcode"
                className="w-full text-center tracking-[0.45em] font-mono text-2xl font-bold py-3.5 px-4 rounded-2xl bg-[#07090F] border border-white/15 focus:border-[#38BDF8] text-white placeholder:text-[#475569] outline-none"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-center text-xs font-semibold text-[#F87171] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-xl py-2 px-3"
              >
                {error}
              </p>
            )}

            <div className="grid grid-cols-3 gap-2.5">
              {KEYPAD.map((key) => {
                const isAction = key === 'C' || key === 'DEL';
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleKeyPress(key)}
                    disabled={loading || checkingStatus}
                    className={`h-14 sm:h-16 rounded-2xl font-display font-bold text-xl flex items-center justify-center transition-all cursor-pointer touch-manipulation select-none active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                      isAction
                        ? 'bg-white/5 hover:bg-white/12 text-[#94A3B8] hover:text-white border border-white/8 text-sm'
                        : 'bg-[#12192E] hover:bg-[#1B2545] text-white border border-white/10 hover:border-[#38BDF8]/60'
                    }`}
                    aria-label={key === 'DEL' ? 'Delete digit' : key === 'C' ? 'Clear passcode' : `Digit ${key}`}
                  >
                    {key === 'DEL' ? <Delete className="w-5 h-5" /> : key}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="submit"
                disabled={loading || checkingStatus || passcode.length === 0}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#A855F7] hover:opacity-95 disabled:opacity-40 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-opacity cursor-pointer shadow-lg shadow-indigo-950/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8]"
              >
                <ShieldCheck className="w-4 h-4" />
                {loading ? 'Checking...' : needsSetup ? 'Save & Unlock' : 'Enter'}
              </button>

              {onCancel && (
                <button
                  type="button"
                  onClick={onCancel}
                  className="w-full py-2.5 rounded-xl text-xs font-semibold text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  Back to Games
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
