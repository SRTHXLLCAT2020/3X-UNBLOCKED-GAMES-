import { useState } from 'react';
import type { GameDefinition, GamepadInputState, TouchInputState } from '../types';
import { TunnelEngine } from '../games/TunnelEngine';
import { SportsEngine } from '../games/SportsEngine';
import { RandomSportsEngine } from '../games/RandomSportsEngine';
import { RacingEngine } from '../games/RacingEngine';
import { ShooterEngine } from '../games/ShooterEngine';
import { PlatformerEngine } from '../games/PlatformerEngine';
import { ArcadeEngine } from '../games/ArcadeEngine';
import { PuzzleEngine } from '../games/PuzzleEngine';
import { SpecialtyEngine } from '../games/SpecialtyEngine';
import { MissionSurvivalEngine } from '../games/MissionSurvivalEngine';

interface GameHostProps {
  game: GameDefinition;
  soundEnabled: boolean;
  gamepadState: GamepadInputState;
  isPaused: boolean;
  showTouchControls: boolean;
  onScoreSubmit: (score: number) => void;
}

export function GameHost({
  game,
  soundEnabled,
  gamepadState,
  isPaused,
  showTouchControls,
  onScoreSubmit,
}: GameHostProps) {
  const [touch, setTouch] = useState<TouchInputState>({
    left: false,
    right: false,
    up: false,
    down: false,
    action: false,
    alt: false,
  });

  const setBtn = (k: keyof TouchInputState, val: boolean) =>
    setTouch((prev) => ({ ...prev, [k]: val }));

  const commonProps = {
    game,
    soundEnabled,
    gamepadState,
    touchInput: touch,
    isPaused,
    onScoreSubmit,
  };

  return (
    <div className="relative w-full h-full">
      {game.engine === 'tunnel' && <TunnelEngine key={game.id} {...commonProps} />}
      {game.engine === 'sports' && <SportsEngine key={game.id} {...commonProps} />}
      {game.engine === 'randomsports' && <RandomSportsEngine key={game.id} {...commonProps} />}
      {game.engine === 'racing' && <RacingEngine key={game.id} {...commonProps} />}
      {game.engine === 'shooter' && <ShooterEngine key={game.id} {...commonProps} />}
      {game.engine === 'platformer' && <PlatformerEngine key={game.id} {...commonProps} />}
      {game.engine === 'arcade' && <ArcadeEngine key={game.id} {...commonProps} />}
      {game.engine === 'puzzle' && <PuzzleEngine key={game.id} {...commonProps} />}
      {game.engine === 'specialty' && <SpecialtyEngine key={game.id} {...commonProps} />}
      {game.engine === 'mission' && <MissionSurvivalEngine key={game.id} {...commonProps} />}

      {/* Mobile / Tablet Touch Controls Overlay */}
      {showTouchControls && game.engine !== 'puzzle' && game.engine !== 'randomsports' && game.engine !== 'specialty' && (
        <div className="sm:hidden pointer-events-none absolute inset-x-3 bottom-3 flex items-end justify-between">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onPointerDown={() => setBtn('left', true)}
              onPointerUp={() => setBtn('left', false)}
              onPointerLeave={() => setBtn('left', false)}
              className="w-12 h-12 rounded-xl bg-[#07090F]/75 border border-white/20 text-white font-bold active:bg-[#3B82F6]/60"
            >
              ←
            </button>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onPointerDown={() => setBtn('up', true)}
                onPointerUp={() => setBtn('up', false)}
                onPointerLeave={() => setBtn('up', false)}
                className="w-12 h-10 rounded-xl bg-[#07090F]/75 border border-white/20 text-white font-bold active:bg-[#3B82F6]/60"
              >
                ↑
              </button>
              <button
                type="button"
                onPointerDown={() => setBtn('down', true)}
                onPointerUp={() => setBtn('down', false)}
                onPointerLeave={() => setBtn('down', false)}
                className="w-12 h-10 rounded-xl bg-[#07090F]/75 border border-white/20 text-white font-bold active:bg-[#3B82F6]/60"
              >
                ↓
              </button>
            </div>
            <button
              type="button"
              onPointerDown={() => setBtn('right', true)}
              onPointerUp={() => setBtn('right', false)}
              onPointerLeave={() => setBtn('right', false)}
              className="w-12 h-12 rounded-xl bg-[#07090F]/75 border border-white/20 text-white font-bold active:bg-[#3B82F6]/60"
            >
              →
            </button>
          </div>
          <button
            type="button"
            onPointerDown={() => setBtn('action', true)}
            onPointerUp={() => setBtn('action', false)}
            onPointerLeave={() => setBtn('action', false)}
            className="pointer-events-auto w-16 h-16 rounded-full bg-[#EF4444]/80 border border-white/30 text-white font-display font-bold text-xs active:scale-95"
          >
            Action
          </button>
        </div>
      )}
    </div>
  );
}
