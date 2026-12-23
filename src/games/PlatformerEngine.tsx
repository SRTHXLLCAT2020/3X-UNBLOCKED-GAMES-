import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface PlatObstacle { x: number; y: number; w: number; h: number; kind: 'spike' | 'laser' | 'coin' | 'pipe' | 'platform'; dim?: 'blue' | 'red'; hit?: boolean; }

export function PlatformerEngine({ game, onScoreSubmit, gamepadState, touchInput, isPaused }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [dimension, setDimension] = useState<'blue' | 'red'>('blue');

  const keysRef = useRef<Record<string, boolean>>({});
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;

  const isFlappy = game.variant === 'flappy';
  const isJetpack = game.variant === 'jetpack';
  const isRift = game.variant === 'rift';
  const isGeo = game.variant === 'geometry';
  const isTemple = game.variant === 'temple';

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    y: 320,
    vy: 0,
    jumps: 0,
    dim: 'blue' as 'blue' | 'red',
    speed: 320,
    score: 0,
    dist: 0,
    rot: 0,
    spawnT: 0.4,
    obs: [] as PlatObstacle[],
    holding: false,
    p1x: 110,
    p1y: 380,
    p2x: 170,
    p2y: 380,
  });

  const startGame = () => {
    sound.click();
    sRef.current = {
      phase: 'PLAYING',
      y: isFlappy ? 250 : 380,
      vy: 0,
      jumps: 0,
      dim: 'blue',
      speed: isGeo ? 365 : 320,
      score: 0,
      dist: 0,
      rot: 0,
      spawnT: 0.5,
      obs: [],
      holding: false,
      p1x: 110,
      p1y: 380,
      p2x: 170,
      p2y: 380,
    };
    setDimension('blue');
    setScore(0);
    setPhase('PLAYING');
  };

  const endGame = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = 'GAME_OVER';
    const fs = Math.max(1, Math.round(s.score));
    setScore(fs);
    setPhase('GAME_OVER');
    sound.crash();
    setBest((prev) => Math.max(prev, fs));
    onScoreSubmit(fs);
  };

  const doJump = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    if (isFlappy) {
      s.vy = -420;
      sound.jump();
    } else if (!isJetpack && s.jumps < (isGeo ? 1 : 2)) {
      s.vy = isGeo ? -565 : -540;
      s.jumps += 1;
      sound.jump();
    }
  };

  const toggleDim = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || !isRift) return;
    s.dim = s.dim === 'blue' ? 'red' : 'blue';
    setDimension(s.dim);
    sound.flip();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (sRef.current.phase !== 'PLAYING') startGame();
        else {
          sRef.current.holding = true;
          doJump();
        }
      }
      if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyE') && isRift) toggleDim();
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') sRef.current.holding = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [game.id, game.variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    const p = game.palette;

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      const s = sRef.current;
      const floorY = 420;

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        const thrust = s.holding || keysRef.current['Space'] || gpRef.current.actionA || Boolean(touchRef.current?.action);

        if (isJetpack) {
          s.vy += (thrust ? -980 : 860) * dt;
          s.vy = Math.max(-440, Math.min(480, s.vy));
          s.y = Math.max(48, Math.min(floorY - 22, s.y + s.vy * dt));
        } else if (isFlappy) {
          s.vy += 1080 * dt;
          s.y += s.vy * dt;
          if (s.y < 14 || s.y > h - 14) endGame();
        } else {
          s.vy += (isGeo ? 1720 : 1480) * dt;
          s.y += s.vy * dt;
          if (s.y >= floorY - 24) {
            s.y = floorY - 24;
            s.vy = 0;
            s.jumps = 0;
            s.rot = Math.round(s.rot / (Math.PI / 2)) * (Math.PI / 2);
          } else if (isGeo) {
            s.rot += dt * 7.2;
          }
        }

        s.speed = Math.min(540, s.speed + dt * 6);
        s.dist += s.speed * dt;
        if (!isFlappy) s.score += s.speed * dt * 0.06;

        // Spawn obstacles
        s.spawnT -= dt;
        if (s.spawnT <= 0) {
          if (isFlappy) {
            const gapY = 120 + Math.random() * 210;
            const gapH = 148;
            s.obs.push({ x: w + 40, y: 0, w: 68, h: gapY, kind: 'pipe' });
            s.obs.push({ x: w + 40, y: gapY + gapH, w: 68, h: h - (gapY + gapH), kind: 'pipe' });
            s.spawnT = 1.65;
          } else if (isJetpack) {
            const ly = 90 + Math.random() * 260;
            s.obs.push({ x: w + 40, y: ly, w: 20, h: 110, kind: 'laser' });
            s.obs.push({ x: w + 180, y: 120 + Math.random() * 230, w: 24, h: 24, kind: 'coin' });
            s.spawnT = Math.max(0.85, 1.4 - s.dist / 9000);
          } else if (isRift) {
            const dim = Math.random() > 0.5 ? 'blue' : 'red';
            s.obs.push({ x: w + 40, y: floorY - 46, w: 38, h: 46, kind: 'spike', dim });
            s.spawnT = Math.max(0.8, 1.35 - s.dist / 8000);
          } else {
            const roll = Math.random();
            if (roll < 0.25) {
              s.obs.push({ x: w + 40, y: floorY - 96, w: 26, h: 26, kind: 'coin' });
            } else {
              s.obs.push({ x: w + 40, y: floorY - 42, w: isGeo ? 36 : 32, h: 42, kind: 'spike' });
            }
            s.spawnT = Math.max(0.75, 1.3 - s.dist / 10000);
          }
        }

        // Advance & collide
        const playerX = 180;
        for (let i = s.obs.length - 1; i >= 0; i--) {
          const ob = s.obs[i];
          ob.x -= s.speed * dt;
          if (!ob.hit && ob.kind === 'pipe' && ob.y === 0 && ob.x + ob.w < playerX) {
            ob.hit = true;
            s.score += 1;
            sound.coin();
          }
          const overlaps =
            playerX + 16 > ob.x &&
            playerX - 16 < ob.x + ob.w &&
            s.y + 18 > ob.y &&
            s.y - 18 < ob.y + ob.h;
          if (overlaps && !ob.hit) {
            if (ob.kind === 'coin') {
              ob.hit = true;
              s.score += 50;
              sound.coin();
              s.obs.splice(i, 1);
              continue;
            }
            if (isRift && ob.dim && ob.dim !== s.dim) {
              // Phase safely through opposite-dimension barrier!
              ob.hit = true;
              s.score += 25;
              sound.bounce();
            } else {
              endGame();
            }
          }
          if (ob.x + ob.w < -40) s.obs.splice(i, 1);
        }
        setScore(Math.round(s.score));
      }

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, p.bgTo);
      bg.addColorStop(1, p.bgFrom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Parallax skyline
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      for (let i = 0; i < 12; i++) {
        const bx = ((i * 110 - s.dist * 0.18) % (w + 160) + (w + 160)) % (w + 160) - 80;
        const bh = 90 + (i % 4) * 48;
        ctx.fillRect(bx, floorY - bh, 74, bh);
      }

      // Floor
      if (!isFlappy) {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, floorY, w, h - floorY);
        ctx.strokeStyle = isRift ? (s.dim === 'blue' ? '#38BDF8' : '#EF4444') : p.primary;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(w, floorY);
        ctx.stroke();
      }

      // Obstacles
      s.obs.forEach((ob) => {
        if (ob.kind === 'pipe') {
          ctx.fillStyle = p.secondary;
          ctx.strokeStyle = p.primary;
          ctx.lineWidth = 2.5;
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
          ctx.strokeRect(ob.x, ob.y, ob.w, ob.h);
        } else if (ob.kind === 'coin') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(ob.x + 12, ob.y + 12, 11, 0, Math.PI * 2);
          ctx.fill();
        } else if (ob.kind === 'laser') {
          ctx.fillStyle = '#EF4444';
          ctx.shadowColor = '#EF4444';
          ctx.shadowBlur = 14;
          ctx.fillRect(ob.x, ob.y, ob.w, ob.h);
          ctx.shadowBlur = 0;
        } else {
          // Spike
          const col = ob.dim === 'blue' ? '#38BDF8' : '#EF4444';
          ctx.globalAlpha = isRift && ob.dim !== s.dim ? 0.28 : 1;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(ob.x, ob.y + ob.h);
          ctx.lineTo(ob.x + ob.w / 2, ob.y);
          ctx.lineTo(ob.x + ob.w, ob.y + ob.h);
          ctx.closePath();
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });

      // Player
      ctx.save();
      ctx.translate(180, s.y);
      ctx.rotate(isGeo ? s.rot : 0);
      const playerColor = isRift ? (s.dim === 'blue' ? '#38BDF8' : '#EF4444') : isTemple ? '#EF4444' : p.primary;
      ctx.fillStyle = playerColor;
      ctx.shadowColor = playerColor;
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.roundRect(-20, -20, 40, 40, isGeo ? 6 : 12);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Companion spirit in Fire & Water Temple
      if (isTemple) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(124, Math.min(floorY - 22, s.y + 4) - 18, 34, 34, 10);
        ctx.fill();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, game.variant]);

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onPointerDown={() => {
          if (sRef.current.phase !== 'PLAYING') return;
          sRef.current.holding = true;
          doJump();
        }}
        onPointerUp={() => { sRef.current.holding = false; }}
        className="w-full h-full object-contain cursor-pointer"
      />
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">Score <strong className="text-white text-sm ml-1">{score}</strong></span>
          <span className="text-[#94A3B8]">Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong></span>
        </div>
        {isRift && (
          <button
            type="button"
            onClick={toggleDim}
            className={`pointer-events-auto px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${dimension === 'blue' ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]' : 'bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]'}`}
          >
            Phase: {dimension === 'blue' ? 'Blue' : 'Red'} (Shift)
          </button>
        )}
      </div>

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Run Ended' : game.title}</h3>
          {phase === 'GAME_OVER' ? (
            <p className="mt-2 text-[#CBD5E1] font-mono tabular-nums">Score: <strong className="text-[#38BDF8]">{score} {game.scoreUnit}</strong> · Best: {best}</p>
          ) : (
            <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">{game.controls}</p>
          )}
          <button
            type="button"
            onClick={startGame}
            className="mt-6 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold hover:opacity-95 cursor-pointer"
          >
            {phase === 'GAME_OVER' ? 'Try Again' : 'Start Run'}
          </button>
        </div>
      )}
    </div>
  );
}
