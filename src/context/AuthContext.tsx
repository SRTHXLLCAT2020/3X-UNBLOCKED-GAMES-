import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { getFavorites, getRecentlyPlayed, getAllCustomScores } from '../utils/storage';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  avatarColor: string;
  bio: string;
  createdAt: string;
  favorites: string[];
  recent: string[];
  highScores: Record<string, number>;
  gamesPlayedCount: number;
}

interface AuthContextValue {
  user: UserProfile | null;
  usersCount: number;
  signUp: (params: { username: string; email: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logIn: (params: { identifier: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logOut: () => void;
  updateProfile: (patch: Partial<Pick<UserProfile, 'username' | 'bio' | 'avatarColor'>>) => { ok: boolean; error?: string };
  syncFavorite: (gameId: string, favorites: string[]) => void;
  syncRecent: (recent: string[]) => void;
  recordUserHighScore: (gameId: string, score: number) => void;
  authModalOpen: boolean;
  authModalTab: 'login' | 'signup';
  openAuthModal: (tab?: 'login' | 'signup') => void;
  closeAuthModal: () => void;
}

const USERS_KEY = '3x_games_users_v1';
const SESSION_KEY = '3x_games_active_session_v1';

const AVATAR_COLORS = ['#38BDF8', '#3B82F6', '#8B5CF6', '#A855F7', '#EF4444', '#EC4899', '#10B981'];

const AuthContext = createContext<AuthContextValue | null>(null);

async function hashPassword(password: string, salt: string): Promise<string> {
  try {
    const encoder = new TextEncoder();
    const data = encoder.encode(`${salt}::3x-arcade::${password}`);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const bytes = Array.from(new Uint8Array(hashBuffer));
    return bytes.map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    // Fallback deterministic hash for non-HTTPS contexts
    let h = 5381;
    const raw = `${salt}:${password}`;
    for (let i = 0; i < raw.length; i++) {
      h = (h * 33) ^ raw.charCodeAt(i);
    }
    return `fb_${(h >>> 0).toString(16)}`;
  }
}

function readUsers(): UserProfile[] {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as UserProfile[];
  } catch {
    return [];
  }
}

function writeUsers(users: UserProfile[]) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // Ignore storage quota issues
  }
}

function collectCurrentLocalHighScores(): Record<string, number> {
  const all = getAllCustomScores();
  const map: Record<string, number> = {};
  for (const [gameId, entries] of Object.entries(all)) {
    if (entries.length > 0) {
      map[gameId] = Math.max(...entries.map((e) => e.score));
    }
  }
  return map;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<UserProfile[]>(() => readUsers());
  const [sessionId, setSessionId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SESSION_KEY);
    } catch {
      return null;
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'signup'>('login');

  const user = sessionId ? users.find((u) => u.id === sessionId) || null : null;

  useEffect(() => {
    writeUsers(users);
  }, [users]);

  const persistSession = (id: string | null) => {
    setSessionId(id);
    try {
      if (id) localStorage.setItem(SESSION_KEY, id);
      else localStorage.removeItem(SESSION_KEY);
    } catch {
      // Ignore
    }
  };

  const signUp: AuthContextValue['signUp'] = async ({ username, email, password }) => {
    const cleanName = username.trim().slice(0, 20);
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 2) return { ok: false, error: 'Username must be at least 2 characters.' };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return { ok: false, error: 'Enter a valid email address.' };
    if (password.length < 6) return { ok: false, error: 'Password must be at least 6 characters.' };

    const exists = users.some(
      (u) => u.email.toLowerCase() === cleanEmail || u.username.toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) return { ok: false, error: 'An account with that email or username already exists.' };

    const salt = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const digest = await hashPassword(password, salt);

    const profile: UserProfile = {
      id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      username: cleanName,
      email: cleanEmail,
      passwordHash: `${salt}$${digest}`,
      avatarColor: AVATAR_COLORS[users.length % AVATAR_COLORS.length],
      bio: 'Arcade challenger on 3X Unblocked Games.',
      createdAt: new Date().toISOString().slice(0, 10),
      favorites: getFavorites(),
      recent: getRecentlyPlayed(),
      highScores: collectCurrentLocalHighScores(),
      gamesPlayedCount: getRecentlyPlayed().length,
    };

    setUsers((prev) => [...prev, profile]);
    persistSession(profile.id);
    setAuthModalOpen(false);
    return { ok: true };
  };

  const logIn: AuthContextValue['logIn'] = async ({ identifier, password }) => {
    const needle = identifier.trim().toLowerCase();
    if (!needle || !password) return { ok: false, error: 'Enter your email/username and password.' };

    const found = users.find(
      (u) => u.email.toLowerCase() === needle || u.username.toLowerCase() === needle
    );
    if (!found) return { ok: false, error: 'No account found with that email or username.' };

    const [salt, expected] = found.passwordHash.split('$');
    const candidate = await hashPassword(password, salt || '');
    if (candidate !== expected) return { ok: false, error: 'Incorrect password. Please try again.' };

    persistSession(found.id);
    setAuthModalOpen(false);
    return { ok: true };
  };

  const logOut = () => {
    persistSession(null);
  };

  const updateProfile: AuthContextValue['updateProfile'] = (patch) => {
    if (!user) return { ok: false, error: 'Not logged in.' };
    const nextName = patch.username?.trim().slice(0, 20);
    if (nextName !== undefined && nextName.length < 2) {
      return { ok: false, error: 'Username must be at least 2 characters.' };
    }
    if (
      nextName &&
      users.some((u) => u.id !== user.id && u.username.toLowerCase() === nextName.toLowerCase())
    ) {
      return { ok: false, error: 'That username is already taken.' };
    }
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? {
              ...u,
              username: nextName ?? u.username,
              bio: patch.bio !== undefined ? patch.bio.slice(0, 120) : u.bio,
              avatarColor: patch.avatarColor ?? u.avatarColor,
            }
          : u
      )
    );
    return { ok: true };
  };

  const syncFavorite = (_gameId: string, favorites: string[]) => {
    if (!user) return;
    setUsers((prev) => prev.map((u) => (u.id === user.id ? { ...u, favorites } : u)));
  };

  const syncRecent = (recent: string[]) => {
    if (!user) return;
    setUsers((prev) =>
      prev.map((u) =>
        u.id === user.id
          ? { ...u, recent, gamesPlayedCount: Math.max(u.gamesPlayedCount + 1, recent.length) }
          : u
      )
    );
  };

  const recordUserHighScore = (gameId: string, score: number) => {
    if (!user || !Number.isFinite(score) || score <= 0) return;
    const rounded = Math.round(score);
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id !== user.id) return u;
        const curBest = u.highScores[gameId] || 0;
        if (rounded <= curBest) return u;
        return {
          ...u,
          highScores: { ...u.highScores, [gameId]: rounded },
        };
      })
    );
  };

  const openAuthModal = (tab: 'login' | 'signup' = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  };

  const closeAuthModal = () => setAuthModalOpen(false);

  return (
    <AuthContext.Provider
      value={{
        user,
        usersCount: users.length,
        signUp,
        logIn,
        logOut,
        updateProfile,
        syncFavorite,
        syncRecent,
        recordUserHighScore,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
