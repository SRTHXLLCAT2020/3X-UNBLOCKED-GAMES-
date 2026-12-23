import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
  Heart,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GameDefinition, GamepadInputState, LeaderboardEntry, UserRating } from '../types';
import { formatPlays, getDisplayRating } from '../utils/storage';
import { GameHost } from './GameHost';
import { GameCard } from './GameCard';
import { useAuth } from '../context/AuthContext';

interface GameDetailPageProps {
  game: GameDefinition;
  relatedGames: GameDefinition[];
  isFavorite: boolean;
  userRatings: Record<string, UserRating>;
  leaderboard: LeaderboardEntry[];
  soundEnabled: boolean;
  gamepadState: GamepadInputState;
  favorites: string[];
  userHighScores: Record<string, number>;
  onBack: () => void;
  onPlayGame: (game: GameDefinition) => void;
  onToggleFavorite: (gameId: string) => void;
  onRate: (gameId: string, stars: number) => void;
  onToggleSound: () => void;
  onSubmitScore: (gameId: string, score: number) => void;
}

export function GameDetailPage({
  game,
  relatedGames,
  isFavorite,
  userRatings,
  leaderboard,
  soundEnabled,
  gamepadState,
  favorites,
  userHighScores,
  onBack,
  onPlayGame,
  onToggleFavorite,
  onRate,
  onToggleSound,
  onSubmitScore,
}: GameDetailPageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [isTheatre, setIsTheatre] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [restartKey, setRestartKey] = useState(0);
  const [hoverStar, setHoverStar] = useState(0);
  const { user, openAuthModal } = useAuth();

  const ratingInfo = getDisplayRating(game, userRatings);
  const userRating = userRatings[game.id]?.stars || 0;
  const userBest = userHighScores[game.id] || 0;

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && stageRef.current?.requestFullscreen) {
        await stageRef.current.requestFullscreen();
        setIsTheatre(true);
      } else if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsTheatre(false);
      } else {
        setIsTheatre((v) => !v);
      }
    } catch {
      // Sandbox iframe fallback to theatre fullscreen overlay
      setIsTheatre((v) => !v);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Breadcrumb / Back */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to library
        </button>

        <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
          <span className="capitalize">{game.category}</span>
          <span aria-hidden="true">·</span>
          <span>{game.difficulty}</span>
          {game.multiplayerLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#A855F7]">{game.multiplayerLabel}</span>
            </>
          )}
          {gamepadState.connected && (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-[#34D399]">
                <Gamepad2 className="w-3.5 h-3.5" />
                Controller Ready
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Play Stage + Sidebar Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-9 space-y-4">
          <div
            ref={stageRef}
            className={
              isTheatre
                ? 'fixed inset-0 z-50 bg-[#07090F] flex flex-col'
                : 'rounded-2xl overflow-hidden bg-[#0B0F1A] border border-white/10 shadow-2xl shadow-black/40'
            }
          >
            <div className={isTheatre ? 'flex-1 min-h-0' : 'aspect-video w-full relative'}>
              <GameHost
                key={`${game.id}-${restartKey}`}
                game={game}
                soundEnabled={soundEnabled}
                gamepadState={gamepadState}
                isPaused={isPaused}
                showTouchControls
                onScoreSubmit={(sc) => onSubmitScore(game.id, sc)}
              />
            </div>

            {/* Control Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0F1320] border-t border-white/8">
              <div className="flex items-center gap-3 min-w-0">
                <h1 className="font-display font-bold text-lg text-white truncate">{game.title}</h1>
                <span className="hidden sm:inline text-xs text-[#94A3B8] whitespace-nowrap">
                  {formatPlays(game.basePlays)} plays
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsPaused((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 text-xs text-white cursor-pointer"
                  title="Pause / Resume"
                >
                  {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span className="hidden sm:inline">{isPaused ? 'Resume' : 'Pause'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setIsPaused(false); setRestartKey((k) => k + 1); }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 text-xs text-white cursor-pointer"
                  title="Restart Game"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Restart</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleSound}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/12 text-white cursor-pointer"
                  aria-label={soundEnabled ? 'Mute sound' : 'Enable sound'}
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-[#94A3B8]" />}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(game.id)}
                  className={`p-2 rounded-lg bg-white/5 hover:bg-white/12 cursor-pointer ${isFavorite ? 'text-[#EF4444]' : 'text-white'}`}
                  aria-label="Toggle favorite"
                >
                  <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#EF4444]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
                >
                  {isTheatre ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{isTheatre ? 'Exit' : 'Fullscreen'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Info & Rating Strip */}
          <div className="rounded-2xl bg-[#0F1320] border border-white/8 p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-2.5">
              <h2 className="font-display font-bold text-base text-white">About {game.title}</h2>
              <p className="text-sm text-[#CBD5E1] leading-relaxed">{game.description}</p>
              <p className="text-xs text-[#94A3B8] pt-1">
                <strong className="text-[#E2E8F0]">Controls:</strong> {game.controls}
              </p>
            </div>

            <div className="space-y-3 border-t md:border-t-0 md:border-l border-white/8 pt-4 md:pt-0 md:pl-5">
              <div>
                <p className="text-xs text-[#94A3B8]">Community Rating</p>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="font-display text-2xl font-extrabold text-white tabular-nums">{ratingInfo.avg.toFixed(1)}</span>
                  <span className="text-xs text-[#94A3B8] tabular-nums">{ratingInfo.count.toLocaleString()} votes</span>
                </div>
              </div>

              <div>
                <p className="text-xs text-[#94A3B8] mb-1.5">{userRating ? `Your rating: ${userRating}/5` : 'Rate this game'}</p>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onMouseEnter={() => setHoverStar(star)}
                      onMouseLeave={() => setHoverStar(0)}
                      onClick={() => onRate(game.id, star)}
                      className="p-1 cursor-pointer transition-transform hover:scale-110"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-5 h-5 ${
                          (hoverStar || userRating) >= star
                            ? 'fill-[#F59E0B] text-[#F59E0B]'
                            : 'text-[#475569]'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-1 text-xs text-[#94A3B8]">
                {userBest > 0 ? (
                  <span>Your saved high score: <strong className="text-[#38BDF8] font-mono tabular-nums">{userBest} {game.scoreUnit}</strong></span>
                ) : !user ? (
                  <button type="button" onClick={() => openAuthModal('signup')} className="text-[#38BDF8] hover:underline cursor-pointer">
                    Sign up to save high scores to your profile
                  </button>
                ) : (
                  <span>Play a round to set your first record.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Game Leaderboard Column */}
        <aside className="xl:col-span-3 rounded-2xl bg-[#0F1320] border border-white/8 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-base text-white inline-flex items-center gap-2">
              <Trophy className="w-4 h-4 text-[#F59E0B]" />
              Leaderboard
            </h2>
            <span className="text-xs text-[#94A3B8] font-mono">{game.scoreUnit}</span>
          </div>

          <div className="divide-y divide-white/6">
            {leaderboard.slice(0, 8).map((entry, idx) => (
              <div key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className={`font-mono text-xs w-5 tabular-nums ${idx === 0 ? 'text-[#F59E0B] font-bold' : idx === 1 ? 'text-[#CBD5E1] font-bold' : idx === 2 ? 'text-[#F97316] font-bold' : 'text-[#64748B]'}`}>
                    {idx + 1}.
                  </span>
                  <span className={`truncate ${entry.isUser ? 'text-[#38BDF8] font-semibold' : 'text-[#E2E8F0]'}`}>
                    {entry.player}
                  </span>
                </div>
                <span className="font-mono text-xs font-semibold text-white tabular-nums shrink-0 ml-2">
                  {entry.score.toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Related Games */}
      <section className="space-y-4 pt-2">
        <h2 className="font-display text-xl font-bold text-white">More like {game.title}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {relatedGames.map((rg) => (
            <GameCard
              key={rg.id}
              game={rg}
              isFavorite={favorites.includes(rg.id)}
              displayRating={getDisplayRating(rg, userRatings).avg}
              userBest={userHighScores[rg.id]}
              onPlay={onPlayGame}
              onToggleFavorite={onToggleFavorite}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
