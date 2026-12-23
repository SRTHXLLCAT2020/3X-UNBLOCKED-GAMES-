import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Gamepad2,
  Heart,
  Lock,
  Play,
  Search,
  ShieldAlert,
  Shuffle,
  Sparkles,
  TrendingUp,
  User as UserIcon,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { GameCategory, GameDefinition } from './types';
import { CATEGORIES, CATEGORY_COUNTS, GAMES, GAME_BY_ID, HERO_BANNER_IMAGE, SUBGENRES_BY_CATEGORY } from './data/games';
import {
  getAllCustomScores,
  getDisplayRating,
  getFavorites,
  getLeaderboard,
  getRecentlyPlayed,
  getSoundEnabled,
  getUserRatings,
  recordRecentlyPlayed,
  saveSoundEnabled,
  saveUserRating,
  submitScore,
  toggleFavorite,
} from './utils/storage';
import { sound } from './utils/sound';
import { useGamepad } from './hooks/useGamepad';
import { useAuth } from './context/AuthContext';
import { Logo3X } from './components/Logo3X';
import { GameCard } from './components/GameCard';
import { GameDetailPage } from './components/GameDetailPage';
import { ProfileView } from './components/ProfileView';
import { LeaderboardView } from './components/LeaderboardView';
import { AuthModal } from './components/AuthModal';
import { GameThumbnail } from './components/GameThumbnail';
import { SocialHub } from './components/social/SocialHub';

type ActiveRoute = 'home' | 'originals' | 'leaderboards' | 'saved' | 'profile' | 'game' | 'apps';

