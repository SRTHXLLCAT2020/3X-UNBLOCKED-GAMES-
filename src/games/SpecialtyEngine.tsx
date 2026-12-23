import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

// 1. GRAPPLE / STICKMAN HOOK ENGINE
function GrappleGame({ game, onScoreSubmit }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    x: 160,
    y: 260,
    vx: 240,
    vy: -120,
    camX: 0,
    anchor: null as { x: number; y: number; len: number } | null,
    anchors: [] as { x: number; y: number }[],
    holding: false,
    score: 0,
  });

  const start = () => {
    sound.click();
    const anchors = Array.from({ length: 40 }, (_, i) => ({
      x: 240 + i * 210,
      y: 95 + (i % 3) * 44,
    }));
    sRef.current = {
      phase: 'PLAYING',
      x: 140,
      y: 240,
      vx: 250,
      vy: -140,
      camX: 0,
      anchor: null,
      anchors,
      holding: false,
      score: 0,
    };
    setScore(0);
    setPhase('PLAYING');
  };

  const attachNearest = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.holding = true;
    const candidates = s.anchors.filter((a) => a.x > s.x - 120 && a.x < s.x + 360);
    if (candidates.length === 0) return;
    candidates.sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y));
    const bestA = candidates[0];
    s.anchor = { x: bestA.x, y: bestA.y, len: Math.max(90, Math.hypot(bestA.x - s.x, bestA.y - s.y)) };
    sound.flip();
  };

  const release = () => {
    const s = sRef.current;
    s.holding = false;
    if (s.anchor) {
      s.anchor = null;
      s.vx = Math.max(s.vx, 220);
      s.vy -= 65;
    }
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        if (sRef.current.phase !== 'PLAYING') start();
        else if (!e.repeat) attachNearest();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') release();
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = sRef.current;
      const W = 960, H = 540;

      if (s.phase === 'PLAYING') {
        s.vy += 690 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        if (s.anchor) {
          const dx = s.x - s.anchor.x;
          const dy = s.y - s.anchor.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist > s.anchor.len) {
            const nx = dx / dist;
            const ny = dy / dist;
            s.x = s.anchor.x + nx * s.anchor.len;
            s.y = s.anchor.y + ny * s.anchor.len;
            const radial = s.vx * nx + s.vy * ny;
            s.vx -= radial * nx;
            s.vy -= radial * ny;
            s.vx += 45 * dt; // forward pump
          }
        }

        s.camX = Math.max(s.camX, s.x - 240);
        s.score = Math.max(s.score, Math.floor((s.x - 140) / 12));
        setScore(s.score);

        // Extend anchors infinitely
        const lastA = s.anchors[s.anchors.length - 1];
        if (lastA && lastA.x < s.camX + 1200) {
          s.anchors.push({ x: lastA.x + 190 + Math.random() * 55, y: 80 + Math.random() * 140 });
        }

        if (s.y > H + 40) {
          s.phase = 'GAME_OVER';
          sound.crash();
          setPhase('GAME_OVER');
          setBest((prev) => Math.max(prev, s.score));
          onScoreSubmit(s.score);
        }
      }

      ctx.fillStyle = game.palette.bgTo;
      ctx.fillRect(0, 0, W, H);

      // Anchor nodes
      s.anchors.forEach((a) => {
        const ax = a.x - s.camX;
        if (ax < -40 || ax > W + 40) return;
        const active = s.anchor?.x === a.x;
        ctx.fillStyle = active ? '#38BDF8' : '#334155';
        ctx.beginPath(); ctx.arc(ax, a.y, active ? 10 : 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = active ? '#FFFFFF' : '#64748B';
        ctx.lineWidth = 2; ctx.stroke();
      });

      // Rope
      if (s.anchor) {
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.x - s.camX, s.y);
        ctx.lineTo(s.anchor.x - s.camX, s.anchor.y);
        ctx.stroke();
      }

      // Swinger hero
      ctx.fillStyle = game.palette.primary;
      ctx.shadowColor = game.palette.primary;
      ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(s.x - s.camX, s.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.stroke();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id]);

  return (
    <div className="relative w-full h-full bg-[#07090F] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onPointerDown={attachNearest}
        onPointerUp={release}
        onPointerLeave={release}
        className="w-full h-full object-contain cursor-pointer"
      />
      <div className="pointer-events-none absolute top-4 left-4 bg-[#07090F]/80 px-3.5 py-2 rounded-lg border border-white/10 font-mono text-xs tabular-nums">
        Distance <strong className="text-white ml-1">{score}m</strong> · Best <strong className="text-[#38BDF8] ml-1">{Math.max(best, score)}m</strong>
      </div>
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Fell Off!' : game.title}</h3>
          <p className="mt-2 text-sm text-[#CBD5E1] max-w-md">{phase === 'GAME_OVER' ? `Score: ${score}m · Best: ${best}m` : 'Hold Click / Space to latch and swing between anchors!'}</p>
          <button type="button" onClick={start} className="mt-5 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold cursor-pointer">
            {phase === 'GAME_OVER' ? 'Swing Again' : 'Start Swinging'}
          </button>
        </div>
      )}
    </div>
  );
}

