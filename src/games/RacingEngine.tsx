import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface SkidMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  alpha: number;
}

interface TrafficCar {
  lane: number;
  y: number;
  speed: number;
  color: string;
}

export function RacingEngine({
  game,
  onScoreSubmit,
  gamepadState,
  touchInput,
  isPaused,
}: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [hudExtra, setHudExtra] = useState('');

  const keysRef = useRef<Record<string, boolean>>({});
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;

  const isDrift = game.variant === 'drift' || game.variant === 'hyperdrift' || game.variant === 'grandprix';
  const isMoto = game.variant === 'moto' || game.variant === 'offroad';
  const isHighway = game.variant === 'highway' || game.variant === 'subway';

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    score: 0,
    x: 480,
    y: 410,
    vx: 0,
    vy: 0,
    angle: 0,
    angVel: 0,
    speed: 0,
    driftMult: 1,
    skids: [] as SkidMark[],
    // Moto
    camX: 0,
    bikeX: 160,
    bikeY: 300,
    bikeVy: 0,
    bikeAngle: 0,
    flipAccum: 0,
    grounded: true,
    // Highway
    lane: 1,
    targetX: 480,
    scroll: 0,
    cars: [] as TrafficCar[],
    spawnT: 0,
    // Drag
    gear: 1,
    rpm: 0,
    dist: 0,
    rivalDist: 0,
    greenZone: false,
    timer: 60,
  });

  const startGame = () => {
    sound.click();
    sRef.current = {
      phase: 'PLAYING',
      score: 0,
      x: 480,
      y: 415,
      vx: 0,
      vy: 0,
      angle: 0,
      angVel: 0,
      speed: isHighway ? 320 : 0,
      driftMult: 1,
      skids: [],
      camX: 0,
      bikeX: 140,
      bikeY: 260,
      bikeVy: 0,
      bikeAngle: 0,
      flipAccum: 0,
      grounded: true,
      lane: 1,
      targetX: 480,
      scroll: 0,
      cars: [],
      spawnT: 0.4,
      gear: 1,
      rpm: 0.15,
      dist: 0,
      rivalDist: 0,
      greenZone: false,
      timer: isDrift ? 60 : 90,
    };
    setScore(0);
    setHudExtra('');
    setPhase('PLAYING');
  };

  const endGame = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = 'GAME_OVER';
    const finalScore = Math.max(1, Math.round(s.score));
    setScore(finalScore);
    setPhase('GAME_OVER');
    setBest((prev) => Math.max(prev, finalScore));
    sound.crash();
    onScoreSubmit(finalScore);
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space' && sRef.current.phase !== 'PLAYING') {
        startGame();
        return;
      }
      if (sRef.current.phase === 'PLAYING' && game.variant === 'drag' && e.code === 'Space') {
        const s = sRef.current;
        if (s.rpm >= 0.72 && s.rpm <= 0.94 && s.gear < 6) {
          s.gear += 1;
          s.score += 320;
          s.speed += 110;
          s.rpm = 0.28;
          sound.powerup();
          setHudExtra(`Perfect Shift -> G${s.gear}`);
        } else if (s.gear < 6) {
          s.gear += 1;
          s.rpm = 0.22;
          sound.hit();
          setHudExtra(`Early Shift -> G${s.gear}`);
        }
      }
      if (sRef.current.phase === 'PLAYING' && isHighway) {
        const s = sRef.current;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') s.lane = Math.max(0, s.lane - 1);
        if (e.code === 'ArrowRight' || e.code === 'KeyD') s.lane = Math.min(2, s.lane + 1);
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [game.id, game.variant]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    const p = game.palette;

    const terrainY = (x: number) => {
      const amp = game.variant === 'offroad' ? 78 : 64;
      return 365 + Math.sin(x * 0.0042) * amp + Math.sin(x * 0.0096) * 28;
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      const s = sRef.current;
      const keys = keysRef.current;
      const gp = gpRef.current;
      const tc = touchRef.current;

      const accel = keys['KeyW'] || keys['ArrowUp'] || gp.actionA || Boolean(tc?.up);
      const brake = keys['KeyS'] || keys['ArrowDown'] || gp.actionB || Boolean(tc?.down);
      const left = keys['KeyA'] || keys['ArrowLeft'] || gp.left || Boolean(tc?.left);
      const right = keys['KeyD'] || keys['ArrowRight'] || gp.right || Boolean(tc?.right);
      const handbrake = keys['Space'] || Boolean(tc?.action);

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        if (isDrift) {
          s.timer -= dt;
          if (s.timer <= 0) {
            sound.win();
            s.phase = 'GAME_OVER';
            const fs = Math.round(s.score);
            setScore(fs);
            setPhase('GAME_OVER');
            setBest((prev) => Math.max(prev, fs));
            onScoreSubmit(fs);
          }

          const turn = (right ? 1 : 0) - (left ? 1 : 0);
          const throttle = accel ? 1 : brake ? -0.6 : 0;
          const grip = handbrake ? 2.1 : 6.2;

          s.angle += turn * dt * (handbrake ? 4.4 : 3.2) * (Math.hypot(s.vx, s.vy) > 40 ? 1 : 0.35);
          const fx = Math.cos(s.angle);
          const fy = Math.sin(s.angle);
          s.vx += fx * throttle * 520 * dt;
          s.vy += fy * throttle * 520 * dt;

          // Separate forward/lateral velocity for realistic drift feel
          const fwd = s.vx * fx + s.vy * fy;
          const lat = -s.vx * fy + s.vy * fx;
          const dampedLat = lat * Math.exp(-grip * dt);
          const dampedFwd = fwd * Math.exp(-1.15 * dt);
          s.vx = fx * dampedFwd - fy * dampedLat;
          s.vy = fy * dampedFwd + fx * dampedLat;

          const prevX = s.x;
          const prevY = s.y;
          s.x += s.vx * dt;
          s.y += s.vy * dt;

          // Keep on circuit bounds
          if (s.x < 70 || s.x > w - 70) {
            s.x = Math.max(70, Math.min(w - 70, s.x));
            s.vx *= -0.4;
          }
          if (s.y < 60 || s.y > h - 60) {
            s.y = Math.max(60, Math.min(h - 60, s.y));
            s.vy *= -0.4;
          }

          const slip = Math.abs(dampedLat);
          if (slip > 55 && Math.hypot(s.vx, s.vy) > 100) {
            s.driftMult = Math.min(6, s.driftMult + dt * 1.4);
            s.score += slip * dt * 0.45 * s.driftMult;
            s.skids.push({ x1: prevX, y1: prevY, x2: s.x, y2: s.y, alpha: 0.7 });
            if (s.skids.length > 260) s.skids.shift();
            setHudExtra(`Drift x${s.driftMult.toFixed(1)} · ${Math.ceil(s.timer)}s`);
          } else {
            s.driftMult = Math.max(1, s.driftMult - dt * 1.2);
            setHudExtra(`Time ${Math.ceil(s.timer)}s`);
          }
          setScore(Math.round(s.score));
        } else if (isMoto) {
          const boost = handbrake ? 1.45 : 1;
          s.speed = Math.max(120, Math.min(540 * boost, s.speed + (accel ? 280 : brake ? -240 : -60) * dt));
          s.bikeX += s.speed * dt;
          s.score += s.speed * dt * 0.08;
          const ground = terrainY(s.bikeX);
          const slope = (terrainY(s.bikeX + 8) - terrainY(s.bikeX - 8)) / 16;
          const targetAng = Math.atan(slope);

          if (s.bikeY >= ground - 26) {
            s.bikeY = ground - 26;
            if (s.bikeVy > 0) {
              // Check flip bonus or crash on bad landing
              if (!s.grounded) {
                const flips = Math.floor(Math.abs(s.flipAccum) / (Math.PI * 1.55));
                if (flips > 0) {
                  s.score += flips * 350;
                  sound.powerup();
                  setHudExtra(`${flips}x Flip! +${flips * 350}`);
                }
              }
              s.bikeVy = Math.min(0, s.speed * slope - 20);
            }
            s.grounded = true;
            s.flipAccum = 0;
            s.bikeAngle += (targetAng - s.bikeAngle) * Math.min(1, dt * 8);
            if (slope < -0.3 && s.speed > 260) {
              s.bikeVy = -320;
              s.grounded = false;
              sound.jump();
            }
          } else {
            s.grounded = false;
            s.bikeVy += 720 * dt;
            const tilt = ((right ? 1 : 0) - (left ? 1 : 0)) * dt * 5.2;
            s.bikeAngle += tilt;
            s.flipAccum += tilt;
          }
          s.bikeY += s.bikeVy * dt;
          s.camX = s.bikeX - 240;
          setScore(Math.round(s.score));
        } else if (isHighway) {
          s.speed = Math.min(680, s.speed + (handbrake ? 140 : 18) * dt);
          s.scroll += s.speed * dt;
          s.score += s.speed * dt * 0.14;
          const laneCenters = [w / 2 - 140, w / 2, w / 2 + 140];
          s.targetX = laneCenters[s.lane];
          s.x += (s.targetX - s.x) * Math.min(1, dt * 14);

          s.spawnT -= dt;
          if (s.spawnT <= 0) {
            const lane = Math.floor(Math.random() * 3);
            s.cars.push({
              lane,
              y: -110,
              speed: 140 + Math.random() * 140,
              color: ['#EF4444', '#A855F7', '#F59E0B'][Math.floor(Math.random() * 3)],
            });
            s.spawnT = Math.max(0.45, 1.15 - s.speed / 950);
          }

          for (let i = s.cars.length - 1; i >= 0; i--) {
            const c = s.cars[i];
            c.y += (s.speed - c.speed) * dt;
            const cx = laneCenters[c.lane];
            if (Math.abs(c.y - 420) < 64 && Math.abs(cx - s.x) < 42) {
              endGame();
            }
            if (c.y > h + 100) s.cars.splice(i, 1);
          }
          setScore(Math.round(s.score));
          setHudExtra(`${Math.round(s.speed * 0.34)} mph`);
        } else {
          // Drag Strip X
          s.rpm += dt * (0.45 + s.gear * 0.06);
          if (s.rpm > 1.05) s.rpm = 1.05;
          s.speed = Math.max(80, s.speed + (s.gear * 42) * dt * s.rpm);
          s.dist += s.speed * dt;
          s.rivalDist += (290 + Math.sin(now * 0.002) * 35) * dt;
          if (s.dist >= 2800) {
            if (s.dist >= s.rivalDist) {
              s.score += 1200;
              sound.win();
            }
            s.phase = 'GAME_OVER';
            const fs = Math.round(s.score);
            setScore(fs);
            setPhase('GAME_OVER');
            setBest((prev) => Math.max(prev, fs));
            onScoreSubmit(fs);
          }
          setScore(Math.round(s.score + s.dist * 0.15));
        }
      }

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, p.bgTo);
      bg.addColorStop(1, p.bgFrom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (isDrift) {
        // Outer & inner track circuit
        ctx.fillStyle = '#141926';
        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.roundRect(66, 56, w - 132, h - 112, 86);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = p.bgTo;
        ctx.strokeStyle = p.accent;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.roundRect(230, 175, w - 460, h - 350, 48);
        ctx.fill();
        ctx.stroke();

        // Skid marks
        s.skids.forEach((sk) => {
          ctx.strokeStyle = `rgba(148,163,184,${sk.alpha * 0.45})`;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(sk.x1, sk.y1);
          ctx.lineTo(sk.x2, sk.y2);
          ctx.stroke();
        });

        // Car
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.angle);
        ctx.fillStyle = p.primary;
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.roundRect(-24, -13, 48, 26, 6);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-6, -9, 18, 18);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(-25, -10, 4, 6);
        ctx.fillRect(-25, 4, 4, 6);
        ctx.restore();
      } else if (isMoto) {
        ctx.fillStyle = '#1C1630';
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let sx = 0; sx <= w; sx += 16) {
          ctx.lineTo(sx, terrainY(s.camX + sx));
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 4;
        ctx.stroke();

        // Dirtbike
        ctx.save();
        ctx.translate(s.bikeX - s.camX, s.bikeY);
        ctx.rotate(s.bikeAngle);
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(-20, 14, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(20, 14, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(-20, 14);
        ctx.lineTo(-4, -2);
        ctx.lineTo(14, -4);
        ctx.lineTo(20, 14);
        ctx.stroke();
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(2, -16, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (isHighway) {
        const roadLeft = w / 2 - 220;
        ctx.fillStyle = '#111626';
        ctx.fillRect(roadLeft, 0, 440, h);
        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 4;
        ctx.strokeRect(roadLeft, -4, 440, h + 8);
        // Lane stripes
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 3;
        for (let y = (s.scroll % 80) - 80; y < h; y += 80) {
          ctx.fillStyle = 'rgba(255,255,255,0.32)';
          ctx.fillRect(w / 2 - 72, y, 4, 42);
          ctx.fillRect(w / 2 + 68, y, 4, 42);
        }
        // Traffic
        const laneCenters = [w / 2 - 140, w / 2, w / 2 + 140];
        s.cars.forEach((c) => {
          ctx.fillStyle = c.color;
          ctx.beginPath();
          ctx.roundRect(laneCenters[c.lane] - 24, c.y - 40, 48, 80, 9);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(laneCenters[c.lane] - 18, c.y - 16, 36, 26);
        });
        // Player
        ctx.fillStyle = '#38BDF8';
        ctx.shadowColor = '#38BDF8';
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.roundRect(s.x - 24, 380, 48, 80, 10);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(s.x - 18, 398, 36, 28);
      } else {
        // Drag strip UI
        ctx.fillStyle = '#121626';
        ctx.fillRect(60, 150, w - 120, 90);
        ctx.fillRect(60, 270, w - 120, 90);
        const px = 80 + Math.min(1, s.dist / 2800) * (w - 220);
        const rx = 80 + Math.min(1, s.rivalDist / 2800) * (w - 220);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(px, 175, 64, 36, 8);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(rx, 295, 64, 36, 8);
        ctx.fill();

        // RPM bar
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(220, 425, 520, 28);
        ctx.fillStyle = 'rgba(52,211,153,0.35)';
        ctx.fillRect(220 + 520 * 0.72, 425, 520 * 0.22, 28);
        ctx.fillStyle = s.rpm >= 0.72 && s.rpm <= 0.94 ? '#34D399' : '#38BDF8';
        ctx.fillRect(220, 425, 520 * Math.min(1, s.rpm), 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 14px JetBrains Mono, monospace';
        ctx.fillText(`GEAR ${s.gear} — PRESS SPACE IN GREEN ZONE`, 320, 412);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, game.variant]);

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas ref={canvasRef} width={960} height={540} className="w-full h-full object-contain" />
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">Score <strong className="text-white text-sm ml-1">{score}</strong></span>
          <span className="text-[#94A3B8]">Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong></span>
        </div>
        {hudExtra && (
          <div className="bg-[#07090F]/80 backdrop-blur-sm px-3 py-2 rounded-lg border border-white/10 text-[#A855F7]">
            {hudExtra}
          </div>
        )}
      </div>

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Finish Line' : game.title}</h3>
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
            {phase === 'GAME_OVER' ? 'Race Again' : 'Start Race'}
          </button>
        </div>
      )}
    </div>
  );
}