export default function App() {
  const { user, openAuthModal, syncFavorite, syncRecent, recordUserHighScore } = useAuth();
  const gamepadState = useGamepad();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [route, setRoute] = useState<ActiveRoute>('home');
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<GameCategory | 'all' | 'originals'>('all');
  const [selectedSubgenre, setSelectedSubgenre] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());
  const [recent, setRecent] = useState<string[]>(() => getRecentlyPlayed());
  const [userRatings, setUserRatings] = useState(() => getUserRatings());
  const [soundEnabled, setSoundEnabled] = useState(() => getSoundEnabled());
  const [scoreTick, setScoreTick] = useState(0);
  const [showAllCount, setShowAllCount] = useState(40);
  const [filteredLimit, setFilteredLimit] = useState(40);
  const [appsGateToken, setAppsGateToken] = useState<string | null>(null);

  const selectCat = (cat: GameCategory | 'all' | 'originals') => {
    setSelectedCategory(cat);
    setSelectedSubgenre('all');
    setFilteredLimit(40);
  };

  // Sync user profile favorites & recent when logging in
  useEffect(() => {
    if (user) {
      if (user.favorites.length > 0) setFavorites(user.favorites);
      if (user.recent.length > 0) setRecent(user.recent);
    } else {
      setFavorites(getFavorites());
      setRecent(getRecentlyPlayed());
    }
  }, [user?.id]);

  useEffect(() => {
    sound.enabled = soundEnabled;
    saveSoundEnabled(soundEnabled);
  }, [soundEnabled]);

  // '/' hotkey focuses search bar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Merge user profile high scores with local storage scores
  const userHighScores = useMemo(() => {
    const map: Record<string, number> = {};
    const custom = getAllCustomScores();
    for (const [id, list] of Object.entries(custom)) {
      if (list.length > 0) map[id] = Math.max(...list.map((e) => e.score));
    }
    if (user) {
      for (const [id, best] of Object.entries(user.highScores)) {
        map[id] = Math.max(map[id] || 0, best);
      }
    }
    return map;
  }, [user?.highScores, scoreTick]);

  const handlePlayGame = (game: GameDefinition) => {
    sound.click();
    setSelectedGameId(game.id);
    setRoute('game');
    const nextRecent = recordRecentlyPlayed(game.id);
    setRecent(nextRecent);
    syncRecent(nextRecent);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFavorite = (gameId: string) => {
    sound.click();
    const next = toggleFavorite(gameId);
    setFavorites(next);
    syncFavorite(gameId, next);
  };

  const handleRate = (gameId: string, stars: number) => {
    sound.coin();
    setUserRatings(saveUserRating(gameId, stars));
  };

  const handleSubmitScore = (gameId: string, score: number) => {
    submitScore(gameId, score, user?.username);
    recordUserHighScore(gameId, score);
    setScoreTick((t) => t + 1);
  };

  const handleRandomGame = () => {
    const pick = GAMES[Math.floor(Math.random() * GAMES.length)];
    handlePlayGame(pick);
  };

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES.filter((g) => {
      if (selectedCategory === 'originals' && !g.isOriginal3X) return false;
      if (selectedCategory !== 'all' && selectedCategory !== 'originals' && g.category !== selectedCategory) return false;
      if (selectedSubgenre !== 'all' && g.subgenre !== selectedSubgenre) return false;
      if (!q) return true;
      return (
        g.title.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        (g.subgenre && g.subgenre.toLowerCase().includes(q)) ||
        g.description.toLowerCase().includes(q) ||
        g.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, selectedSubgenre, searchQuery]);

  const activeSubgenres = useMemo(() => {
    if (selectedCategory === 'all' || selectedCategory === 'originals') return [];
    return SUBGENRES_BY_CATEGORY[selectedCategory] || [];
  }, [selectedCategory]);

  const featuredGames = useMemo(() => GAMES.filter((g) => g.isFeatured).slice(0, 8), []);
  const trendingGames = useMemo(() => GAMES.filter((g) => g.isTrending), []);
  const popularGames = useMemo(() => [...GAMES].sort((a, b) => b.basePlays - a.basePlays).slice(0, 10), []);
  const newestGames = useMemo(() => GAMES.filter((g) => g.isNewest), []);
  const originalGames = useMemo(() => GAMES.filter((g) => g.isOriginal3X), []);
  const randomSportsGames = useMemo(() => GAMES.filter((g) => g.engine === 'randomsports').slice(0, 4), []);
  const missionSurvivalGames = useMemo(() => GAMES.filter((g) => g.engine === 'mission').slice(0, 12), []);
  const carShowcase = useMemo(() => GAMES.filter((g) => g.category === 'racing').slice(0, 5), []);
  const funShowcase = useMemo(() => GAMES.filter((g) => g.category === 'casual').slice(0, 5), []);
  const shootoutShowcase = useMemo(() => GAMES.filter((g) => g.category === 'shooting').slice(0, 5), []);
  const recentlyAddedGames = useMemo(() => {
    const picks = ['ex-stickman-hook', 'ex-eggy-car', 'ex-drive-mad', 'ex-space-crew-impostor', 'ex-time-freeze-strike', 'ex-balloon-defense', 'ex-pizza-rush', 'ex-getting-over-it-x', 'ex-happy-wheels-x', 'ex-station-sabotage'];
    const mapped = picks.map((id) => GAME_BY_ID.get(id)).filter((g): g is GameDefinition => Boolean(g));
    return mapped.length >= 10 ? mapped : newestGames.slice(0, 10);
  }, [newestGames]);
  const recommendedGames = useMemo(() => {
    const favCats = new Set(
      [...recent.slice(0, 5), ...favorites.slice(0, 5)]
        .map((id) => GAME_BY_ID.get(id)?.category)
        .filter((c): c is GameCategory => Boolean(c))
    );
    const pool = favCats.size > 0 ? GAMES.filter((g) => favCats.has(g.category) && !recent.includes(g.id)) : popularGames;
    return (pool.length >= 5 ? pool : GAMES).slice(0, 5);
  }, [recent, favorites, popularGames]);
  const favoriteGames = useMemo(
    () => favorites.map((id) => GAME_BY_ID.get(id)).filter((g): g is GameDefinition => Boolean(g)),
    [favorites]
  );
  const recentGames = useMemo(
    () => recent.map((id) => GAME_BY_ID.get(id)).filter((g): g is GameDefinition => Boolean(g)),
    [recent]
  );

  const activeGame = selectedGameId ? GAME_BY_ID.get(selectedGameId) || null : null;
  const relatedGames = useMemo(() => {
    if (!activeGame) return [];
    return GAMES.filter((g) => g.id !== activeGame.id && (g.category === activeGame.category || g.isPopular)).slice(0, 5);
  }, [activeGame]);

  const isFiltering = selectedCategory !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-[#07090F] text-[#F1F5F9]">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#07090F]/88 backdrop-blur-md border-b border-white/8">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single Brand Mark */}
          <button
            type="button"
            onClick={() => { setRoute('home'); selectCat('all'); setSearchQuery(''); }}
            className="whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Logo3X size={32} />
          </button>

          {/* Zone 2: Concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]">
            {([
              ['home', 'Home'],
              ['originals', '3X Originals'],
              ['leaderboards', 'Leaderboards'],
              ['saved', 'Saved'],
              ['profile', 'Profile'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setRoute(id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  route === id
                    ? 'text-white border-[#38BDF8]'
                    : 'border-transparent hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Account + Apps pinned in the top-right corner */}
          <div className="shrink-0 flex items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => setRoute('profile')}
                className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1.5 min-h-[38px] rounded-xl bg-[#0F1320] border border-white/12 hover:border-[#38BDF8] text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white"
                  style={{ backgroundColor: user.avatarColor }}
                >
                  {user.username.slice(0, 1).toUpperCase()}
                </span>
                <span className="hidden sm:inline max-w-[100px] truncate">{user.username}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 min-h-[38px] rounded-xl bg-[#0F1320] border border-white/12 hover:border-[#38BDF8] text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer touch-manipulation"
              >
                <UserIcon className="w-4 h-4 text-[#38BDF8]" />
                <span className="hidden sm:inline">Log In</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setRoute('apps')}
              aria-label="Open Apps category"
              className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 min-h-[38px] rounded-xl text-xs sm:text-sm font-display font-bold whitespace-nowrap shrink-0 cursor-pointer touch-manipulation transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#38BDF8] ${
                route === 'apps'
                  ? 'bg-gradient-to-r from-[#38BDF8] to-[#A855F7] text-white shadow-lg shadow-indigo-950/70'
                  : 'bg-gradient-to-r from-[#2563EB] to-[#9333EA] hover:opacity-95 text-white shadow-md shadow-indigo-950/50'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Apps</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Bottom Nav Compact Tabs */}
      <nav className="md:hidden flex items-center gap-4 overflow-x-auto no-scrollbar px-4 py-2.5 bg-[#0B0F1A] border-b border-white/8 text-xs font-medium text-[#94A3B8]">
        {([
          ['home', 'Home'],
          ['originals', 'Originals'],
          ['leaderboards', 'Rankings'],
          ['saved', 'Saved'],
          ['profile', 'Profile'],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setRoute(id)}
            className={`whitespace-nowrap shrink-0 cursor-pointer touch-manipulation ${route === id ? 'text-[#38BDF8] font-bold' : ''}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {/* Workspace Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 pt-6 pb-16">
        {/* Global Search & Controls Toolbar on Catalog Views */}
        {route !== 'game' && route !== 'profile' && route !== 'leaderboards' && route !== 'apps' && (
          <div className="mb-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-xl">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setFilteredLimit(40);
                  if (route !== 'home' && e.target.value.trim()) setRoute('home');
                }}
                placeholder={`Search ${GAMES.length.toLocaleString()} free games (Drift, Heist, Zombie, Slope...)  /`}
                className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#0F1320] border border-white/10 text-sm text-white placeholder:text-[#64748B] focus:border-[#38BDF8] outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-white cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="text-xs font-mono tabular-nums text-[#38BDF8] bg-[#38BDF8]/10 border border-[#38BDF8]/25 px-3 py-1.5 rounded-xl whitespace-nowrap">
                {GAMES.length.toLocaleString()} Free Games
              </span>
              {gamepadState.connected && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#34D399] mr-1 whitespace-nowrap">
                  <Gamepad2 className="w-4 h-4" />
                  Controller connected
                </span>
              )}
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F1320] border border-white/10 text-xs text-[#CBD5E1] hover:text-white hover:border-white/25 cursor-pointer whitespace-nowrap"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4 text-[#38BDF8]" /> : <VolumeX className="w-4 h-4 text-[#64748B]" />}
                <span className="hidden sm:inline">{soundEnabled ? 'Sound On' : 'Muted'}</span>
              </button>
              <button
                type="button"
                onClick={handleRandomGame}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F1320] border border-white/10 text-xs font-semibold text-white hover:border-[#38BDF8] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-[#38BDF8]" />
                Random Game
              </button>
              <button
                type="button"
                onClick={handleRandomGame}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F1320] border border-white/10 text-xs font-semibold text-white hover:border-[#A855F7] cursor-pointer whitespace-nowrap"
              >
                <Shuffle className="w-4 h-4 text-[#A855F7]" />
                Surprise Me
              </button>
            </div>
          </div>
        )}

        {/* === ROUTE: GAME DETAIL PAGE === */}
        {route === 'game' && activeGame && (
          <GameDetailPage
            game={activeGame}
            relatedGames={relatedGames}
            isFavorite={favorites.includes(activeGame.id)}
            userRatings={userRatings}
            leaderboard={getLeaderboard(activeGame.id)}
            soundEnabled={soundEnabled}
            gamepadState={gamepadState}
            favorites={favorites}
            userHighScores={userHighScores}
            onBack={() => setRoute('home')}
            onPlayGame={handlePlayGame}
            onToggleFavorite={handleToggleFavorite}
            onRate={handleRate}
            onToggleSound={() => setSoundEnabled((v) => !v)}
            onSubmitScore={handleSubmitScore}
          />
        )}

        {/* === ROUTE: PROFILE VIEW === */}
        {route === 'profile' && (
          <ProfileView
            favorites={favorites}
            recent={recent}
            userRatings={userRatings}
            onPlayGame={handlePlayGame}
            onToggleFavorite={handleToggleFavorite}
          />
        )}

        {/* === ROUTE: LEADERBOARDS === */}
        {route === 'leaderboards' && <LeaderboardView onPlayGame={handlePlayGame} />}

        {/* === ROUTE: APPS & SOCIAL MEDIA (LOCKED) === */}
        {route === 'apps' && (
          <SocialHub
            gateToken={appsGateToken}
            onUnlocked={(token) => setAppsGateToken(token)}
            onLock={() => setAppsGateToken(null)}
            onBackToGames={() => setRoute('home')}
          />
        )}

        {/* === ROUTE: SAVED / FAVORITES === */}
        {route === 'saved' && (
          <div className="space-y-10">
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white inline-flex items-center gap-2">
                  <Heart className="w-6 h-6 text-[#EF4444]" />
                  Favorites
                </h1>
                <span className="text-xs text-[#94A3B8] tabular-nums">{favoriteGames.length} saved</span>
              </div>
              {favoriteGames.length === 0 ? (
                <p className="rounded-2xl bg-[#0F1320] border border-white/8 p-8 text-center text-sm text-[#94A3B8]">
                  No favorites yet. Click the heart icon on any game to pin it here.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {favoriteGames.map((g) => (
                    <GameCard
                      key={g.id}
                      game={g}
                      isFavorite
                      displayRating={getDisplayRating(g, userRatings).avg}
                      userBest={userHighScores[g.id]}
                      onPlay={handlePlayGame}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>

            <section className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-white">Recently Played</h2>
              {recentGames.length === 0 ? (
                <p className="rounded-2xl bg-[#0F1320] border border-white/8 p-8 text-center text-sm text-[#94A3B8]">
                  Jump into any game to build your recently played history.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {recentGames.map((g) => (
                    <GameCard
                      key={g.id}
                      game={g}
                      isFavorite={favorites.includes(g.id)}
                      displayRating={getDisplayRating(g, userRatings).avg}
                      userBest={userHighScores[g.id]}
                      onPlay={handlePlayGame}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* === ROUTE: 3X ORIGINALS === */}
        {route === 'originals' && (
          <section className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-extrabold text-white inline-flex items-center gap-2.5">
                <Sparkles className="w-6 h-6 text-[#A855F7]" />
                3X Originals
              </h1>
              <p className="mt-1.5 text-sm text-[#94A3B8]">
                {originalGames.length} custom browser games engineered exclusively for 3X Unblocked Games.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {originalGames.map((g) => (
                <GameCard
                  key={g.id}
                  game={g}
                  isFavorite={favorites.includes(g.id)}
                  displayRating={getDisplayRating(g, userRatings).avg}
                  userBest={userHighScores[g.id]}
                  onPlay={handlePlayGame}
                  onToggleFavorite={handleToggleFavorite}
                />
              ))}
            </div>
          </section>
        )}

        {/* === ROUTE: HOME === */}
        {route === 'home' && (
          <div className="space-y-10">
            {/* Hero Spotlight */}
            {!isFiltering && (
              <section className="relative rounded-3xl overflow-hidden border border-white/10 min-h-[340px] lg:min-h-[380px] flex items-stretch">
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="3X Unblocked Games neon esports arena"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#07090F]/95 via-[#07090F]/72 to-[#07090F]/25" />

                <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-7 space-y-5">
                    <p className="font-display font-bold text-xs tracking-[0.22em] text-[#38BDF8] uppercase">
                      PLAY MORE. GAME ON. · 100% FREE · NO ACCOUNT NEEDED
                    </p>
                    <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-black text-white leading-[1.03] tracking-tight text-balance">
                      {GAMES.length.toLocaleString()} free browser games, zero sign-up.
                    </h1>
                    <p className="text-sm sm:text-base text-[#CBD5E1] max-w-xl leading-relaxed">
                      Every single category packed with 200+ playable games — Cars &amp; Racing, Fun &amp; Casual, Survival, Shootout, Missions, Sports, Action, Fighting, Adventure, Multiplayer, Puzzle &amp; Arcade. Play instantly as a guest, solo, vs AI, or 2P local.
                    </p>
                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => handlePlayGame(GAMES[0])}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold text-sm hover:opacity-95 transition-opacity cursor-pointer shadow-lg shadow-blue-950/60"
                      >
                        <Play className="w-4 h-4 fill-white" />
                        Play Slope Now
                      </button>
                      <button
                        type="button"
                        onClick={() => selectCat('racing')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F1320]/85 border border-white/15 hover:border-[#EF4444] text-white font-semibold text-sm cursor-pointer"
                      >
                        Car Games ({CATEGORY_COUNTS.racing})
                      </button>
                      <button
                        type="button"
                        onClick={() => selectCat('missions')}
                        className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0F1320]/85 border border-white/15 hover:border-[#F59E0B] text-white font-semibold text-sm cursor-pointer"
                      >
                        <Crosshair className="w-4 h-4 text-[#F59E0B]" />
                        Missions ({CATEGORY_COUNTS.missions})
                      </button>
                      <button
                        type="button"
                        onClick={() => selectCat('survival')}
                        className="px-5 py-3 rounded-xl bg-[#0F1320]/85 border border-white/15 hover:border-[#10B981] text-white font-semibold text-sm cursor-pointer"
                      >
                        Survival ({CATEGORY_COUNTS.survival})
                      </button>
                    </div>
                  </div>

                  {/* Right mini featured trio */}
                  <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-3">
                    {featuredGames.slice(1, 5).map((fg) => (
                      <button
                        key={fg.id}
                        type="button"
                        onClick={() => handlePlayGame(fg)}
                        className="group relative aspect-[4/3] rounded-xl overflow-hidden border border-white/15 hover:border-[#38BDF8] transition-all cursor-pointer text-left"
                      >
                        <GameThumbnail game={fg} className="w-full h-full group-hover:scale-105 transition-transform duration-300" />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                        <span className="absolute bottom-2 left-2.5 right-2.5 font-display font-bold text-xs text-white truncate">
                          {fg.title}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Interactive Category Filter Bar with Live Exact Counts */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id;
                  const count = CATEGORY_COUNTS[cat.id] || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => selectCat(cat.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-[#3B82F6] text-white shadow-sm shadow-blue-950/60'
                          : 'bg-[#0F1320] text-[#CBD5E1] border border-white/8 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className={`font-mono text-[10px] tabular-nums ${active ? 'text-white/85' : 'text-[#64748B]'}`}>
                        {count.toLocaleString()}
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeSubgenres.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  <button
                    type="button"
                    onClick={() => { setSelectedSubgenre('all'); setFilteredLimit(40); }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                      selectedSubgenre === 'all' ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/40' : 'bg-[#0B0F1A] text-[#94A3B8] border border-white/8 hover:text-white'
                    }`}
                  >
                    All {CATEGORIES.find((c) => c.id === selectedCategory)?.label}
                  </button>
                  {activeSubgenres.map((sg) => (
                    <button
                      key={sg}
                      type="button"
                      onClick={() => { setSelectedSubgenre(sg); setFilteredLimit(40); }}
                      className={`px-3 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap cursor-pointer ${
                        selectedSubgenre === sg ? 'bg-[#A855F7]/25 text-[#E9D5FF] border border-[#A855F7]/50' : 'bg-[#0B0F1A] text-[#94A3B8] border border-white/8 hover:text-white'
                      }`}
                    >
                      {sg}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Filtered Search / Category View (Paginated for instant 60fps rendering) */}
            {isFiltering ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-bold text-white">
                    {searchQuery
                      ? `Results for "${searchQuery}"`
                      : selectedSubgenre !== 'all'
                      ? `${selectedSubgenre}`
                      : CATEGORIES.find((c) => c.id === selectedCategory)?.label}
                  </h2>
                  <span className="text-xs text-[#94A3B8] tabular-nums">
                    Showing {Math.min(filteredLimit, filteredGames.length).toLocaleString()} of {filteredGames.length.toLocaleString()} games
                  </span>
                </div>
                {filteredGames.length === 0 ? (
                  <div className="rounded-2xl bg-[#0F1320] border border-white/8 p-12 text-center space-y-3">
                    <p className="text-white font-semibold">No matching games found.</p>
                    <button
                      type="button"
                      onClick={() => { setSearchQuery(''); selectCat('all'); }}
                      className="px-4 py-2 rounded-xl bg-[#3B82F6] text-white text-sm font-semibold cursor-pointer"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                      {filteredGames.slice(0, filteredLimit).map((g) => (
                        <GameCard
                          key={g.id}
                          game={g}
                          isFavorite={favorites.includes(g.id)}
                          displayRating={getDisplayRating(g, userRatings).avg}
                          userBest={userHighScores[g.id]}
                          onPlay={handlePlayGame}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                    {filteredLimit < filteredGames.length && (
                      <div className="flex items-center justify-center gap-3 pt-4">
                        <button
                          type="button"
                          onClick={() => setFilteredLimit((c) => Math.min(filteredGames.length, c + 40))}
                          className="px-6 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white font-display font-bold text-sm cursor-pointer"
                        >
                          Load +40 Games ({(filteredGames.length - filteredLimit).toLocaleString()} left)
                        </button>
                        <button
                          type="button"
                          onClick={() => setFilteredLimit((c) => Math.min(filteredGames.length, c + 120))}
                          className="px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white font-semibold text-sm cursor-pointer"
                        >
                          Load +120
                        </button>
                      </div>
                    )}
                  </>
                )}
              </section>
            ) : (
              <>
                {/* Recently Played */}
                {recentGames.length > 0 && (
                  <section className="space-y-4">
                    <h2 className="font-display text-xl font-bold text-white">Continue Playing</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                      {recentGames.slice(0, 5).map((g) => (
                        <GameCard
                          key={g.id}
                          game={g}
                          isFavorite={favorites.includes(g.id)}
                          displayRating={getDisplayRating(g, userRatings).avg}
                          userBest={userHighScores[g.id]}
                          onPlay={handlePlayGame}
                          onToggleFavorite={handleToggleFavorite}
                        />
                      ))}
                    </div>
                  </section>
                )}

                {/* Recommended For You */}
                <section className="space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">Recommended For You</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {recommendedGames.map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Missions & Survival Pack */}
                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold text-white inline-flex items-center gap-2">
                      <ShieldAlert className="w-5 h-5 text-[#F59E0B]" />
                      Missions &amp; Survival Pack
                    </h2>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <button
                        type="button"
                        onClick={() => selectCat('missions')}
                        className="text-[#F59E0B] hover:text-white cursor-pointer"
                      >
                        {CATEGORY_COUNTS.missions} Missions
                      </button>
                      <span className="text-[#475569]">·</span>
                      <button
                        type="button"
                        onClick={() => selectCat('survival')}
                        className="text-[#34D399] hover:text-white cursor-pointer"
                      >
                        {CATEGORY_COUNTS.survival} Survival
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
                    {missionSurvivalGames.map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Car & Racing Spotlight */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Car Games &amp; Racing</h2>
                    <button type="button" onClick={() => selectCat('racing')} className="text-xs font-semibold text-[#EF4444] hover:text-white cursor-pointer">
                      Browse all {CATEGORY_COUNTS.racing}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {carShowcase.map((g) => (
                      <GameCard key={g.id} game={g} isFavorite={favorites.includes(g.id)} displayRating={getDisplayRating(g, userRatings).avg} userBest={userHighScores[g.id]} onPlay={handlePlayGame} onToggleFavorite={handleToggleFavorite} />
                    ))}
                  </div>
                </section>

                {/* Fun & Shootout Spotlights */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Fun &amp; Party Games</h2>
                    <button type="button" onClick={() => selectCat('casual')} className="text-xs font-semibold text-[#34D399] hover:text-white cursor-pointer">
                      Browse all {CATEGORY_COUNTS.casual}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {funShowcase.map((g) => (
                      <GameCard key={g.id} game={g} isFavorite={favorites.includes(g.id)} displayRating={getDisplayRating(g, userRatings).avg} userBest={userHighScores[g.id]} onPlay={handlePlayGame} onToggleFavorite={handleToggleFavorite} />
                    ))}
                  </div>
                </section>

                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Shootout &amp; Arena</h2>
                    <button type="button" onClick={() => selectCat('shooting')} className="text-xs font-semibold text-[#F43F5E] hover:text-white cursor-pointer">
                      Browse all {CATEGORY_COUNTS.shooting}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {shootoutShowcase.map((g) => (
                      <GameCard key={g.id} game={g} isFavorite={favorites.includes(g.id)} displayRating={getDisplayRating(g, userRatings).avg} userBest={userHighScores[g.id]} onPlay={handlePlayGame} onToggleFavorite={handleToggleFavorite} />
                    ))}
                  </div>
                </section>

                {/* Recently Added Hits */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Recently Added</h2>
                    <span className="text-xs text-[#38BDF8] font-semibold">2,400+ new free games</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {recentlyAddedGames.map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* New Random Sports Series */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">Random Sports Series</h2>
                    <span className="text-xs text-[#38BDF8] font-semibold">1P AI / 2P Local</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {randomSportsGames.map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Trending Now */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white inline-flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-[#EF4444]" />
                      Trending Now
                    </h2>
                    <span className="text-xs text-[#94A3B8] tabular-nums">{trendingGames.length} games</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {trendingGames.slice(0, 10).map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* 3X Originals Showcase */}
                <section className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white inline-flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-[#A855F7]" />
                      3X Originals
                    </h2>
                    <button
                      type="button"
                      onClick={() => setRoute('originals')}
                      className="text-xs font-semibold text-[#A855F7] hover:text-white cursor-pointer"
                    >
                      View all {originalGames.length}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {originalGames.slice(0, 5).map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Popular */}
                <section className="space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">Most Popular</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {popularGames.slice(0, 10).map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Newest Releases */}
                <section className="space-y-4">
                  <h2 className="font-display text-2xl font-bold text-white">Newest Games</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {newestGames.slice(0, 10).map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                </section>

                {/* Full Library */}
                <section className="space-y-4 pt-2 border-t border-white/8">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-2xl font-bold text-white">All Games Library</h2>
                    <span className="text-xs text-[#94A3B8] tabular-nums">
                      Showing {Math.min(showAllCount, GAMES.length).toLocaleString()} of {GAMES.length.toLocaleString()} free playable games
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                    {GAMES.slice(0, showAllCount).map((g) => (
                      <GameCard
                        key={g.id}
                        game={g}
                        isFavorite={favorites.includes(g.id)}
                        displayRating={getDisplayRating(g, userRatings).avg}
                        userBest={userHighScores[g.id]}
                        onPlay={handlePlayGame}
                        onToggleFavorite={handleToggleFavorite}
                      />
                    ))}
                  </div>
                  {showAllCount < GAMES.length && (
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                      <button
                        type="button"
                        onClick={() => setShowAllCount((c) => Math.min(GAMES.length, c + 40))}
                        className="px-6 py-2.5 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white font-display font-bold text-sm cursor-pointer"
                      >
                        Load +40 Games ({(GAMES.length - showAllCount).toLocaleString()} left)
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowAllCount((c) => Math.min(GAMES.length, c + 120))}
                        className="px-5 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white font-semibold text-sm cursor-pointer"
                      >
                        Load +120
                      </button>
                    </div>
                  )}
                </section>
              </>
            )}
          </div>
        )}
      </main>

      {/* Clean Footer */}
      <footer className="border-t border-white/8 bg-[#05070C]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#64748B]">
          <div className="flex items-center gap-3">
            <Logo3X size={24} />
            <span>PLAY MORE. GAME ON.</span>
          </div>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setRoute('originals')} className="hover:text-white cursor-pointer">3X Originals</button>
            <button type="button" onClick={() => setRoute('leaderboards')} className="hover:text-white cursor-pointer">Leaderboards</button>
            <button type="button" onClick={() => setRoute('profile')} className="hover:text-white cursor-pointer">Profile</button>
            <span>© 2026 3X Unblocked Games</span>
          </div>
        </div>
      </footer>

      <AuthModal />
    </div>
  );
}
