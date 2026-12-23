import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface TunnelObstacle {
  z: number;
  lane: number; // -1..1 or angle rad
  width: number;
  kind: 'block' | 'boost' | 'ring' | 'gap';
  hit?: boolean;
}

export function TunnelEngine({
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
  const [speedDisplay, setSpeedDisplay] = useState(1);

  const keysRef = useRef<Record<string, boolean>>({});
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;

  const stateRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    playerX: 0,
    playerY: 0,
    velY: 0,
    onGround: true,
    angle: 0,
    score: 0,
    dist: 0,
    speed: 14,
    obstacles: [] as TunnelObstacle[],
    spawnTimer: 0,
    flash: 0,
    slopeCurve: 0,
  });

  const startGame = () => {
    sound.click();
    stateRef.current = {
      phase: 'PLAYING',
      playerX: 0,
      playerY: 0,
      velY: 0,
      onGround: true,
      angle: 0,
      score: 0,
      dist: 0,
      speed: game.variant === 'vortex' ? 18 : game.variant === 'rush' ? 17 : 14,
      obstacles: [],
      spawnTimer: 0.4,
      flash: 0,
      slopeCurve: 0,
    };
    setScore(0);
    setPhase('PLAYING');
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if ((e.code === 'Space' || e.code === 'Enter') && stateRef.current.phase !== 'PLAYING') {
        startGame();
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
  }, [game.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let lastTime = performance.now();

    const isCircular = game.variant === 'vortex' || game.variant === 'rush' || game.variant === 'skydrop';
    const isRun3 = game.variant === 'run3';
    const isRail = game.variant === 'rail';
    const p = game.palette;

    const endRun = () => {
      const s = stateRef.current;
      if (s.phase !== 'PLAYING') return;
      s.phase = 'GAME_OVER';
      s.flash = 1;
      sound.crash();
      const finalScore = Math.max(1, Math.floor(s.score));
      setScore(finalScore);
      setPhase('GAME_OVER');
      setBest((prev) => Math.max(prev, finalScore));
      onScoreSubmit(finalScore);
    };

    const spawnObstacle = (z = 110) => {
      const s = stateRef.current;
      if (isCircular) {
        const angle = Math.random() * Math.PI * 2;
        const kindRoll = Math.random();
        s.obstacles.push({
          z,
          lane: angle,
          width: kindRoll < 0.18 ? 0.6 : 0.72 + Math.random() * 0.5,
          kind: kindRoll < 0.18 ? 'ring' : 'block',
        });
      } else if (isRail) {
        const lanes = [-0.68, 0, 0.68];
        const lane = lanes[Math.floor(Math.random() * lanes.length)];
        const isBonus = Math.random() < 0.25;
        s.obstacles.push({ z, lane, width: 0.42, kind: isBonus ? 'boost' : 'block' });
        if (Math.random() < 0.45 && !isBonus) {
          const other = lanes.filter((l) => l !== lane)[Math.floor(Math.random() * 2)];
          s.obstacles.push({ z: z + 2, lane: other, width: 0.42, kind: 'block' });
        }
      } else if (isRun3) {
        const count = Math.random() < 0.4 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          s.obstacles.push({
            z: z + i * 2,
            lane: (Math.random() * 1.4 - 0.7),
            width: 0.46,
            kind: Math.random() < 0.22 ? 'boost' : 'gap',
          });
        }
      } else {
        // Slope
        const lane = Math.random() * 1.7 - 0.85;
        const r = Math.random();
        s.obstacles.push({
          z,
          lane,
          width: r < 0.16 ? 0.34 : 0.32 + Math.random() * 0.24,
          kind: r < 0.16 ? 'boost' : 'block',
        });
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - lastTime) / 1000);
      lastTime = now;

      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h * (isCircular ? 0.5 : 0.38);

      const s = stateRef.current;
      const keys = keysRef.current;
      const gp = gpRef.current;
      const tc = touchRef.current;

      const moveLeft = keys['ArrowLeft'] || keys['KeyA'] || gp.left || Boolean(tc?.left);
      const moveRight = keys['ArrowRight'] || keys['KeyD'] || gp.right || Boolean(tc?.right);
      const jumpPressed = keys['Space'] || keys['ArrowUp'] || keys['KeyW'] || gp.actionA || Boolean(tc?.action);

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        const steerInput = gp.connected && Math.abs(gp.axisX) > 0.25 ? gp.axisX : (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        s.speed = Math.min(34, s.speed + dt * 0.42);
        s.dist += s.speed * dt;
        s.score += s.speed * dt * (game.variant === 'slope' ? 0.35 : 2.1);

        if (isCircular) {
          s.angle += steerInput * dt * 2.95;
        } else if (isRail) {
          const targetX = steerInput * 0.72;
          s.playerX += (targetX - s.playerX) * Math.min(1, dt * 11);
        } else {
          s.slopeCurve = Math.sin(s.dist * 0.028) * 0.35;
          s.playerX += steerInput * dt * 2.25;
        }

        // Jump physics
        if (jumpPressed && s.onGround && !isCircular) {
          s.velY = 8.4;
          s.onGround = false;
          sound.jump();
        }
        if (!s.onGround) {
          s.velY -= 22 * dt;
          s.playerY += s.velY * dt;
          if (s.playerY <= 0) {
            s.playerY = 0;
            s.velY = 0;
            s.onGround = true;
          }
        }

        // Slope edge fall check
        if (!isCircular && !isRail && Math.abs(s.playerX) > 1.18) {
          if (isRun3) {
            // Run 3 signature tunnel gravity rotation!
            s.angle += s.playerX > 0 ? Math.PI / 2 : -Math.PI / 2;
            s.playerX = Math.max(-0.82, Math.min(0.82, -s.playerX * 0.65));
            sound.flip();
          } else {
            endRun();
          }
        }

        // Spawn obstacles
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          spawnObstacle(115);
          s.spawnTimer = Math.max(0.24, 0.78 - s.speed * 0.015);
        }

        // Advance obstacles & check collisions
        for (let i = s.obstacles.length - 1; i >= 0; i--) {
          const ob = s.obstacles[i];
          ob.z -= s.speed * dt * 2.2;

          if (!ob.hit && ob.z <= 8.5 && ob.z >= 3.2) {
            if (isCircular) {
              let diff = ((ob.lane - (-s.angle + Math.PI / 2)) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
              if (Math.abs(diff) < ob.width * 0.48) {
                ob.hit = true;
                if (ob.kind === 'ring') {
                  s.score += 120;
                  s.speed += 0.8;
                  sound.coin();
                } else {
                  endRun();
                }
              }
            } else {
              const hitX = Math.abs(s.playerX - ob.lane) < ob.width * 0.56 + 0.14;
              if (hitX && s.playerY < (ob.kind === 'gap' ? 0.25 : 0.75)) {
                ob.hit = true;
                if (ob.kind === 'boost') {
                  s.score += game.variant === 'slope' ? 10 : 90;
                  s.speed = Math.min(36, s.speed + 2.2);
                  sound.powerup();
                } else {
                  endRun();
                }
              }
            }
          }

          if (ob.z < 1) {
            s.obstacles.splice(i, 1);
          }
        }

        setScore(Math.floor(s.score));
        setSpeedDisplay(Math.round((s.speed / 14) * 10) / 10);
      } else if (s.phase === 'TITLE') {
        s.dist += dt * 9;
        s.angle += dt * 0.25;
      }

      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt * 2.8);

      // --- RENDER ---
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, p.bgTo);
      bg.addColorStop(1, p.bgFrom);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Distant starfield
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 42; i++) {
        const sx = ((i * 197 + s.dist * 2.5) % w);
        const sy = ((i * 89) % (h * 0.65));
        ctx.fillRect(sx, sy, 2, 2);
      }

      if (isCircular) {
        const rings = 14;
        for (let i = rings; i >= 1; i--) {
          const z = i * 8 - ((s.dist * 1.9) % 8);
          const scale = 320 / Math.max(8, z);
          const rad = scale * 44;
          const sides = game.variant === 'rush' ? 6 : 8;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(s.angle + (game.variant === 'vortex' ? i * 0.08 : 0));
          ctx.beginPath();
          for (let k = 0; k <= sides; k++) {
            const a = (k / sides) * Math.PI * 2;
            const px = Math.cos(a) * rad;
            const py = Math.sin(a) * rad;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle = i % 2 === 0 ? p.primary : p.accent;
          ctx.globalAlpha = Math.max(0.08, Math.min(0.85, 1 - z / 115));
          ctx.lineWidth = Math.max(1, 3.5 - z / 40);
          ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;

        // Obstacles in circular tunnel
        s.obstacles
          .slice()
          .sort((a, b) => b.z - a.z)
          .forEach((ob) => {
            const scale = 320 / Math.max(4, ob.z);
            const rad = scale * 40;
            const drawAngle = ob.lane + s.angle;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.beginPath();
            ctx.arc(0, 0, rad * 0.92, drawAngle - ob.width / 2, drawAngle + ob.width / 2);
            ctx.strokeStyle = ob.kind === 'ring' ? '#38BDF8' : '#EF4444';
            ctx.lineWidth = Math.max(5, scale * 7);
            ctx.stroke();
            ctx.restore();
          });

        // Player craft at bottom of tunnel
        ctx.save();
        ctx.translate(cx, cy + h * 0.28);
        ctx.fillStyle = '#F8FAFC';
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 18;
        ctx.beginPath();
        ctx.moveTo(0, -14);
        ctx.lineTo(14, 10);
        ctx.lineTo(0, 5);
        ctx.lineTo(-14, 10);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        // Perspective Slope / Run3 / Rail track
        const horizonY = cy;
        const proj = (x: number, y: number, z: number) => {
          const fov = 260;
          const sc = fov / Math.max(4, z);
          const curve = s.slopeCurve * (z / 45) * 40;
          return {
            x: cx + (x * 92 + curve) * sc / 8,
            y: horizonY + (52 - y * 36) * sc / 8 + (z < 12 ? 0 : 0),
            sc: sc / 8,
          };
        };

        // Track deck
        const nearL = proj(-1.18, -0.1, 4);
        const nearR = proj(1.18, -0.1, 4);
        const farL = proj(-1.18, -0.1, 115);
        const farR = proj(1.18, -0.1, 115);

        ctx.beginPath();
        ctx.moveTo(farL.x, farL.y);
        ctx.lineTo(farR.x, farR.y);
        ctx.lineTo(nearR.x, nearR.y);
        ctx.lineTo(nearL.x, nearL.y);
        ctx.closePath();
        ctx.fillStyle = isRun3 ? '#12152E' : '#0B132B';
        ctx.fill();
        ctx.strokeStyle = p.primary;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Moving transverse grid stripes
        const stripeOffset = (s.dist * 2.2) % 8;
        for (let z = 6 + (8 - stripeOffset); z < 112; z += 8) {
          const a = proj(-1.18, -0.1, z);
          const b = proj(1.18, -0.1, z);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = p.primary;
          ctx.globalAlpha = Math.max(0.12, 1 - z / 115) * 0.6;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Longitudinal lane dividers
        const laneXs = isRail ? [-0.68, 0, 0.68] : [-0.4, 0.4];
        laneXs.forEach((lx) => {
          const a = proj(lx, -0.1, 4);
          const b = proj(lx, -0.1, 115);
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(a.x, a.y);
          ctx.strokeStyle = isRail ? p.accent : p.primary;
          ctx.lineWidth = isRail ? 4 : 1.2;
          ctx.globalAlpha = isRail ? 0.85 : 0.35;
          ctx.stroke();
        });
        ctx.globalAlpha = 1;

        // Obstacles
        s.obstacles
          .slice()
          .sort((a, b) => b.z - a.z)
          .forEach((ob) => {
            const left = proj(ob.lane - ob.width / 2, 0, ob.z);
            const right = proj(ob.lane + ob.width / 2, 0, ob.z);
            const bw = Math.max(6, right.x - left.x);
            if (ob.kind === 'gap') {
              ctx.fillStyle = '#04050A';
              ctx.strokeStyle = '#64748B';
              ctx.lineWidth = 1.5;
              ctx.fillRect(left.x, left.y - bw * 0.1, bw, bw * 0.34);
              ctx.strokeRect(left.x, left.y - bw * 0.1, bw, bw * 0.34);
            } else if (ob.kind === 'boost') {
              ctx.fillStyle = '#38BDF8';
              ctx.shadowColor = '#38BDF8';
              ctx.shadowBlur = 12;
              ctx.fillRect(left.x, left.y - bw * 0.12, bw, bw * 0.24);
              ctx.shadowBlur = 0;
            } else {
              const bh = bw * 0.92;
              ctx.fillStyle = '#EF4444';
              ctx.shadowColor = '#EF4444';
              ctx.shadowBlur = 14;
              ctx.fillRect(left.x, left.y - bh, bw, bh);
              ctx.strokeStyle = '#FCA5A5';
              ctx.lineWidth = 1.5;
              ctx.strokeRect(left.x, left.y - bh, bw, bh);
              ctx.shadowBlur = 0;
            }
          });

        // Player sphere/runner
        const pos = proj(s.playerX, s.playerY + 0.15, 6);
        const radius = Math.max(12, pos.sc * 20);
        // Shadow
        const shadowPos = proj(s.playerX, -0.08, 6);
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.ellipse(shadowPos.x, shadowPos.y, radius * 0.9, radius * 0.35, 0, 0, Math.PI * 2);
        ctx.fill();

        const ballGrad = ctx.createRadialGradient(pos.x - radius * 0.3, pos.y - radius * 0.3, 2, pos.x, pos.y, radius);
        ballGrad.addColorStop(0, '#FFFFFF');
        ballGrad.addColorStop(0.4, p.primary);
        ballGrad.addColorStop(1, p.secondary);
        ctx.fillStyle = ballGrad;
        ctx.shadowColor = p.primary;
        ctx.shadowBlur = 22;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(239,68,68,${s.flash * 0.45})`;
        ctx.fillRect(0, 0, w, h);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, game.variant, onScoreSubmit]);

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas ref={canvasRef} width={960} height={540} className="w-full h-full object-contain" />

      {/* Live HUD */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">Score <strong className="text-white text-sm ml-1">{score}</strong></span>
          <span className="text-[#94A3B8]">Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong></span>
        </div>
        <div className="bg-[#07090F]/80 backdrop-blur-sm px-3 py-2 rounded-lg border border-white/10 text-[#A855F7]">
          Speed {speedDisplay.toFixed(1)}x
        </div>
      </div>

      {/* Start / Game Over Overlay */}
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {phase === 'GAME_OVER' ? 'Run Complete' : game.title}
          </h3>
          {phase === 'GAME_OVER' ? (
            <p className="mt-2 text-[#CBD5E1] font-mono tabular-nums text-base">
              Final score: <strong className="text-[#38BDF8]">{score} {game.scoreUnit}</strong> · Best: {best}
            </p>
          ) : (
            <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">{game.controls}</p>
          )}
          <button
            type="button"
            onClick={startGame}
            className="mt-6 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold text-base hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer shadow-lg shadow-blue-950/50"
          >
            {phase === 'GAME_OVER' ? 'Play Again' : 'Start Game'}
          </button>
        </div>
      )}
    </div>
  );
}
