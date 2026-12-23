import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface ObjNode { x: number; y: number; done: boolean; kind: 'task' | 'extract' | 'supply' | 'medkit' | 'bomb'; label: string; }
interface GuardBot { x: number; y: number; vx: number; vy: number; r: number; hp: number; color: string; }
interface Shot { x: number; y: number; vx: number; vy: number; life: number; }

interface WallBlock { x: number; y: number; r: number; hp: number; }

export function MissionSurvivalEngine({ game, onScoreSubmit, gamepadState, touchInput, isPaused }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isMission = game.category === 'missions';
  const isStorm = game.variant === 'storm' || game.tuning?.weather === 'storm';
  const isWarmth = game.variant === 'warmth' || game.variant === 'island' || game.tuning?.weather === 'snow';
  const weather = game.tuning?.weather || (isStorm ? 'storm' : isWarmth ? 'snow' : 'clear');
  const speedScale = game.tuning?.speed ?? 1;
  const enemyScale = game.tuning?.enemyScale ?? 1;

  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'STAGE_CLEAR' | 'GAME_OVER' | 'VICTORY'>('TITLE');
  const [score, setScore] = useState(0);
  const [stage, setStage] = useState(1);
  const [hp, setHp] = useState(100);
  const [meter, setMeter] = useState(100); // Timer or Warmth/Oxygen
  const [objectiveText, setObjectiveText] = useState('');
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [rapidFire, setRapidFire] = useState(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 600, y: 270, down: false });
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  const rapidRef = useRef(rapidFire);
  const submitRef = useRef(onScoreSubmit);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;
  rapidRef.current = rapidFire;
  submitRef.current = onScoreSubmit;

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'STAGE_CLEAR' | 'GAME_OVER' | 'VICTORY',
    px: 120,
    py: 270,
    hp: 100,
    meter: 100,
    score: 0,
    stage: 1,
    maxStages: 4,
    zoneRadius: 460,
    zoneX: 480,
    zoneY: 270,
    nodes: [] as ObjNode[],
    guards: [] as GuardBot[],
    shots: [] as Shot[],
    walls: [] as WallBlock[],
    fireCd: 0,
    spawnCd: 0.9,
    waveTimer: 0,
    extractOpen: false,
    briefing: '',
  });

  const buildStage = (st: number) => {
    const s = sRef.current;
    s.stage = st;
    s.px = 96;
    s.py = 270;
    s.shots = [];
    s.walls = [];
    s.fireCd = 0;
    s.extractOpen = false;
    s.zoneRadius = 460;
    s.zoneX = 420 + Math.random() * 140;
    s.zoneY = 220 + Math.random() * 100;

    if (isMission) {
      const nodeCount = 2 + st;
      const v = game.variant;
      const labels =
        v === 'bomb'
          ? ['Defuse Alpha', 'Defuse Bravo', 'Defuse Charlie', 'Defuse Delta', 'Defuse Omega']
          : v === 'hostage' || v === 'rescue'
          ? ['Rescue VIP 1', 'Rescue VIP 2', 'Open Cell 3', 'Save Medic', 'Evac Lead']
          : v === 'heist'
          ? ['Crack Vault', 'Cut Alarm', 'Loot Bags', 'Keycard Desk', 'Laser Grid']
          : v === 'detective'
          ? ['Scan Clue', 'Dust Print', 'Trace Call', 'Vault Log', 'Key Witness']
          : v === 'delivery'
          ? ['Drop Crate A', 'Scan Parcel', 'Express Hub', 'Cargo Dock', 'Final Drop']
          : v === 'treasure'
          ? ['Claim Relic', 'Gold Chest', 'Map Cipher', 'Idol Shrine', 'Crown Vault']
          : v === 'police' || v === 'carchase'
          ? ['Roadblock 1', 'Check Unit', 'Intercept Van', 'Secure Gate', 'Lockdown']
          : v === 'military'
          ? ['Comms Tower', 'Radar Array', 'Supply Depot', 'Bunker Gate', 'Command Core']
          : v === 'escape'
          ? ['Unlock Hatch', 'Breaker Box', 'Vent Grate', 'Access Code', 'Exit Door']
          : ['Hack Terminal', 'Override Node', 'Data Core', 'Security Relay', 'Mainframe'];
      const nodes: ObjNode[] = Array.from({ length: nodeCount }, (_, i) => ({
        x: 220 + Math.random() * 560,
        y: 78 + Math.random() * 380,
        done: false,
        kind: v === 'bomb' ? 'bomb' : 'task',
        label: labels[i % labels.length],
      }));
      nodes.push({ x: 880, y: 270, done: false, kind: 'extract', label: 'Extract' });
      s.nodes = nodes;
      const guardCount = Math.min(10, Math.round((2 + st) * enemyScale));
      s.guards = Array.from({ length: guardCount }, () => ({
        x: 340 + Math.random() * 520,
        y: 60 + Math.random() * 420,
        vx: (Math.random() - 0.5) * (95 + st * 22) * speedScale,
        vy: (Math.random() - 0.5) * (95 + st * 22) * speedScale,
        r: 17,
        hp: st >= 3 ? 2 : 1,
        color: '#EF4444',
      }));
      const baseTimer = game.tuning?.timer ?? 52;
      s.meter = Math.max(26, baseTimer - st * 4);
      const brief = `Stage ${st}/${s.maxStages}: Complete ${nodeCount} objectives, then reach Extraction!`;
      s.briefing = brief;
      setObjectiveText(brief);
    } else {
      // Survival setup
      s.nodes = [
        { x: 260, y: 150, done: false, kind: 'supply', label: isWarmth ? 'Wood' : 'Scrap' },
        { x: 700, y: 380, done: false, kind: 'medkit', label: 'Medkit' },
      ];
      s.guards = Array.from({ length: 3 }, () => ({
        x: Math.random() > 0.5 ? 40 : 920,
        y: 60 + Math.random() * 420,
        vx: 0,
        vy: 0,
        r: 16,
        hp: 1,
        color: '#EF4444',
      }));
      s.meter = 100;
      const brief = isStorm
        ? 'Stay inside the shrinking Blue Safe Zone & survive!'
        : isWarmth
        ? 'Collect glowing supplies to keep warmth & stamina above zero!'
        : 'Survive escalating enemy waves — grab medkits & scrap!';
      s.briefing = brief;
      setObjectiveText(brief);
    }
    setStage(st);
    setMeter(Math.round(s.meter));
  };

  const startGame = () => {
    sound.click();
    sRef.current.hp = 100;
    sRef.current.score = 0;
    sRef.current.phase = 'PLAYING';
    setHp(100);
    setScore(0);
    setRapidFire(false);
    buildStage(1);
    setPhase('PLAYING');
  };

  const nextStage = () => {
    sound.click();
    sRef.current.hp = Math.min(100, sRef.current.hp + 25);
    setHp(Math.round(sRef.current.hp));
    sRef.current.phase = 'PLAYING';
    buildStage(sRef.current.stage + 1);
    setPhase('PLAYING');
  };

  const finishRun = (won: boolean) => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = won ? 'VICTORY' : 'GAME_OVER';
    const finalScore = Math.round(s.score + (won ? 1000 : 0));
    s.score = finalScore;
    setScore(finalScore);
    setPhase(won ? 'VICTORY' : 'GAME_OVER');
    if (won) sound.win();
    else sound.crash();
    if (finalScore > 0) {
      setBest((prev) => Math.max(prev, finalScore));
      submitRef.current(finalScore);
    }
  };

  const buildWall = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || isMission) return;
    if (s.score < 60 || s.walls.length >= 6) return;
    s.score -= 60;
    s.walls.push({ x: s.px, y: s.py, r: 28, hp: 4 });
    setScore(Math.round(s.score));
    sound.bounce();
  };

  const craftMedkit = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || isMission) return;
    if (s.score < 100 || s.hp >= 100) return;
    s.score -= 100;
    s.hp = Math.min(100, s.hp + 30);
    setHp(Math.round(s.hp));
    setScore(Math.round(s.score));
    sound.powerup();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'KeyB' && sRef.current.phase === 'PLAYING' && !isMission) buildWall();
      if (e.code === 'KeyH' && sRef.current.phase === 'PLAYING' && !isMission) craftMedkit();
      if (e.code === 'Space' && sRef.current.phase === 'STAGE_CLEAR') nextStage();
      else if (e.code === 'Space' && (sRef.current.phase === 'TITLE' || sRef.current.phase === 'GAME_OVER' || sRef.current.phase === 'VICTORY')) startGame();
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); };
  }, [game.id, isMission]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    const W = 960;
    const H = 540;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = sRef.current;
      const keys = keysRef.current;
      const gp = gpRef.current;

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        const ti = touchRef.current;
        const mvX = ((keys['KeyD'] || keys['ArrowRight'] || gp.right || ti?.right) ? 1 : 0) - ((keys['KeyA'] || keys['ArrowLeft'] || gp.left || ti?.left) ? 1 : 0);
        const mvY = ((keys['KeyS'] || keys['ArrowDown'] || gp.down || ti?.down) ? 1 : 0) - ((keys['KeyW'] || keys['ArrowUp'] || gp.up || ti?.up) ? 1 : 0);
        s.px = Math.max(24, Math.min(W - 24, s.px + mvX * 265 * dt));
        s.py = Math.max(24, Math.min(H - 24, s.py + mvY * 265 * dt));

        // Shooting
        s.fireCd = Math.max(0, s.fireCd - dt);
        if ((mouseRef.current.down || keys['Space'] || gp.actionA || ti?.action) && s.fireCd <= 0) {
          const ang = Math.atan2(mouseRef.current.y - s.py, mouseRef.current.x - s.px);
          s.shots.push({ x: s.px, y: s.py, vx: Math.cos(ang) * 650, vy: Math.sin(ang) * 650, life: 1.0 });
          s.fireCd = rapidRef.current ? 0.11 : 0.22;
          sound.laser();
        }

        // Mission countdown or Survival meter
        if (isMission) {
          s.meter -= dt;
          if (s.meter <= 0) finishRun(false);
          setMeter(Math.max(0, Math.ceil(s.meter)));
        } else {
          s.score += dt * 12;
          s.waveTimer += dt;
          if (s.waveTimer >= 16) {
            s.waveTimer = 0;
            s.stage += 1;
            setStage(s.stage);
            sound.powerup();
          }
          if (isStorm) {
            s.zoneRadius = Math.max(105, s.zoneRadius - dt * 11);
            if (Math.hypot(s.px - s.zoneX, s.py - s.zoneY) > s.zoneRadius) {
              s.hp -= dt * 14;
              setHp(Math.max(0, Math.round(s.hp)));
              if (s.hp <= 0) finishRun(false);
            }
          }
          if (isWarmth) {
            s.meter -= dt * 4.8;
            if (s.meter <= 0) {
              s.hp -= dt * 12;
              setHp(Math.max(0, Math.round(s.hp)));
              if (s.hp <= 0) finishRun(false);
            }
            setMeter(Math.max(0, Math.round(s.meter)));
          }
          // Continuous wave spawns
          s.spawnCd -= dt;
          if (s.spawnCd <= 0 && s.guards.length < 12) {
            const side = Math.floor(Math.random() * 4);
            const ex = side === 0 ? 0 : side === 1 ? W : Math.random() * W;
            const ey = side === 2 ? 0 : side === 3 ? H : Math.random() * H;
            s.guards.push({ x: ex, y: ey, vx: 0, vy: 0, r: 16, hp: s.stage >= 3 ? 2 : 1, color: '#EF4444' });
            s.spawnCd = Math.max(0.45, 1.45 - s.stage * 0.14);
          }
          setScore(Math.round(s.score));
        }

        // Check objective nodes & pickups
        s.nodes.forEach((n) => {
          if (n.done) return;
          if (Math.hypot(s.px - n.x, s.py - n.y) < 36) {
            if (n.kind === 'extract') {
              if (s.extractOpen) {
                s.score += 400 + Math.round(s.meter * 10);
                setScore(Math.round(s.score));
                if (s.stage >= s.maxStages) {
                  finishRun(true);
                } else {
                  s.phase = 'STAGE_CLEAR';
                  sound.win();
                  setPhase('STAGE_CLEAR');
                }
              }
            } else if (n.kind === 'medkit') {
              s.hp = Math.min(100, s.hp + 30);
              setHp(Math.round(s.hp));
              s.score += 80;
              sound.powerup();
              n.x = 80 + Math.random() * (W - 160);
              n.y = 80 + Math.random() * (H - 160);
            } else if (n.kind === 'supply') {
              s.meter = Math.min(100, s.meter + 38);
              s.score += 120;
              if (s.score >= 500 && !rapidRef.current) setRapidFire(true);
              sound.coin();
              n.x = 80 + Math.random() * (W - 160);
              n.y = 80 + Math.random() * (H - 160);
            } else {
              n.done = true;
              s.score += 250;
              setScore(Math.round(s.score));
              sound.coin();
              const remaining = s.nodes.filter((x) => x.kind !== 'extract' && !x.done).length;
              if (remaining === 0) {
                s.extractOpen = true;
                setObjectiveText('All objectives done — Reach the Green Extraction Zone!');
                sound.powerup();
              } else {
                setObjectiveText(`${remaining} objective${remaining === 1 ? '' : 's'} remaining`);
              }
            }
          }
        });

        // Update bullets
        for (let i = s.shots.length - 1; i >= 0; i--) {
          const sh = s.shots[i];
          sh.x += sh.vx * dt;
          sh.y += sh.vy * dt;
          sh.life -= dt;
          if (sh.life <= 0 || sh.x < 0 || sh.x > W || sh.y < 0 || sh.y > H) {
            s.shots.splice(i, 1);
            continue;
          }
          for (let j = s.guards.length - 1; j >= 0; j--) {
            const g = s.guards[j];
            if (Math.hypot(sh.x - g.x, sh.y - g.y) < g.r + 6) {
              g.hp -= 1;
              s.shots.splice(i, 1);
              if (g.hp <= 0) {
                s.guards.splice(j, 1);
                s.score += 100;
                setScore(Math.round(s.score));
                sound.hit();
              }
              break;
            }
          }
        }

        // Update enemies / guards
        for (let i = s.guards.length - 1; i >= 0; i--) {
          const g = s.guards[i];
          if (isMission) {
            g.x += g.vx * dt;
            g.y += g.vy * dt;
            if (g.x < 28 || g.x > W - 28) g.vx *= -1;
            if (g.y < 28 || g.y > H - 28) g.vy *= -1;
            // Light pull when player gets close
            const d = Math.hypot(s.px - g.x, s.py - g.y);
            if (d < 190 && d > 1) {
              g.x += ((s.px - g.x) / d) * 65 * dt;
              g.y += ((s.py - g.y) / d) * 65 * dt;
            }
          } else {
            const ang = Math.atan2(s.py - g.y, s.px - g.x);
            const spd = (76 + s.stage * 11) * speedScale;
            g.x += Math.cos(ang) * spd * dt;
            g.y += Math.sin(ang) * spd * dt;
          }
          // Defensive base walls block/push back enemies in Survival
          for (let wi = s.walls.length - 1; wi >= 0; wi--) {
            const w = s.walls[wi];
            const dw = Math.hypot(g.x - w.x, g.y - w.y);
            if (dw < w.r + g.r && dw > 0.1) {
              g.x = w.x + ((g.x - w.x) / dw) * (w.r + g.r + 6);
              g.y = w.y + ((g.y - w.y) / dw) * (w.r + g.r + 6);
              w.hp -= dt * 1.4;
              if (w.hp <= 0) s.walls.splice(wi, 1);
            }
          }
          if (Math.hypot(g.x - s.px, g.y - s.py) < g.r + 16) {
            s.hp -= isMission ? 24 : 18;
            setHp(Math.max(0, Math.round(s.hp)));
            g.x -= (s.px - g.x) * 1.4;
            g.y -= (s.py - g.y) * 1.4;
            sound.crash();
            if (s.hp <= 0) finishRun(false);
          }
        }
      }

      // === RENDER ===
      ctx.fillStyle = game.palette.bgTo;
      ctx.fillRect(0, 0, W, H);

      // Subtle tactical grid
      ctx.strokeStyle = 'rgba(255,255,255,0.045)';
      ctx.lineWidth = 1;
      for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

      // Storm shrinking safe ring
      if (isStorm) {
        ctx.fillStyle = 'rgba(139,92,246,0.12)';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.beginPath();
        ctx.arc(s.zoneX, s.zoneY, s.zoneRadius, 0, Math.PI * 2);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      // Weather ambiance particles
      if (weather === 'rain' || weather === 'snow' || weather === 'sunset') {
        ctx.save();
        ctx.strokeStyle = weather === 'rain' ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.25)';
        ctx.fillStyle = weather === 'sunset' ? 'rgba(249,115,22,0.06)' : 'rgba(226,232,240,0.3)';
        if (weather === 'sunset') {
          ctx.fillRect(0, 0, W, H);
        } else {
          for (let i = 0; i < 24; i++) {
            const wx = ((i * 97 + now * (weather === 'rain' ? 0.12 : 0.03)) % W);
            const wy = ((i * 61 + now * (weather === 'rain' ? 0.38 : 0.07)) % H);
            if (weather === 'rain') {
              ctx.beginPath(); ctx.moveTo(wx, wy); ctx.lineTo(wx - 4, wy + 12); ctx.stroke();
            } else {
              ctx.beginPath(); ctx.arc(wx, wy, 2.1, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      // Survival built shield walls
      s.walls.forEach((w) => {
        ctx.save();
        ctx.fillStyle = 'rgba(56,189,248,0.2)';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // Objective Nodes
      s.nodes.forEach((n) => {
        if (n.done) return;
        const color = n.kind === 'extract' ? (s.extractOpen ? '#34D399' : '#475569') : n.kind === 'medkit' ? '#34D399' : n.kind === 'supply' ? '#FACC15' : '#38BDF8';
        ctx.fillStyle = color;
        ctx.globalAlpha = n.kind === 'extract' && !s.extractOpen ? 0.35 : 0.9;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.kind === 'extract' ? 28 : 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px JetBrains Mono, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(n.label, n.x, n.y - 24);
      });
      ctx.textAlign = 'left';

      // Guards / Enemies
      s.guards.forEach((g) => {
        ctx.fillStyle = g.color;
        ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FCA5A5'; ctx.lineWidth = 2; ctx.stroke();
      });

      // Shots
      s.shots.forEach((sh) => {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath(); ctx.arc(sh.x, sh.y, 4.5, 0, Math.PI * 2); ctx.fill();
      });

      // Player
      ctx.fillStyle = '#38BDF8';
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(s.px, s.py, 15, 0, Math.PI * 2); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 2.5; ctx.stroke();

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, isMission, isStorm, isWarmth]);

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
        onPointerDown={() => { mouseRef.current.down = true; }}
        onPointerUp={() => { mouseRef.current.down = false; }}
        onPointerLeave={() => { mouseRef.current.down = false; }}
        onPointerCancel={() => { mouseRef.current.down = false; }}
        className="w-full h-full object-contain cursor-crosshair"
      />

      <div className="pointer-events-none absolute top-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
        <div className="flex items-center gap-3.5 bg-[#07090F]/85 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span>HP <strong className={hp < 35 ? 'text-[#EF4444]' : 'text-[#34D399]'}>{hp}</strong></span>
          <span>{isMission ? 'Time' : isWarmth ? 'Warmth' : 'Wave'} <strong className="text-[#FACC15]">{isMission ? `${meter}s` : isWarmth ? `${meter}%` : stage}</strong></span>
          <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
          {rapidFire && <span className="text-[#A855F7] font-bold">Rapid Fire</span>}
        </div>
        <div className="bg-[#07090F]/85 px-3 py-1.5 rounded-lg border border-white/10 text-[#CBD5E1]">
          {isMission ? `Stage ${stage}/4 · Best ${Math.max(best, score)}` : `Wave ${stage} · Best ${Math.max(best, score)}`}
        </div>
      </div>

      {phase === 'PLAYING' && !isMission && (
        <div className="absolute bottom-3 right-3 flex items-center gap-2 text-[11px] font-mono">
          <button
            type="button"
            onClick={buildWall}
            className="px-2.5 py-1.5 rounded-lg bg-[#07090F]/85 border border-[#38BDF8]/40 text-[#38BDF8] hover:bg-[#38BDF8]/20 cursor-pointer"
          >
            [B] Wall (60)
          </button>
          <button
            type="button"
            onClick={craftMedkit}
            className="px-2.5 py-1.5 rounded-lg bg-[#07090F]/85 border border-[#34D399]/40 text-[#34D399] hover:bg-[#34D399]/20 cursor-pointer"
          >
            [H] Heal (100)
          </button>
        </div>
      )}

      {objectiveText && phase === 'PLAYING' && (
        <div className="pointer-events-none absolute bottom-3 left-4 max-w-[68%] truncate px-3.5 py-1.5 rounded-lg bg-[#07090F]/85 border border-white/10 text-xs text-[#E2E8F0]">
          {objectiveText}
        </div>
      )}

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/76 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
            {phase === 'STAGE_CLEAR' ? `Stage ${stage} Clear!` : phase === 'VICTORY' ? 'Mission Accomplished!' : phase === 'GAME_OVER' ? (isMission ? 'Mission Failed' : 'Survived!') : game.title}
          </h3>
          <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">
            {phase === 'STAGE_CLEAR'
              ? `Score: ${score} · Ready for Stage ${stage + 1}?`
              : phase === 'VICTORY' || phase === 'GAME_OVER'
              ? `Final Score: ${score} ${game.scoreUnit} · Best: ${best}`
              : game.controls}
          </p>
          <button
            type="button"
            onClick={phase === 'STAGE_CLEAR' ? nextStage : startGame}
            className="mt-6 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold hover:opacity-95 cursor-pointer"
          >
            {phase === 'STAGE_CLEAR' ? 'Next Stage' : phase === 'VICTORY' || phase === 'GAME_OVER' ? 'Play Again' : isMission ? 'Start Mission' : 'Start Survival'}
          </button>
        </div>
      )}
    </div>
  );
}
