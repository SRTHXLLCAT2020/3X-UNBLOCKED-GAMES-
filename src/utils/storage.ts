import type { GameDefinition, LeaderboardEntry, UserRating } from '../types';
import { GAMES } from '../data/games';

const KEYS = {
  favorites: '3x_games_favorites_v1',
  recent: '3x_games_recent_v1',
  ratings: '3x_games_ratings_v1',
  scores: '3x_games_leaderboards_v1',
  playerName: '3x_games_player_v1',
  sound: '3x_games_sound_v1',
};

const RIVAL_HANDLES = [
  'NightVortex',
  'KairoX',
  'AeroPulse',
  'ZeroLatency',
  'CrimsonApex',
  'Veloce99',
  'HexNova',
  'BlazeDraft',
  'PhantomDrift',
  'OrbitStrike',
  'TurboMiko',
  'EchoShard',
];

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or restricted mode
  }
}

export function getFavorites(): string[] {
  return safeRead<string[]>(KEYS.favorites, ['slope', 'retro-bowl', '3x-neon-vortex']);
}

export function toggleFavorite(gameId: string): string[] {
  const current = getFavorites();
  const next = current.includes(gameId)
    ? current.filter((id) => id !== gameId)
    : [gameId, ...current];
  safeWrite(KEYS.favorites, next);
  return next;
}

export function getRecentlyPlayed(): string[] {
  return safeRead<string[]>(KEYS.recent, []);
}

export function recordRecentlyPlayed(gameId: string): string[] {
  const current = getRecentlyPlayed().filter((id) => id !== gameId);
  const next = [gameId, ...current].slice(0, 16);
  safeWrite(KEYS.recent, next);
  return next;
}

export function getUserRatings(): Record<string, UserRating> {
  return safeRead<Record<string, UserRating>>(KEYS.ratings, {});
}

export function saveUserRating(gameId: string, stars: number): Record<string, UserRating> {
  const ratings = getUserRatings();
  ratings[gameId] = { stars, updatedAt: new Date().toISOString() };
  safeWrite(KEYS.ratings, ratings);
  return { ...ratings };
}

export function getDisplayRating(game: GameDefinition, userRatings: Record<string, UserRating>) {
  const ur = userRatings[game.id];
  if (!ur) {
    return { avg: game.baseRating, count: game.baseRatingsCount };
  }
  const count = game.baseRatingsCount + 1;
  const avg = (game.baseRating * game.baseRatingsCount + ur.stars) / count;
  return { avg: Math.round(avg * 10) / 10, count };
}

export function getPlayerName(): string {
  return safeRead<string>(KEYS.playerName, 'Player_3X');
}

export function savePlayerName(name: string): string {
  const clean = name.trim().slice(0, 20) || 'Player_3X';
  safeWrite(KEYS.playerName, clean);
  return clean;
}

export function getSoundEnabled(): boolean {
  return safeRead<boolean>(KEYS.sound, true);
}

export function saveSoundEnabled(enabled: boolean) {
  safeWrite(KEYS.sound, enabled);
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildSeededBoard(game: GameDefinition): LeaderboardEntry[] {
  const seed = hashSeed(game.id);
  const factors = [1.0, 0.86, 0.74, 0.61, 0.49];
  return factors.map((factor, idx) => {
    const rival = RIVAL_HANDLES[(seed + idx * 3) % RIVAL_HANDLES.length];
    const score = Math.max(1, Math.round(game.highScoreSeed * factor));
    return {
      id: `seed-${game.id}-${idx}`,
      player: rival,
      score,
      gameId: game.id,
      date: `2026-12-${String(22 - idx).padStart(2, '0')}`,
      isUser: false,
    };
  });
}

export function getAllCustomScores(): Record<string, LeaderboardEntry[]> {
  return safeRead<Record<string, LeaderboardEntry[]>>(KEYS.scores, {});
}

export function getLeaderboard(gameId: string): LeaderboardEntry[] {
  const game = GAMES.find((g) => g.id === gameId);
  if (!game) return [];
  const custom = getAllCustomScores()[gameId] || [];
  const seeded = buildSeededBoard(game);
  const merged = [...custom, ...seeded];
  merged.sort((a, b) => b.score - a.score);
  return merged.slice(0, 10);
}

export function getUserBestScore(gameId: string): number {
  const custom = getAllCustomScores()[gameId] || [];
  if (custom.length === 0) return 0;
  return Math.max(...custom.map((e) => e.score));
}

export function submitScore(gameId: string, score: number, player?: string): LeaderboardEntry[] {
  if (!Number.isFinite(score) || score <= 0) return getLeaderboard(gameId);
  const all = getAllCustomScores();
  const list = all[gameId] || [];
  const entry: LeaderboardEntry = {
    id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    player: (player || getPlayerName()).trim().slice(0, 20) || 'Player_3X',
    score: Math.round(score),
    gameId,
    date: new Date().toISOString().slice(0, 10),
    isUser: true,
  };
  const updated = [...list, entry].sort((a, b) => b.score - a.score).slice(0, 10);
  all[gameId] = updated;
  safeWrite(KEYS.scores, all);
  return getLeaderboard(gameId);
}

export function getGlobalTopPlayers(): { player: string; totalPoints: number; gamesPlayed: number; bestGame: string }[] {
  const map = new Map<string, { total: number; games: Set<string>; topGame: string; topScore: number }>();
  for (const game of GAMES) {
    const board = getLeaderboard(game.id);
    board.forEach((entry, idx) => {
      const rankPts = Math.max(20, 200 - idx * 20) + (entry.isUser ? 50 : 0);
      const cur = map.get(entry.player) || { total: 0, games: new Set(), topGame: game.title, topScore: 0 };
      cur.total += rankPts;
      cur.games.add(game.id);
      if (rankPts > cur.topScore) {
        cur.topScore = rankPts;
        cur.topGame = game.title;
      }
      map.set(entry.player, cur);
    });
  }
  return Array.from(map.entries())
    .map(([player, data]) => ({
      player,
      totalPoints: data.total,
      gamesPlayed: data.games.size,
      bestGame: data.topGame,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .slice(0, 12);
}

export function formatPlays(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}