// 2. BALLOON TOWER DEFENSE ENGINE
function TowerDefenseGame({ game, onScoreSubmit }: GameEngineProps) {
  const PATH = [
    { x: 0, y: 120 }, { x: 260, y: 120 }, { x: 260, y: 380 },
    { x: 640, y: 380 }, { x: 640, y: 150 }, { x: 960, y: 150 },
  ];
  const PADS = [
    { x: 160, y: 220 }, { x: 360, y: 160 }, { x: 360, y: 280 },
    { x: 540, y: 260 }, { x: 740, y: 260 }, { x: 520, y: 455 },
    { x: 160, y: 45 }, { x: 760, y: 65 },
  ];

  const [gold, setGold] = useState(120);
  const [lives, setLives] = useState(15);
  const [score, setScore] = useState(0);
  const [wave, setWave] = useState(1);
  const [towerKind, setTowerKind] = useState<'dart' | 'frost' | 'plasma'>('dart');
  const [towers, setTowers] = useState<{ pad: number; kind: 'dart' | 'frost' | 'plasma'; cd: number }[]>([]);
  const [bloons, setBloons] = useState<{ id: number; seg: number; t: number; hp: number; maxHp: number; speed: number; color: string }[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const idRef = useRef(1);

  const costs = { dart: 40, frost: 65, plasma: 95 };

  const placeTower = (padIdx: number) => {
    if (gameOver || towers.some((t) => t.pad === padIdx)) return;
    const cost = costs[towerKind];
    if (gold < cost) return;
    sound.click();
    setGold((g) => g - cost);
    setTowers((prev) => [...prev, { pad: padIdx, kind: towerKind, cd: 0 }]);
  };

  const reset = () => {
    setGold(120); setLives(15); setScore(0); setWave(1); setTowers([]); setBloons([]); setGameOver(false);
  };

  const posOnPath = (seg: number, t: number) => {
    const a = PATH[seg], b = PATH[Math.min(PATH.length - 1, seg + 1)];
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  };

  useEffect(() => {
    if (gameOver) return;
    const spawner = setInterval(() => {
      const hp = 1 + Math.floor(wave / 2);
      setBloons((prev) => [
        ...prev,
        { id: idRef.current++, seg: 0, t: 0, hp, maxHp: hp, speed: 0.48 + wave * 0.05, color: hp > 2 ? '#A855F7' : hp > 1 ? '#38BDF8' : '#EF4444' },
      ]);
    }, Math.max(550, 1200 - wave * 80));
    return () => clearInterval(spawner);
  }, [wave, gameOver]);

  useEffect(() => {
    if (gameOver) return;
    const tick = setInterval(() => {
      setBloons((prev) => {
        const next: typeof prev = [];
        let leaked = 0;
        prev.forEach((b) => {
          const nt = b.t + b.speed * 0.05;
          if (nt >= 1) {
            if (b.seg + 1 >= PATH.length - 1) leaked += 1;
            else next.push({ ...b, seg: b.seg + 1, t: 0 });
          } else {
            next.push({ ...b, t: nt });
          }
        });
        if (leaked > 0) {
          sound.hit();
          setLives((lv) => {
            const nl = Math.max(0, lv - leaked);
            if (nl === 0) { setGameOver(true); onScoreSubmit(score); }
            return nl;
          });
        }
        // Towers fire at bloons in range
        if (towers.length > 0 && next.length > 0) {
          towers.forEach((tw) => {
            const pad = PADS[tw.pad];
            const range = tw.kind === 'plasma' ? 230 : 185;
            const targetIdx = next.findIndex((b) => {
              const p = posOnPath(b.seg, b.t);
              return Math.hypot(p.x - pad.x, p.y - pad.y) <= range;
            });
            if (targetIdx >= 0 && Math.random() < (tw.kind === 'dart' ? 0.28 : tw.kind === 'plasma' ? 0.36 : 0.22)) {
              const b = next[targetIdx];
              b.hp -= tw.kind === 'plasma' ? 2 : 1;
              if (tw.kind === 'frost') b.speed = Math.max(0.28, b.speed * 0.85);
              if (b.hp <= 0) {
                next.splice(targetIdx, 1);
                sound.coin();
                setGold((g) => g + 14);
                setScore((sc) => {
                  const ns = sc + 50;
                  if (ns % 400 === 0) setWave((w) => w + 1);
                  return ns;
                });
              }
            }
          });
        }
        return next;
      });
    }, 60);
    return () => clearInterval(tick);
  }, [towers, gameOver, score]);

  return (
    <div className="relative w-full h-full bg-[#07090F] flex flex-col items-center justify-center p-3 gap-2 select-none">
      <div className="flex flex-wrap items-center justify-between w-full max-w-4xl gap-2 text-xs font-mono">
        <div className="flex items-center gap-4">
          <span>Gold <strong className="text-[#FACC15]">{gold}</strong></span>
          <span>Lives <strong className="text-[#EF4444]">{lives}</strong></span>
          <span>Wave <strong className="text-[#A855F7]">{wave}</strong></span>
          <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        </div>
        <div className="flex items-center gap-1.5">
          {(['dart', 'frost', 'plasma'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setTowerKind(k)}
              className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer ${towerKind === k ? 'bg-[#3B82F6] text-white font-bold' : 'bg-white/10 text-[#CBD5E1]'}`}
            >
              {k} (${costs[k]})
            </button>
          ))}
          <button type="button" onClick={reset} className="px-2.5 py-1 rounded-lg bg-white/10 text-white cursor-pointer">Reset</button>
        </div>
      </div>

      <svg viewBox="0 0 960 500" className="w-full max-w-4xl rounded-xl border border-white/10 bg-[#0B1221]">
        {/* Winding Track */}
        <polyline
          points={PATH.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="#1E293B"
          strokeWidth="54"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <polyline
          points={PATH.map((p) => `${p.x},${p.y}`).join(' ')}
          fill="none"
          stroke="#38BDF8"
          strokeOpacity="0.35"
          strokeWidth="2"
          strokeDasharray="10 10"
        />
        {/* Build pads */}
        {PADS.map((pad, idx) => {
          const placed = towers.find((t) => t.pad === idx);
          return (
            <g key={idx} onClick={() => placeTower(idx)} className="cursor-pointer">
              <circle cx={pad.x} cy={pad.y} r="24" fill={placed ? '#0F172A' : '#1E293B'} stroke={placed ? (placed.kind === 'plasma' ? '#EF4444' : placed.kind === 'frost' ? '#38BDF8' : '#A855F7') : '#475569'} strokeWidth="3" />
              {placed && <circle cx={pad.x} cy={pad.y} r="10" fill={placed.kind === 'plasma' ? '#EF4444' : placed.kind === 'frost' ? '#38BDF8' : '#A855F7'} />}
              {!placed && <text x={pad.x} y={pad.y + 5} textAnchor="middle" fill="#94A3B8" fontSize="18">+</text>}
            </g>
          );
        })}
        {/* Marching Balloons */}
        {bloons.map((b) => {
          const p = posOnPath(b.seg, b.t);
          return (
            <g key={b.id}>
              <circle cx={p.x} cy={p.y} r="14" fill={b.color} stroke="#FFFFFF" strokeWidth="1.5" />
            </g>
          );
        })}
      </svg>
      {gameOver && (
        <div className="absolute inset-0 bg-[#07090F]/80 flex flex-col items-center justify-center">
          <h3 className="font-display text-3xl font-extrabold text-white">Defense Breached</h3>
          <p className="mt-2 font-mono text-[#38BDF8]">Score: {score} · Wave {wave}</p>
          <button type="button" onClick={reset} className="mt-4 px-6 py-2.5 rounded-xl bg-[#3B82F6] text-white font-bold cursor-pointer">Play Again</button>
        </div>
      )}
    </div>
  );
}

// 3. EGGY CAR / DRIVE MAD HILL BALANCE ENGINE
function EggyDriveGame({ game, onScoreSubmit }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const keysRef = useRef<Record<string, boolean>>({});
  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    x: 120,
    vx: 0,
    eggOff: 0,
    eggVel: 0,
    score: 0,
  });

  const start = () => {
    sound.click();
    sRef.current = { phase: 'PLAYING', x: 120, vx: 0, eggOff: 0, eggVel: 0, score: 0 };
    setScore(0);
    setPhase('PLAYING');
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' && sRef.current.phase !== 'PLAYING') start();
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();
    const terrain = (x: number) => 380 + Math.sin(x * 0.006) * 44 + Math.sin(x * 0.015) * 18;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = sRef.current;
      const W = 960, H = 540;

      if (s.phase === 'PLAYING') {
        const accel = (keysRef.current['ArrowRight'] || keysRef.current['KeyD'] ? 1 : 0) - (keysRef.current['ArrowLeft'] || keysRef.current['KeyA'] ? 1 : 0);
        const slope = (terrain(s.x + 12) - terrain(s.x - 12)) / 24;
        s.vx += (accel * 320 - slope * 210) * dt;
        s.vx *= Math.exp(-1.1 * dt);
        s.x += s.vx * dt;

        // Egg physics on roof!
        s.eggVel += (slope * 180 - accel * 85 - s.eggOff * 4.5) * dt;
        s.eggVel *= Math.exp(-1.8 * dt);
        s.eggOff += s.eggVel * dt;

        s.score = Math.max(s.score, Math.floor((s.x - 120) / 8));
        setScore(s.score);

        if (Math.abs(s.eggOff) > 38) {
          s.phase = 'GAME_OVER';
          sound.crash();
          setPhase('GAME_OVER');
          setBest((prev) => Math.max(prev, s.score));
          onScoreSubmit(s.score);
        }
      }

      const camX = s.x - 260;
      ctx.fillStyle = game.palette.bgTo;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let sx = 0; sx <= W; sx += 12) ctx.lineTo(sx, terrain(camX + sx));
      ctx.lineTo(W, H);
      ctx.fill();
      ctx.strokeStyle = game.palette.primary;
      ctx.lineWidth = 4;
      ctx.stroke();

      const cy = terrain(s.x) - 24;
      const slopeAng = Math.atan((terrain(s.x + 12) - terrain(s.x - 12)) / 24);
      ctx.save();
      ctx.translate(s.x - camX, cy);
      ctx.rotate(slopeAng);
      ctx.fillStyle = game.palette.primary;
      ctx.beginPath(); ctx.roundRect(-34, -18, 68, 28, 8); ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath(); ctx.arc(-20, 14, 12, 0, Math.PI * 2); ctx.arc(20, 14, 12, 0, Math.PI * 2); ctx.fill();
      // Golden Egg cargo!
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.ellipse(s.eggOff, -28, 12, 16, s.eggOff * 0.02, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id]);

  return (
    <div className="relative w-full h-full bg-[#07090F] flex items-center justify-center overflow-hidden select-none">
      <canvas ref={canvasRef} width={960} height={540} className="w-full h-full object-contain" />
      <div className="pointer-events-none absolute top-4 left-4 bg-[#07090F]/80 px-3.5 py-2 rounded-lg border border-white/10 font-mono text-xs tabular-nums">
        Distance <strong className="text-white ml-1">{score}m</strong> · Best <strong className="text-[#38BDF8] ml-1">{Math.max(best, score)}m</strong>
      </div>
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Cargo Dropped!' : game.title}</h3>
          <p className="mt-2 text-sm text-[#CBD5E1]">{phase === 'GAME_OVER' ? `Score: ${score}m` : 'Use Left/Right or A/D to cross hills without dropping the egg!'}</p>
          <button type="button" onClick={start} className="mt-5 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold cursor-pointer">
            {phase === 'GAME_OVER' ? 'Drive Again' : 'Start Drive'}
          </button>
        </div>
      )}
    </div>
  );
}

// 4. TIME-MOVES-WHEN-YOU-MOVE (SUPERHOT) ENGINE
function TimeFreezeGame({ game, onScoreSubmit }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 640, y: 270 });
  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    px: 480,
    py: 270,
    enemies: [] as { x: number; y: number; cd: number }[],
    bullets: [] as { x: number; y: number; vx: number; vy: number; mine: boolean }[],
    score: 0,
    spawnT: 0.3,
  });

  const start = () => {
    sound.click();
    sRef.current = {
      phase: 'PLAYING',
      px: 480,
      py: 270,
      enemies: [{ x: 140, y: 140, cd: 1 }, { x: 820, y: 380, cd: 1.4 }],
      bullets: [],
      score: 0,
      spawnT: 1.2,
    };
    setScore(0);
    setPhase('PLAYING');
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keysRef.current[e.code] = true; };
    const up = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    let last = performance.now();

    const loop = (now: number) => {
      const rawDt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = sRef.current;
      const W = 960, H = 540;

      if (s.phase === 'PLAYING') {
        const mvX = (keysRef.current['KeyD'] || keysRef.current['ArrowRight'] ? 1 : 0) - (keysRef.current['KeyA'] || keysRef.current['ArrowLeft'] ? 1 : 0);
        const mvY = (keysRef.current['KeyS'] || keysRef.current['ArrowDown'] ? 1 : 0) - (keysRef.current['KeyW'] || keysRef.current['ArrowUp'] ? 1 : 0);
        const moving = mvX !== 0 || mvY !== 0;
        const dt = rawDt * (moving ? 1.0 : 0.08); // SIGNATURE: Time moves only when you move!

        s.px = Math.max(24, Math.min(W - 24, s.px + mvX * 260 * rawDt));
        s.py = Math.max(24, Math.min(H - 24, s.py + mvY * 260 * rawDt));

        s.spawnT -= dt;
        if (s.spawnT <= 0 && s.enemies.length < 6) {
          s.enemies.push({ x: Math.random() > 0.5 ? 40 : W - 40, y: 60 + Math.random() * (H - 120), cd: 1.0 });
          s.spawnT = 1.6;
        }

        s.enemies.forEach((e) => {
          const ang = Math.atan2(s.py - e.y, s.px - e.x);
          e.x += Math.cos(ang) * 70 * dt;
          e.y += Math.sin(ang) * 70 * dt;
          e.cd -= dt;
          if (e.cd <= 0) {
            e.cd = 1.5;
            s.bullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 290, vy: Math.sin(ang) * 290, mine: false });
          }
        });

        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 0 || b.x > W || b.y < 0 || b.y > H) { s.bullets.splice(i, 1); continue; }
          if (!b.mine && Math.hypot(b.x - s.px, b.y - s.py) < 18) {
            s.phase = 'GAME_OVER'; sound.crash(); setPhase('GAME_OVER'); onScoreSubmit(s.score);
          } else if (b.mine) {
            const hi = s.enemies.findIndex((e) => Math.hypot(b.x - e.x, b.y - e.y) < 22);
            if (hi >= 0) {
              s.enemies.splice(hi, 1);
              s.bullets.splice(i, 1);
              s.score += 150;
              setScore(s.score);
              sound.hit();
            }
          }
        }
      }

      ctx.fillStyle = '#0A0B12';
      ctx.fillRect(0, 0, W, H);
      s.enemies.forEach((e) => {
        ctx.fillStyle = '#EF4444';
        ctx.beginPath(); ctx.arc(e.x, e.y, 18, 0, Math.PI * 2); ctx.fill();
      });
      s.bullets.forEach((b) => {
        ctx.fillStyle = b.mine ? '#38BDF8' : '#FFFFFF';
        ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath(); ctx.arc(s.px, s.py, 15, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="relative w-full h-full bg-[#07090F] flex items-center justify-center overflow-hidden select-none">
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          mouseRef.current = { x: ((e.clientX - r.left) / r.width) * 960, y: ((e.clientY - r.top) / r.height) * 540 };
        }}
        onPointerDown={() => {
          const s = sRef.current;
          if (s.phase !== 'PLAYING') return;
          const ang = Math.atan2(mouseRef.current.y - s.py, mouseRef.current.x - s.px);
          s.bullets.push({ x: s.px, y: s.py, vx: Math.cos(ang) * 540, vy: Math.sin(ang) * 540, mine: true });
          sound.laser();
        }}
        className="w-full h-full object-contain cursor-crosshair"
      />
      <div className="pointer-events-none absolute top-4 left-4 bg-[#07090F]/80 px-3.5 py-2 rounded-lg border border-white/10 font-mono text-xs">
        Score <strong className="text-[#38BDF8]">{score}</strong> · Stand still to slow time
      </div>
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Shattered' : game.title}</h3>
          <p className="mt-2 text-sm text-[#CBD5E1]">Time only moves when you move. WASD dodge · Click to fire!</p>
          <button type="button" onClick={start} className="mt-5 px-7 py-3 rounded-xl bg-gradient-to-r from-[#EF4444] to-[#8B5CF6] text-white font-display font-bold cursor-pointer">
            {phase === 'GAME_OVER' ? 'Retry' : 'Start'}
          </button>
        </div>
      )}
    </div>
  );
}

// 5. KITCHEN ORDER RUSH (PAPA'S PIZZERIA INSPIRED)
function KitchenOrderGame({ game, onScoreSubmit }: GameEngineProps) {
  const INGREDIENTS = ['Dough', 'Sauce', 'Cheese', 'Pepperoni', 'Basil', 'Pepper'];
  const makeOrder = () => {
    const count = 2 + Math.floor(Math.random() * 2);
    return Array.from({ length: count }, () => INGREDIENTS[Math.floor(Math.random() * INGREDIENTS.length)]);
  };
  const [order, setOrder] = useState<string[]>(makeOrder);
  const [plate, setPlate] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (done) return;
    const t = setInterval(() => {
      setTimeLeft((v) => {
        if (v <= 1) { setDone(true); onScoreSubmit(score); return 0; }
        return v - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [done, score]);

  const addIng = (ing: string) => {
    if (done) return;
    sound.click();
    const next = [...plate, ing];
    setPlate(next);
    if (next.length >= order.length) {
      const ok = order.every((item, i) => next[i] === item);
      if (ok) {
        sound.win();
        const ns = score + 150;
        setScore(ns);
        onScoreSubmit(ns);
      } else {
        sound.crash();
      }
      setPlate([]);
      setOrder(makeOrder());
    }
  };

  return (
    <div className="w-full h-full bg-[#0B0F1A] flex flex-col items-center justify-center p-6 gap-5 text-center select-none">
      <div className="flex items-center gap-6 font-mono text-sm">
        <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        <span>Time <strong className="text-[#EF4444]">{timeLeft}s</strong></span>
      </div>
      <div className="rounded-2xl bg-[#0F1320] border border-white/10 p-5 w-full max-w-md space-y-2">
        <p className="text-xs text-[#94A3B8]">Customer Order (Tap in order):</p>
        <p className="font-display font-bold text-lg text-[#FACC15]">{order.join(' → ')}</p>
        <p className="text-xs text-[#38BDF8]">Your Plate: {plate.length ? plate.join(' → ') : 'Empty'}</p>
      </div>
      <div className="grid grid-cols-3 gap-2.5 w-full max-w-md">
        {INGREDIENTS.map((ing) => (
          <button
            key={ing}
            type="button"
            disabled={done}
            onClick={() => addIng(ing)}
            className="py-3 px-2 rounded-xl bg-[#161C2E] hover:bg-[#3B82F6] border border-white/10 text-white font-semibold text-sm cursor-pointer transition-colors"
          >
            {ing}
          </button>
        ))}
      </div>
      {done && (
        <button type="button" onClick={() => { setScore(0); setTimeLeft(60); setDone(false); setPlate([]); setOrder(makeOrder()); }} className="px-6 py-2.5 rounded-xl bg-[#3B82F6] text-white font-bold cursor-pointer">
          New Shift
        </button>
      )}
    </div>
  );
}

// 6. CREW STEALTH TASKS (AMONG US INSPIRED)
function CrewStealthGame({ game, onScoreSubmit }: GameEngineProps) {
  const [px, setPx] = useState(120);
  const [py, setPy] = useState(250);
  const [tasks, setTasks] = useState([
    { x: 300, y: 120, done: false },
    { x: 640, y: 140, done: false },
    { x: 480, y: 390, done: false },
    { x: 800, y: 310, done: false },
  ]);
  const [bot, setBot] = useState({ x: 520, y: 240, dx: 2.2, dy: 1.8 });
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<'play' | 'win' | 'caught'>('play');

  useEffect(() => {
    if (status !== 'play') return;
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
      const step = 22;
      if (e.key === 'ArrowLeft' || e.key === 'a') setPx((v) => Math.max(24, v - step));
      if (e.key === 'ArrowRight' || e.key === 'd') setPx((v) => Math.min(936, v + step));
      if (e.key === 'ArrowUp' || e.key === 'w') setPy((v) => Math.max(24, v - step));
      if (e.key === 'ArrowDown' || e.key === 's') setPy((v) => Math.min(476, v + step));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [status]);

  useEffect(() => {
    if (status !== 'play') return;
    const t = setInterval(() => {
      setBot((b) => {
        let nx = b.x + b.dx * 2, ny = b.y + b.dy * 2;
        let dx = b.dx, dy = b.dy;
        if (nx < 30 || nx > 930) dx *= -1;
        if (ny < 30 || ny > 470) dy *= -1;
        if (Math.hypot(nx - px, ny - py) < 34) {
          setStatus('caught');
          sound.crash();
        }
        return { x: nx, y: ny, dx, dy };
      });
    }, 30);
    return () => clearInterval(t);
  }, [px, py, status]);

  useEffect(() => {
    if (status !== 'play') return;
    const hitIdx = tasks.findIndex((tk) => !tk.done && Math.hypot(tk.x - px, tk.y - py) < 38);
    if (hitIdx >= 0) {
      sound.coin();
      const nt = tasks.map((tk, i) => (i === hitIdx ? { ...tk, done: true } : tk));
      setTasks(nt);
      const ns = score + 250;
      setScore(ns);
      if (nt.every((tk) => tk.done)) {
        sound.win();
        setStatus('win');
        onScoreSubmit(ns + 500);
      }
    }
  }, [px, py]);

  const restart = () => {
    setPx(120); setPy(250); setScore(0); setStatus('play');
    setTasks([{ x: 300, y: 120, done: false }, { x: 640, y: 140, done: false }, { x: 480, y: 390, done: false }, { x: 800, y: 310, done: false }]);
  };

  return (
    <div className="relative w-full h-full bg-[#07090F] flex flex-col items-center justify-center p-3 gap-2 select-none">
      <div className="text-xs font-mono">
        Score <strong className="text-[#38BDF8]">{score}</strong> · Move with WASD / Arrows to finish glowing tasks & avoid the Red Suspect!
      </div>
      <svg viewBox="0 0 960 500" className="w-full max-w-4xl rounded-xl border border-white/10 bg-[#0B1221]">
        {tasks.map((tk, i) => (
          <circle key={i} cx={tk.x} cy={tk.y} r="20" fill={tk.done ? '#10B981' : '#FACC15'} opacity={tk.done ? 0.35 : 0.9} />
        ))}
        <circle cx={px} cy={py} r="18" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="2.5" />
        <circle cx={bot.x} cy={bot.y} r="20" fill="#EF4444" stroke="#FCA5A5" strokeWidth="2.5" />
      </svg>
      {status !== 'play' && (
        <div className="absolute inset-0 bg-[#07090F]/80 flex flex-col items-center justify-center">
          <h3 className="font-display text-3xl font-extrabold text-white">{status === 'win' ? 'All Tasks Complete!' : 'Caught by Suspect!'}</h3>
          <button type="button" onClick={restart} className="mt-4 px-6 py-2.5 rounded-xl bg-[#3B82F6] text-white font-bold cursor-pointer">Play Again</button>
        </div>
      )}
    </div>
  );
}

export function SpecialtyEngine(props: GameEngineProps) {
  const v = props.game.variant;
  if (v === 'grapple') return <GrappleGame {...props} />;
  if (v === 'td') return <TowerDefenseGame {...props} />;
  if (v === 'eggy') return <EggyDriveGame {...props} />;
  if (v === 'superhot') return <TimeFreezeGame {...props} />;
  if (v === 'kitchen') return <KitchenOrderGame {...props} />;
  return <CrewStealthGame {...props} />;
}
