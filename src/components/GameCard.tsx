import { Heart, Play, Star } from 'lucide-react';
import type { GameDefinition } from '../types';
import { formatPlays } from '../utils/storage';
import { GameThumbnail } from './GameThumbnail';

interface GameCardProps {
  game: GameDefinition;
  isFavorite: boolean;
  displayRating: number;
  userBest?: number;
  onPlay: (game: GameDefinition) => void;
  onToggleFavorite: (gameId: string) => void;
}

export function GameCard({
  game,
  isFavorite,
  displayRating,
  userBest,
  onPlay,
  onToggleFavorite,
}: GameCardProps) {
  return (
    <article className="game-card-surface group relative rounded-2xl bg-[#0F1320] border border-white/8 hover:border-[#38BDF8]/50 overflow-hidden flex flex-col">
      <button
        type="button"
        onClick={() => onPlay(game)}
        className="relative aspect-[4/3] w-full overflow-hidden cursor-pointer text-left block"
        aria-label={`Play ${game.title}`}
      >
        <GameThumbnail game={game} className="w-full h-full transition-transform duration-300 group-hover:scale-105" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#07090F]/85 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <span className="w-12 h-12 rounded-full bg-[#3B82F6]/90 text-white flex items-center justify-center shadow-lg shadow-blue-950/60">
            <Play className="w-5 h-5 fill-white ml-0.5" />
          </span>
        </div>
        {game.isOriginal3X ? (
          <span className="absolute top-2.5 left-2.5 text-[10px] font-display font-bold tracking-wide text-[#E9D5FF] bg-[#07090F]/80 backdrop-blur-sm px-2 py-0.5 rounded">
            3X Original
          </span>
        ) : game.isNewest ? (
          <span className="absolute top-2.5 left-2.5 text-[10px] font-display font-bold tracking-wide text-[#07090F] bg-[#38BDF8] px-2 py-0.5 rounded">
            NEW
          </span>
        ) : null}
      </button>

      <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="text-left font-display font-bold text-[15px] text-white group-hover:text-[#38BDF8] transition-colors leading-snug truncate cursor-pointer"
          >
            {game.title}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(game.id)}
            aria-label={isFavorite ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
            className="shrink-0 p-1 rounded-md text-[#64748B] hover:text-[#EF4444] transition-colors cursor-pointer"
          >
            <Heart className={`w-4 h-4 ${isFavorite ? 'fill-[#EF4444] text-[#EF4444]' : ''}`} />
          </button>
        </div>

        {/* Clean unboxed metadata — zero static pills */}
        <div className="flex items-center gap-1.5 text-xs text-[#94A3B8] tabular-nums truncate">
          <span className="capitalize">{game.category}</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1 text-[#E2E8F0]">
            <Star className="w-3 h-3 fill-[#F59E0B] text-[#F59E0B]" />
            {displayRating.toFixed(1)}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatPlays(game.basePlays)}</span>
          {userBest ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#38BDF8] font-mono">PB {userBest}</span>
            </>
          ) : null}
        </div>
      </div>
    </article>
  );
}
