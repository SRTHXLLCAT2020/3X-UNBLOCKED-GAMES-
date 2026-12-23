import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface Bullet { x: number; y: number; vx: number; vy: number; fromPlayer: boolean; life: number; color: string; }
interface Enemy { x: number; y: number; vx: number; vy: number; r: number; hp: number; maxHp: number; color: string; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; color: string; }

export function ShooterEngine({ game, onScoreSubmit, gamepadState, touchInput, isPaused }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(100);
  const [wave, setWave] = useState(1);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [weapon, setWeapon] = useState<'Rifle' | 'Shotgun' | 'Laser'>('Rifle');

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 640, y: 270, down: false });
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  const weaponRef = useRef(weapon);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;
  weaponRef.current = weapon;

  const isArena = ['crimson', 'shell', 'zombie', 'tank'].includes(game.variant);
  const isTargets = game.variant === 'krunker' || game.variant === 'sniper';
  const isShmup = game.variant === 'shmup';
  const isAsteroid = game.variant === 'asteroid';

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    px: 480,
    py: 270,
    pAng: 0,
    pvx: 0,
    pvy: 0,
    hp: 100,
    score: 0,
    wave: 1,
    timer: 45,
    fireCd: 0,
    spawnCd: 0.4,
    dashCd: 0,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    particles: [] as Particle[],
  });

  const startGame = () => {
    sound.click();
    sRef.current = {
      phase: 'PLAYING',
      px: isShmup ? 480 : 480,
      py: isShmup ? 450 : 270,
      pAng: -Math.PI / 2,
      pvx: 0,
      pvy: 0,
      hp: 100,
      score: 0,
      wave: 1,
      timer: 45,
      fireCd: 0,
      spawnCd: 0.25,
      dashCd: 0,
      bullets: [],
      enemies: [],
      particles: [],
    };
    setScore(0);
    setHp(100);
    setWave(1);
    setPhase('PLAYING');
  };

  const finish = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = 'GAME_OVER';
    const fs = Math.round(s.score);
    setScore(fs);
    setPhase('GAME_OVER');
    sound.crash();
    setBest((prev) => Math.max(prev, fs));
    onScoreSubmit(fs);
  };

  const addBurst = (x: number, y: number, color: string, count = 8) => {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      sRef.current.particles.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.35 + Math.random() * 0.25, color });
    }
  };

  const shootBullet = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || s.fireCd > 0) return;
    const ang = isShmup ? -Math.PI / 2 : isAsteroid ? s.pAng : Math.atan2(mouseRef.current.y - s.py, mouseRef.current.x - s.px);
    if (weaponRef.current === 'Shotgun') {
      [-0.18, 0, 0.18].forEach((off) => {
        s.bullets.push({ x: s.px, y: s.py, vx: Math.cos(ang + off) * 620, vy: Math.sin(ang + off) * 620, fromPlayer: true, life: 0.7, color: '#F59E0B' });
      });
      s.fireCd = 0.32;
    } else if (weaponRef.current === 'Laser') {
      s.bullets.push({ x: s.px, y: s.py, vx: Math.cos(ang) * 900, vy: Math.sin(ang) * 900, fromPlayer: true, life: 1.0, color: '#A855F7' });
      s.fireCd = 0.24;
    } else {
      s.bullets.push({ x: s.px, y: s.py, vx: Math.cos(ang) * 680, vy: Math.sin(ang) * 680, fromPlayer: true, life: 1.2, color: '#38BDF8' });
      s.fireCd = isShmup ? 0.14 : 0.16;
    }
    sound.laser();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Digit1') setWeapon('Rifle');
      if (e.code === 'Digit2') setWeapon('Shotgun');
      if (e.code === 'Digit3') setWeapon('Laser');
      if (e.code === 'Space' && sRef.current.phase !== 'PLAYING') startGame();
      else if (e.code === 'Space' && isArena && sRef.current.dashCd <= 0) {
        const s = sRef.current;
        const dx = (keysRef.current['KeyD'] || keysRef.current['ArrowRight'] ? 1 : 0) - (keysRef.current['KeyA'] || keysRef.current['ArrowLeft'] ? 1 : 0);
        const dy = (keysRef.current['KeyS'] || keysRef.current['ArrowDown'] ? 1 : 0) - (keysRef.current['KeyW'] || keysRef.current['ArrowUp'] ? 1 : 0);
        s.px = Math.max(30, Math.min(930, s.px + (dx || 1) * 85));
        s.py = Math.max(30, Math.min(510, s.py + dy * 85));
        s.dashCd = 0.7;
        sound.flip();
      }
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [game.id, isArena]);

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
      const keys = keysRef.current;
      const gp = gpRef.current;
      const tc = touchRef.current;

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        s.fireCd = Math.max(0, s.fireCd - dt);
        s.dashCd = Math.max(0, s.dashCd - dt);

        if (isTargets) {
          s.timer -= dt;
          if (s.timer <= 0) finish();
          s.spawnCd -= dt;
          if (s.spawnCd <= 0 && s.enemies.length < 5) {
            s.enemies.push({
              x: 90 + Math.random() * (w - 180),
              y: 90 + Math.random() * (h - 180),
              vx: (Math.random() - 0.5) * (game.variant === 'sniper' ? 50 : 110),
              vy: (Math.random() - 0.5) * 40,
              r: game.variant === 'sniper' ? 20 : 28,
              hp: 1,
              maxHp: 1,
              color: '#EF4444',
            });
            s.spawnCd = 0.72;
          }
          s.enemies.forEach((e) => {
            e.x += e.vx * dt;
            e.y += e.vy * dt;
            if (e.x < 50 || e.x > w - 50) e.vx *= -1;
            if (e.y < 60 || e.y > h - 60) e.vy *= -1;
          });
        } else {
          const mvX = ((keys['KeyD'] || keys['ArrowRight'] || gp.right || tc?.right) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft'] || gp.left || tc?.left) ? 1 : 0);
          const mvY = ((keys['KeyS'] || keys['ArrowDown'] || gp.down || tc?.down) ? 1 : 0) - ((keys['KeyW'] || keys['ArrowUp'] || gp.up || tc?.up) ? 1 : 0);

          if (isAsteroid) {
            s.pAng += mvX * dt * 4.2;
            if (keys['KeyW'] || keys['ArrowUp']) {
              s.pvx += Math.cos(s.pAng) * 280 * dt;
              s.pvy += Math.sin(s.pAng) * 280 * dt;
            }
            s.pvx *= Math.exp(-0.9 * dt);
            s.pvy *= Math.exp(-0.9 * dt);
            s.px = (s.px + s.pvx * dt + w) % w;
            s.py = (s.py + s.pvy * dt + h) % h;
            if (keys['Space'] || mouseRef.current.down || gp.actionA) shootBullet();
          } else if (isShmup) {
            s.px = Math.max(32, Math.min(w - 32, s.px + mvX * 360 * dt));
            s.py = Math.max(240, Math.min(h - 32, s.py + mvY * 300 * dt));
            if (mouseRef.current.down || keys['Space'] || gp.actionA || true) shootBullet();
          } else {
            s.px = Math.max(30, Math.min(w - 30, s.px + mvX * 290 * dt));
            s.py = Math.max(30, Math.min(h - 30, s.py + mvY * 290 * dt));
            s.pAng = Math.atan2(mouseRef.current.y - s.py, mouseRef.current.x - s.px);
            if (mouseRef.current.down || gp.actionA || tc?.action) shootBullet();
          }

          // Spawn enemies
          s.spawnCd -= dt;
          if (s.spawnCd <= 0) {
            s.wave = 1 + Math.floor(s.score / 800);
            setWave(s.wave);
            const side = Math.floor(Math.random() * 4);
            const ex = isShmup ? 60 + Math.random() * (w - 120) : side === 0 ? 0 : side === 1 ? w : Math.random() * w;
            const ey = isShmup ? -24 : side === 2 ? 0 : side === 3 ? h : Math.random() * h;
            const r = isAsteroid ? 26 + Math.random() * 14 : 18;
            s.enemies.push({
              x: ex,
              y: ey,
              vx: isShmup ? (Math.random() - 0.5) * 60 : isAsteroid ? (Math.random() - 0.5) * 140 : 0,
              vy: isShmup ? 110 + s.wave * 18 : isAsteroid ? (Math.random() - 0.5) * 140 : 0,
              r,
              hp: game.variant === 'zombie' ? 1 : s.wave >= 3 ? 2 : 1,
              maxHp: s.wave >= 3 ? 2 : 1,
              color: game.variant === 'zombie' ? '#10B981' : game.variant === 'tank' ? '#F59E0B' : '#EF4444',
            });
            s.spawnCd = Math.max(0.28, 0.95 - s.wave * 0.08);
          }

          // Update bullets
          for (let i = s.bullets.length - 1; i >= 0; i--) {
            const b = s.bullets[i];
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (b.life <= 0 || b.x < -10 || b.x > w + 10 || b.y < -10 || b.y > h + 10) {
              s.bullets.splice(i, 1);
              continue;
            }
            if (b.fromPlayer) {
              for (let j = s.enemies.length - 1; j >= 0; j--) {
                const e = s.enemies[j];
                if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + 6) {
                  e.hp -= 1;
                  s.bullets.splice(i, 1);
                  if (e.hp <= 0) {
                    addBurst(e.x, e.y, e.color, 10);
                    s.enemies.splice(j, 1);
                    s.score += isAsteroid ? 120 : 100;
                    setScore(s.score);
                    sound.hit();
                  }
                  break;
                }
              }
            }
          }

          // Update enemies
          for (let i = s.enemies.length - 1; i >= 0; i--) {
            const e = s.enemies[i];
            if (isShmup) {
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              if (e.y > h + 40) s.enemies.splice(i, 1);
            } else if (isAsteroid) {
              e.x = (e.x + e.vx * dt + w) % w;
              e.y = (e.y + e.vy * dt + h) % h;
            } else {
              const ang = Math.atan2(s.py - e.y, s.px - e.x);
              const spd = 85 + s.wave * 10;
              e.x += Math.cos(ang) * spd * dt;
              e.y += Math.sin(ang) * spd * dt;
            }
            if (Math.hypot(e.x - s.px, e.y - s.py) < e.r + 16) {
              addBurst(e.x, e.y, '#EF4444', 12);
              s.enemies.splice(i, 1);
              s.hp -= 20;
              setHp(Math.max(0, s.hp));
              sound.crash();
              if (s.hp <= 0) finish();
            }
          }
        }

        // Particles
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const pt = s.particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) s.particles.splice(i, 1);
        }
      }

      // === RENDER ===
      ctx.fillStyle = p.bgTo;
      ctx.fillRect(0, 0, w, h);

      // Subtle arena grid
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
      for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

      // Particles
      s.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
      });
      ctx.globalAlpha = 1;

      // Enemies / Targets
      s.enemies.forEach((e) => {
        if (isTargets) {
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.52, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r * 0.24, 0, Math.PI * 2);
          ctx.fillStyle = '#EF4444';
          ctx.fill();
        } else {
          ctx.fillStyle = e.color;
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });

      // Bullets
      s.bullets.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // Player or crosshair
      if (isTargets) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mouseRef.current.x, mouseRef.current.y, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(mouseRef.current.x - 26, mouseRef.current.y);
        ctx.lineTo(mouseRef.current.x + 26, mouseRef.current.y);
        ctx.moveTo(mouseRef.current.x, mouseRef.current.y - 26);
        ctx.lineTo(mouseRef.current.x, mouseRef.current.y + 26);
        ctx.stroke();
      } else {
        ctx.save();
        ctx.translate(s.px, s.py);
        ctx.rotate(isShmup ? -Math.PI / 2 : s.pAng);
        ctx.fillStyle = '#38BDF8';
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 14;
        if (isAsteroid || isShmup) {
          ctx.beginPath();
          ctx.moveTo(18, 0);
          ctx.lineTo(-14, -12);
          ctx.lineTo(-8, 0);
          ctx.lineTo(-14, 12);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.fillRect(6, -3.5, 20, 7);
        }
        ctx.restore();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, game.variant]);

  const handleClickTarget = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const y = ((e.clientY - rect.top) / rect.height) * 540;
    mouseRef.current.x = x;
    mouseRef.current.y = y;
    mouseRef.current.down = true;
    const s = sRef.current;
    if (isTargets && s.phase === 'PLAYING') {
      sound.laser();
      let hit = false;
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i];
        const d = Math.hypot(x - en.x, y - en.y);
        if (d <= en.r + 6) {
          const pts = d < en.r * 0.35 ? 250 : 120;
          s.score += pts;
          setScore(s.score);
          addBurst(en.x, en.y, pts === 250 ? '#F59E0B' : '#38BDF8', 12);
          s.enemies.splice(i, 1);
          sound.score();
          hit = true;
          break;
        }
      }
      if (!hit) sound.bounce();
    }
  };

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mouseRef.current.x = ((e.clientX - r.left) / r.width) * 960;
          mouseRef.current.y = ((e.clientY - r.top) / r.height) * 540;
        }}
        onPointerDown={handleClickTarget}
        onPointerUp={() => { mouseRef.current.down = false; }}
        className="w-full h-full object-contain cursor-crosshair"
      />
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">Score <strong className="text-white text-sm ml-1">{score}</strong></span>
          {!isTargets && <span className="text-[#94A3B8]">HP <strong className="text-[#EF4444] text-sm ml-1">{hp}</strong></span>}
          <span className="text-[#94A3B8]">Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong></span>
        </div>
        {!isTargets ? (
          <div className="flex items-center gap-1 pointer-events-auto bg-[#07090F]/80 px-2 py-1 rounded-lg border border-white/10">
            {(['Rifle', 'Shotgun', 'Laser'] as const).map((wep) => (
              <button
                key={wep}
                type="button"
                onClick={() => setWeapon(wep)}
                className={`px-2 py-1 rounded text-[11px] cursor-pointer ${weapon === wep ? 'bg-[#3B82F6] text-white' : 'text-[#94A3B8] hover:text-white'}`}
              >
                {wep}
              </button>
            ))}
            <span className="ml-2 text-[#A855F7]">Wave {wave}</span>
          </div>
        ) : (
          <div className="bg-[#07090F]/80 px-3 py-2 rounded-lg border border-white/10 text-[#A855F7]">
            Target Blitz · {Math.max(0, Math.ceil(sRef.current.timer))}s
          </div>
        )}
      </div>

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Mission Over' : game.title}</h3>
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
            {phase === 'GAME_OVER' ? 'Deploy Again' : 'Start Mission'}
          </button>
        </div>
      )}
    </div>
  );
}
