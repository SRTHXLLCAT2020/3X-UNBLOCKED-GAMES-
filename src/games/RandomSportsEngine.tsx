import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

interface RandomEnv {
  name: string;
  skyTop: string;
  skyBottom: string;
  ground: string;
  groundLine: string;
  weather: 'none' | 'snow' | 'rain' | 'sparkles';
  gravityMult: number;
  ballType: 'Standard' | 'Giant' | 'Heavy' | 'Hyper' | 'Mini';
  ballRadius: number;
  ballBounce: number;
  ballColor: string;
  netHeight: number;
  goalHeight: number;
  armLength: number;
  slip: number;
  modifierLabel: string;
  playerHat: 'none' | 'cap' | 'helmet' | 'crown' | 'band';
}

interface RagPlayer {
  team: 1 | 2; // 1 = Blue (Left), 2 = Red (Right)
  role: 'front' | 'back';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angVel: number;
  grounded: boolean;
  limbBoost: number; // arm/leg swing timer
  homeX: number;
  bodyScale: number;
}

interface WeatherDrop {
  x: number;
  y: number;
  v: number;
  s: number;
}

const WIN_SCORE = 5;

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateEnv(variant: string): RandomEnv {
  const presets = [
    { name: 'Neon Rooftop', skyTop: '#070B1A', skyBottom: '#1B1145', ground: '#1E293B', groundLine: '#38BDF8', weather: 'sparkles' as const },
    { name: 'Snowy Glacier', skyTop: '#0C1C30', skyBottom: '#1E3A5F', ground: '#CBD5E1', groundLine: '#38BDF8', weather: 'snow' as const },
    { name: 'Storm Arena', skyTop: '#090714', skyBottom: '#2B1340', ground: '#14312B', groundLine: '#34D399', weather: 'rain' as const },
    { name: 'Sunset Beach', skyTop: '#2D1036', skyBottom: '#9A3412', ground: '#D97706', groundLine: '#FDE68A', weather: 'none' as const },
    { name: 'Emerald Floodlight', skyTop: '#061A18', skyBottom: '#0F3D34', ground: '#0F5132', groundLine: '#E2E8F0', weather: 'none' as const },
    { name: 'Midnight Ice', skyTop: '#060D21', skyBottom: '#172554', ground: '#1E3A8A', groundLine: '#93C5FD', weather: 'snow' as const },
  ];
  const base = pick(presets);
  const ballChoices = [
    { type: 'Standard' as const, r: variant === 'football' ? 16 : 18, bounce: 0.86, color: variant === 'basketball' ? '#F97316' : variant === 'volleyball' ? '#F8FAFC' : variant === 'football' ? '#D97706' : '#F8FAFC', grav: 1.0 },
    { type: 'Giant' as const, r: 28, bounce: 0.92, color: variant === 'basketball' ? '#EC4899' : '#38BDF8', grav: 0.78 },
    { type: 'Heavy' as const, r: 17, bounce: 0.72, color: '#64748B', grav: 1.24 },
    { type: 'Hyper' as const, r: 16, bounce: 0.98, color: '#A855F7', grav: 0.86 },
    { type: 'Mini' as const, r: 12, bounce: 0.9, color: '#FACC15', grav: 0.92 },
  ];
  const ball = pick(ballChoices);
  const hats: RandomEnv['playerHat'][] = ['none', 'cap', 'helmet', 'crown', 'band'];
  const netHeight = 148 + Math.floor(Math.random() * 64);
  const goalHeight = 118 + Math.floor(Math.random() * 68);
  const armLength = 34 + Math.floor(Math.random() * 20);
  const slip = base.weather === 'snow' ? 0.965 : base.weather === 'rain' ? 0.94 : 0.88;

  const mods = [base.name];
  if (ball.type !== 'Standard') mods.push(`${ball.type} Ball`);
  if (ball.grav < 0.85) mods.push('Low Gravity');
  else if (ball.grav > 1.15) mods.push('Heavy Gravity');
  if (variant === 'volleyball' && netHeight > 185) mods.push('Tall Net');
  if (variant === 'soccer' && goalHeight > 160) mods.push('Big Goals');
  if (armLength > 48) mods.push('Long Reach');

  return {
    ...base,
    gravityMult: ball.grav,
    ballType: ball.type,
    ballRadius: ball.r,
    ballBounce: ball.bounce,
    ballColor: ball.color,
    netHeight,
    goalHeight,
    armLength,
    slip,
    modifierLabel: mods.join(' · '),
    playerHat: pick(hats),
  };
}

export function RandomSportsEngine({
  game,
  onScoreSubmit,
  gamepadState,
  isPaused,
}: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [p1Score, setP1Score] = useState(0);
  const [p2Score, setP2Score] = useState(0);
  const [playMode, setPlayMode] = useState<'ai' | '2p' | 'solo'>('ai');
  const [roundBanner, setRoundBanner] = useState('');
  const [modifierLabel, setModifierLabel] = useState('');
  const [winnerTeam, setWinnerTeam] = useState<1 | 2 | null>(null);
  const [best, setBest] = useState(() => getUserBestScore(game.id));

  const modeRef = useRef(playMode);
  const pausedRef = useRef(isPaused);
  const gpRef = useRef(gamepadState);
  modeRef.current = playMode;
  pausedRef.current = isPaused;
  gpRef.current = gamepadState;
  const twoPlayer = playMode === '2p';
  const cycleMode = () => setPlayMode((m) => (m === 'ai' ? '2p' : m === '2p' ? 'solo' : 'ai'));

  const variant = game.variant; // 'basketball' | 'soccer' | 'football' | 'volleyball'

  const stateRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    p1Score: 0,
    p2Score: 0,
    env: generateEnv(variant),
    players: [] as RagPlayer[],
    bx: 480,
    by: 170,
    bvx: 0,
    bvy: 0,
    bRot: 0,
    carrierTeam: 0 as 0 | 1 | 2, // football carry mode
    carrierIdx: -1,
    fumbleCd: 0,
    roundResetT: 0,
    flashT: 0,
    drops: [] as WeatherDrop[],
    aiCd: 0.3,
    lastTouchTeam: 0 as 0 | 1 | 2,
    volleyHold: 0,
  });

  const makePlayers = (): RagPlayer[] => {
    const scaleA = 0.9 + Math.random() * 0.24;
    const scaleB = 0.9 + Math.random() * 0.24;
    const yGround = 446;
    if (variant === 'volleyball') {
      return [
        { team: 1, role: 'back', x: 165, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 165, bodyScale: scaleA },
        { team: 1, role: 'front', x: 340, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 340, bodyScale: scaleB },
        { team: 2, role: 'front', x: 620, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 620, bodyScale: scaleB },
        { team: 2, role: 'back', x: 795, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 795, bodyScale: scaleA },
      ];
    }
    return [
      { team: 1, role: 'back', x: 185, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 185, bodyScale: scaleA },
      { team: 1, role: 'front', x: 345, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 345, bodyScale: scaleB },
      { team: 2, role: 'front', x: 615, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 615, bodyScale: scaleB },
      { team: 2, role: 'back', x: 775, y: yGround, vx: 0, vy: 0, angle: 0, angVel: 0, grounded: true, limbBoost: 0, homeX: 775, bodyScale: scaleA },
    ];
  };

  const makeDrops = (env: RandomEnv): WeatherDrop[] => {
    if (env.weather === 'none') return [];
    const count = env.weather === 'rain' ? 68 : 42;
    return Array.from({ length: count }, () => ({
      x: Math.random() * 960,
      y: Math.random() * 540,
      v: env.weather === 'rain' ? 420 + Math.random() * 220 : 48 + Math.random() * 52,
      s: env.weather === 'rain' ? 12 : 2 + Math.random() * 3,
    }));
  };

  const setupRound = (randomize: boolean, serveToTeam?: 1 | 2) => {
    const s = stateRef.current;
    if (randomize) {
      s.env = generateEnv(variant);
      s.drops = makeDrops(s.env);
      setModifierLabel(s.env.modifierLabel);
    }
    s.players = makePlayers();
    s.bx = variant === 'volleyball' ? (serveToTeam === 2 ? 680 : 280) : 480;
    s.by = variant === 'volleyball' ? 175 : 155;
    s.bvx = variant === 'volleyball' ? (serveToTeam === 2 ? -100 : 100) : (Math.random() - 0.5) * 90;
    s.bvy = -80;
    s.bRot = 0;
    s.carrierTeam = 0;
    s.carrierIdx = -1;
    s.fumbleCd = 0;
    s.roundResetT = 0;
    s.volleyHold = 0;
  };

  const jumpTeam = (team: 1 | 2) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING' || s.roundResetT > 0) return;
    sound.jump();
    s.players.forEach((pl) => {
      if (pl.team !== team) return;
      pl.limbBoost = 0.42;
      const forwardSign = team === 1 ? 1 : -1;
      const chaos = (Math.random() - 0.42) * 180;
      if (pl.grounded) {
        pl.grounded = false;
        pl.vy = -(510 + Math.random() * 145) / Math.sqrt(s.env.gravityMult);
        // Chaotic jump lunge!
        if (variant === 'volleyball') {
          pl.vx += (Math.random() - 0.5) * 180;
          pl.angVel = (Math.random() - 0.5) * 9;
        } else if (variant === 'soccer') {
          pl.vx += forwardSign * (110 + Math.random() * 150) + chaos * 0.45;
          pl.angVel = forwardSign * (7.5 + Math.random() * 6.5);
        } else if (variant === 'football') {
          pl.vx += forwardSign * (180 + Math.random() * 165);
          pl.angVel = forwardSign * (6 + Math.random() * 6);
        } else {
          // Basketball jump toward hoop
          pl.vx += forwardSign * (95 + Math.random() * 135) + chaos * 0.35;
          pl.angVel = forwardSign * (4.5 + Math.random() * 5.5);
        }
      } else {
        // Funny mid-air flail kick/boost!
        pl.angVel += forwardSign * 5.5;
        pl.vy -= 95;
      }

      // If team holds football, fling or dash-boost!
      if (variant === 'football' && s.carrierTeam === team && pl.grounded === false) {
        if (Math.random() < 0.25 && s.fumbleCd <= 0) {
          s.bvx = forwardSign * (320 + Math.random() * 140);
          s.bvy = -340;
          s.carrierTeam = 0;
          s.carrierIdx = -1;
          s.fumbleCd = 0.35;
          sound.flip();
        }
      }
    });
  };

  const awardPoint = (scoringTeam: 1 | 2, label: string) => {
    const s = stateRef.current;
    if (s.roundResetT > 0 || s.phase !== 'PLAYING') return;
    sound.score();
    if (scoringTeam === 1) {
      s.p1Score += 1;
      setP1Score(s.p1Score);
    } else {
      s.p2Score += 1;
      setP2Score(s.p2Score);
    }
    s.flashT = 0.55;
    setRoundBanner(label);

    if (s.p1Score >= WIN_SCORE || s.p2Score >= WIN_SCORE) {
      s.phase = 'GAME_OVER';
      const w: 1 | 2 = s.p1Score >= WIN_SCORE ? 1 : 2;
      setWinnerTeam(w);
      setPhase('GAME_OVER');
      sound.win();
      const recorded = Math.max(s.p1Score, w === 1 ? s.p1Score + 1 : s.p1Score);
      setBest((prev) => Math.max(prev, recorded));
      onScoreSubmit(recorded);
    } else {
      s.roundResetT = 1.35;
    }
  };

  const startGame = () => {
    sound.click();
    const s = stateRef.current;
    s.phase = 'PLAYING';
    s.p1Score = 0;
    s.p2Score = 0;
    setP1Score(0);
    setP2Score(0);
    setWinnerTeam(null);
    setRoundBanner('');
    setupRound(true);
    setPhase('PLAYING');
  };

  useEffect(() => {
    setupRound(true);
    const down = (e: KeyboardEvent) => {
      if (['ArrowUp', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space' && stateRef.current.phase !== 'PLAYING') {
        startGame();
        return;
      }
      if (e.code === 'KeyW' || (modeRef.current !== '2p' && e.code === 'Space')) {
        jumpTeam(1);
      }
      if (e.code === 'ArrowUp' && modeRef.current === '2p') {
        jumpTeam(2);
      } else if (e.code === 'ArrowUp' && modeRef.current !== '2p') {
        jumpTeam(1);
      }
    };
    window.addEventListener('keydown', down);
    return () => window.removeEventListener('keydown', down);
  }, [game.id]);

  // Gamepad trigger edge detection
  const lastGpARef = useRef(false);
  useEffect(() => {
    if (gamepadState.actionA && !lastGpARef.current && stateRef.current.phase === 'PLAYING') {
      jumpTeam(1);
    }
    lastGpARef.current = gamepadState.actionA;
  }, [gamepadState.actionA]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let last = performance.now();
    const W = 960;
    const H = 540;
    const GROUND_Y = 468;

    const loop = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000);
      last = now;
      const s = stateRef.current;
      const env = s.env;
      const G = 1040 * env.gravityMult;

      // Update weather particles
      s.drops.forEach((d) => {
        d.y += d.v * dt;
        d.x += (env.weather === 'rain' ? -70 : Math.sin(now * 0.002 + d.s) * 26) * dt;
        if (d.y > H + 10) { d.y = -10; d.x = Math.random() * W; }
        if (d.x < -10) d.x = W + 10;
      });

      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt * 1.5);

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        if (s.roundResetT > 0) {
          s.roundResetT -= dt;
          if (s.roundResetT <= 0) {
            setRoundBanner('');
            setupRound(true, Math.random() > 0.5 ? 1 : 2);
          }
        } else {
          if (s.fumbleCd > 0) s.fumbleCd -= dt;

          // AI controller for Red Team (when in 1P vs AI mode; idle in 1P Solo practice)
          if (modeRef.current === 'ai') {
            s.aiCd -= dt;
            if (s.aiCd <= 0) {
              const nearBall = s.players.some(
                (pl) => pl.team === 2 && Math.hypot(pl.x - s.bx, pl.y - s.by) < 175
              );
              const ballOnRight = s.bx > W * 0.45;
              const chance = variant === 'football' ? 0.58 : nearBall ? 0.72 : ballOnRight ? 0.42 : 0.14;
              if (Math.random() < chance) {
                jumpTeam(2);
              }
              s.aiCd = 0.24 + Math.random() * 0.34;
            }
          }

          // Update Players
          s.players.forEach((pl, idx) => {
            if (pl.limbBoost > 0) pl.limbBoost = Math.max(0, pl.limbBoost - dt);
            pl.vy += G * dt;
            pl.x += pl.vx * dt;
            pl.y += pl.vy * dt;
            pl.angle += pl.angVel * dt;

            // Ground collision
            if (pl.y >= GROUND_Y - 24 * pl.bodyScale) {
              pl.y = GROUND_Y - 24 * pl.bodyScale;
              pl.vy = 0;
              pl.grounded = true;
              pl.vx *= env.slip;
              // Gently spring upright with comical wobble
              pl.angle *= Math.pow(0.08, dt);
              pl.angVel *= Math.pow(0.04, dt);
              // Gentle drift back toward home spot so players never stack in corners forever
              pl.vx += (pl.homeX - pl.x) * dt * 0.9;
            } else {
              pl.angVel *= 0.992;
            }

            // Bounds & Net Barrier
            pl.x = Math.max(46, Math.min(W - 46, pl.x));
            if (variant === 'volleyball') {
              if (pl.team === 1) pl.x = Math.min(W / 2 - 34, pl.x);
              else pl.x = Math.max(W / 2 + 34, pl.x);
            }

            // Player vs Player funny bonks (and football tackles!)
            for (let j = idx + 1; j < s.players.length; j++) {
              const o = s.players[j];
              const dx = o.x - pl.x;
              const dy = o.y - pl.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 42 && dist > 0.1) {
                const nx = dx / dist;
                const ny = dy / dist;
                const push = (42 - dist) * 0.5;
                pl.x -= nx * push;
                o.x += nx * push;
                pl.vx -= nx * 55;
                o.vx += nx * 55;
                // Football tackle fumble!
                if (variant === 'football' && pl.team !== o.team && s.fumbleCd <= 0 && s.carrierTeam !== 0) {
                  if (s.carrierIdx === idx || s.carrierIdx === j) {
                    s.carrierTeam = 0;
                    s.carrierIdx = -1;
                    s.fumbleCd = 0.55;
                    s.bvx = (Math.random() - 0.5) * 420;
                    s.bvy = -380;
                    sound.hit();
                    setRoundBanner('FUMBLE!');
                    setTimeout(() => setRoundBanner((b) => (b === 'FUMBLE!' ? '' : b)), 700);
                  }
                }
              }
            }
          });

          // Update Ball
          if (variant === 'football' && s.carrierTeam !== 0 && s.carrierIdx >= 0) {
            const carrier = s.players[s.carrierIdx];
            s.bx = carrier.x + (carrier.team === 1 ? 18 : -18);
            s.by = carrier.y - 18;
            s.bvx = carrier.vx;
            s.bvy = carrier.vy;
            // Endzone touchdown check!
            if (carrier.team === 1 && carrier.x > W - 92) {
              awardPoint(1, 'BLUE TOUCHDOWN!');
            } else if (carrier.team === 2 && carrier.x < 92) {
              awardPoint(2, 'RED TOUCHDOWN!');
            }
          } else {
            s.bvy += G * 0.78 * dt;
            s.bx += s.bvx * dt;
            s.by += s.bvy * dt;
            s.bRot += s.bvx * dt * 0.015;

            // Player vs Ball collision (arms/legs + head)
            s.players.forEach((pl, idx) => {
              const reach = pl.limbBoost > 0 ? env.armLength : 26;
              const hitY = pl.y - 22 * pl.bodyScale;
              const dx = s.bx - pl.x;
              const dy = s.by - hitY;
              const dist = Math.hypot(dx, dy);
              const minD = env.ballRadius + reach * 0.68;

              if (dist < minD && dist > 0.01) {
                if (variant === 'football') {
                  if (s.fumbleCd <= 0) {
                    s.carrierTeam = pl.team;
                    s.carrierIdx = idx;
                    sound.coin();
                  }
                  return;
                }
                const nx = dx / dist;
                const ny = dy / dist;
                s.bx = pl.x + nx * (minD + 2);
                s.by = hitY + ny * (minD + 2);
                const forwardSign = pl.team === 1 ? 1 : -1;
                const power = pl.limbBoost > 0 ? 540 : 340;
                if (variant === 'basketball') {
                  s.bvx = forwardSign * (240 + Math.random() * 210) + nx * 130;
                  s.bvy = -(370 + Math.random() * 210);
                } else if (variant === 'soccer') {
                  s.bvx = forwardSign * (320 + Math.random() * 260) + pl.vx * 0.45;
                  s.bvy = -(220 + Math.random() * 210);
                } else {
                  // Volleyball arc over the net!
                  s.bvx = forwardSign * (250 + Math.random() * 195);
                  s.bvy = -(430 + Math.random() * 165);
                }
                s.bvx = Math.max(-power * 1.25, Math.min(power * 1.25, s.bvx));
                s.lastTouchTeam = pl.team;
                sound.bounce();
              }
            });

            // Ceiling & walls
            if (s.by < env.ballRadius + 16) {
              s.by = env.ballRadius + 16;
              s.bvy = Math.abs(s.bvy) * env.ballBounce;
            }
            if (s.bx < env.ballRadius + 8) {
              s.bx = env.ballRadius + 8;
              s.bvx = Math.abs(s.bvx) * env.ballBounce;
              sound.bounce();
            }
            if (s.bx > W - env.ballRadius - 8) {
              s.bx = W - env.ballRadius - 8;
              s.bvx = -Math.abs(s.bvx) * env.ballBounce;
              sound.bounce();
            }

            // Volleyball Net collision
            if (variant === 'volleyball') {
              const netTop = GROUND_Y - env.netHeight;
              if (Math.abs(s.bx - W / 2) < env.ballRadius + 8 && s.by > netTop) {
                s.bvx *= -0.82;
                s.bx = s.bx < W / 2 ? W / 2 - env.ballRadius - 9 : W / 2 + env.ballRadius + 9;
                sound.hit();
              }
            }

            // Basketball Hoops (Left rim x=112, Right rim x=848, y=215)
            if (variant === 'basketball') {
              const rimY = 215;
              // Right hoop (Blue scores)
              if (Math.abs(s.bx - 848) < 30 && Math.abs(s.by - rimY) < 22 && s.bvy > 0) {
                awardPoint(1, 'BLUE SCORES!');
              }
              // Left hoop (Red scores)
              if (Math.abs(s.bx - 112) < 30 && Math.abs(s.by - rimY) < 22 && s.bvy > 0) {
                awardPoint(2, 'RED SCORES!');
              }
            }

            // Soccer Goals (left/right mouths)
            if (variant === 'soccer') {
              const goalTop = GROUND_Y - env.goalHeight;
              if (s.bx <= env.ballRadius + 24 && s.by > goalTop) {
                awardPoint(2, 'RED GOAL!');
              } else if (s.bx >= W - env.ballRadius - 24 && s.by > goalTop) {
                awardPoint(1, 'BLUE GOAL!');
              }
            }

            // Ground bounce + Volleyball scoring!
            if (s.by >= GROUND_Y - env.ballRadius) {
              s.by = GROUND_Y - env.ballRadius;
              if (variant === 'volleyball') {
                if (s.bx < W / 2) awardPoint(2, 'RED POINT!');
                else awardPoint(1, 'BLUE POINT!');
              } else {
                s.bvy = -Math.abs(s.bvy) * env.ballBounce;
                s.bvx *= 0.94;
                if (Math.abs(s.bvy) > 90) sound.bounce();
              }
            }
          }
        }
      }

      // === RENDER ===
      const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
      sky.addColorStop(0, env.skyTop);
      sky.addColorStop(1, env.skyBottom);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      // Subtle stadium light beams
      ctx.fillStyle = 'rgba(255,255,255,0.03)';
      ctx.beginPath();
      ctx.moveTo(90, 0); ctx.lineTo(290, GROUND_Y); ctx.lineTo(-40, GROUND_Y); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(870, 0); ctx.lineTo(1000, GROUND_Y); ctx.lineTo(670, GROUND_Y); ctx.fill();

      // Ground surface
      ctx.fillStyle = env.ground;
      ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
      ctx.strokeStyle = env.groundLine;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      // Sport-specific props
      if (variant === 'basketball') {
        const rimY = 215;
        // Left Hoop (Red attacks)
        ctx.fillStyle = '#1E293B'; ctx.fillRect(46, rimY - 70, 14, GROUND_Y - rimY + 70);
        ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3;
        ctx.fillRect(60, rimY - 72, 16, 86); ctx.strokeRect(60, rimY - 72, 16, 86);
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(76, rimY); ctx.lineTo(136, rimY); ctx.stroke();

        // Right Hoop (Blue attacks)
        ctx.fillStyle = '#1E293B'; ctx.fillRect(W - 60, rimY - 70, 14, GROUND_Y - rimY + 70);
        ctx.fillStyle = '#0F172A'; ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 3;
        ctx.fillRect(W - 76, rimY - 72, 16, 86); ctx.strokeRect(W - 76, rimY - 72, 16, 86);
        ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(W - 76, rimY); ctx.lineTo(W - 136, rimY); ctx.stroke();
      } else if (variant === 'soccer') {
        const gTop = GROUND_Y - env.goalHeight;
        // Left Goal
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
        ctx.strokeRect(4, gTop, 36, env.goalHeight);
        // Right Goal
        ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 6;
        ctx.strokeRect(W - 40, gTop, 36, env.goalHeight);
      } else if (variant === 'football') {
        // Yard lines & glowing Endzones
        ctx.fillStyle = 'rgba(56,189,248,0.22)'; ctx.fillRect(0, GROUND_Y - 12, 92, H - GROUND_Y + 12);
        ctx.fillStyle = 'rgba(239,68,68,0.22)'; ctx.fillRect(W - 92, GROUND_Y - 12, 92, H - GROUND_Y + 12);
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
        for (let x = 92; x <= W - 92; x += 96) {
          ctx.beginPath(); ctx.moveTo(x, GROUND_Y); ctx.lineTo(x, H); ctx.stroke();
        }
        ctx.fillStyle = '#38BDF8'; ctx.font = 'bold 14px Outfit, sans-serif'; ctx.fillText('BLUE EZ', 16, GROUND_Y + 34);
        ctx.fillStyle = '#EF4444'; ctx.fillText('RED EZ', W - 74, GROUND_Y + 34);
      } else if (variant === 'volleyball') {
        // Net pole & mesh
        const top = GROUND_Y - env.netHeight;
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(W / 2 - 5, top, 10, env.netHeight);
        ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 1.5;
        for (let y = top + 12; y < GROUND_Y; y += 16) {
          ctx.beginPath(); ctx.moveTo(W / 2 - 6, y); ctx.lineTo(W / 2 + 6, y); ctx.stroke();
        }
      }

      // Players (hilarious floppy ragdoll characters)
      s.players.forEach((pl) => {
        const primary = pl.team === 1 ? '#38BDF8' : '#EF4444';
        const dark = pl.team === 1 ? '#1D4ED8' : '#991B1B';
        ctx.save();
        ctx.translate(pl.x, pl.y);
        ctx.rotate(pl.angle);
        ctx.scale(pl.bodyScale, pl.bodyScale);

        // Legs
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        const kick = pl.limbBoost > 0 ? (pl.team === 1 ? -18 : 18) : 0;
        ctx.beginPath();
        ctx.moveTo(-7, 2); ctx.lineTo(-10 + kick, 22);
        ctx.moveTo(7, 2); ctx.lineTo(10 + kick, 22);
        ctx.stroke();

        // Torso
        ctx.fillStyle = primary;
        ctx.strokeStyle = dark;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-14, -26, 28, 30, 7);
        ctx.fill();
        ctx.stroke();

        // Floppy Arm
        const armAng = pl.limbBoost > 0 ? -1.2 : 0.45;
        ctx.strokeStyle = primary;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(pl.team === 1 ? 10 : -10, -18);
        ctx.lineTo((pl.team === 1 ? 1 : -1) * (10 + Math.cos(armAng) * env.armLength * 0.72), -18 + Math.sin(armAng) * env.armLength * 0.72);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(0, -39, 13, 0, Math.PI * 2);
        ctx.fill();

        // Random character hats!
        if (env.playerHat === 'helmet') {
          ctx.fillStyle = dark;
          ctx.beginPath(); ctx.arc(0, -41, 14, Math.PI, 0); ctx.fill();
        } else if (env.playerHat === 'cap') {
          ctx.fillStyle = dark;
          ctx.fillRect(-13, -51, 26, 8);
        } else if (env.playerHat === 'crown') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(-10, -49); ctx.lineTo(-6, -60); ctx.lineTo(0, -52); ctx.lineTo(6, -60); ctx.lineTo(10, -49);
          ctx.closePath(); ctx.fill();
        } else if (env.playerHat === 'band') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(-13, -46, 26, 4);
        }

        // Goofy eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(pl.team === 1 ? 5 : -5, -40, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Ball
      ctx.save();
      ctx.translate(s.bx, s.by);
      ctx.rotate(s.bRot);
      ctx.fillStyle = env.ballColor;
      ctx.shadowColor = env.ballColor;
      ctx.shadowBlur = 12;
      if (variant === 'football') {
        ctx.beginPath();
        ctx.ellipse(0, 0, env.ballRadius * 1.25, env.ballRadius * 0.78, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, env.ballRadius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-env.ballRadius, 0); ctx.lineTo(env.ballRadius, 0);
        ctx.stroke();
      }
      ctx.restore();

      // Weather overlay
      s.drops.forEach((d) => {
        if (env.weather === 'rain') {
          ctx.strokeStyle = 'rgba(147,197,253,0.45)';
          ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y + d.s); ctx.stroke();
        } else {
          ctx.fillStyle = env.weather === 'snow' ? 'rgba(255,255,255,0.75)' : 'rgba(168,85,247,0.45)';
          ctx.beginPath(); ctx.arc(d.x, d.y, d.s, 0, Math.PI * 2); ctx.fill();
        }
      });

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(255,255,255,${s.flashT * 0.25})`;
        ctx.fillRect(0, 0, W, H);
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, variant]);

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas ref={canvasRef} width={960} height={540} className="w-full h-full object-contain" />

      {/* Scoreboard & Controls Header */}
      <div className="pointer-events-none absolute top-3.5 left-4 right-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 bg-[#07090F]/82 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/10 font-mono tabular-nums">
          <span className="text-[#38BDF8] font-bold text-lg">{p1Score}</span>
          <span className="text-[#64748B] text-xs">FIRST TO {WIN_SCORE}</span>
          <span className="text-[#EF4444] font-bold text-lg">{p2Score}</span>
        </div>

        <div className="hidden md:block bg-[#07090F]/80 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-white/10 text-xs text-[#CBD5E1]">
          {modifierLabel}
        </div>

        <button
          type="button"
          onClick={cycleMode}
          className="pointer-events-auto px-3 py-1.5 rounded-xl bg-[#0F1320]/90 border border-white/15 hover:border-[#38BDF8] text-xs font-semibold text-white cursor-pointer"
        >
          {playMode === '2p' ? '2P Local (W / ↑)' : playMode === 'solo' ? '1P Solo Practice' : '1P vs AI'}
        </button>
      </div>

      {/* Goal / Touchdown / Point Banner */}
      {roundBanner && phase === 'PLAYING' && (
        <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 px-6 py-2.5 rounded-2xl bg-[#07090F]/88 border border-white/20 font-display text-2xl sm:text-4xl font-black text-white shadow-2xl">
          {roundBanner}
        </div>
      )}

      {/* Oversized Touchscreen Buttons during play */}
      {phase === 'PLAYING' && (
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between">
          <button
            type="button"
            onPointerDown={() => jumpTeam(1)}
            className="pointer-events-auto px-5 py-3.5 rounded-2xl bg-[#38BDF8]/80 hover:bg-[#38BDF8] border border-white/30 text-[#07090F] font-display font-extrabold text-sm active:scale-95 shadow-lg cursor-pointer"
          >
            BLUE JUMP (W)
          </button>
          {twoPlayer && (
            <button
              type="button"
              onPointerDown={() => jumpTeam(2)}
              className="pointer-events-auto px-5 py-3.5 rounded-2xl bg-[#EF4444]/85 hover:bg-[#EF4444] border border-white/30 text-white font-display font-extrabold text-sm active:scale-95 shadow-lg cursor-pointer"
            >
              RED JUMP (↑)
            </button>
          )}
        </div>
      )}

      {/* Title & Winner Overlay */}
      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-black text-white">
            {phase === 'GAME_OVER'
              ? winnerTeam === 1
                ? 'Blue Team Wins!'
                : twoPlayer
                ? 'Red Team Wins!'
                : 'AI Team Wins!'
              : game.title}
          </h3>
          {phase === 'GAME_OVER' ? (
            <p className="mt-2 font-mono tabular-nums text-lg text-[#CBD5E1]">
              <strong className="text-[#38BDF8]">{p1Score}</strong> — <strong className="text-[#EF4444]">{p2Score}</strong> · Best: {best}
            </p>
          ) : (
            <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">
              {game.controls}
            </p>
          )}
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={startGame}
              className="px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold hover:opacity-95 cursor-pointer"
            >
              {phase === 'GAME_OVER' ? 'Rematch' : 'Play Now'}
            </button>
            <button
              type="button"
              onClick={cycleMode}
              className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/18 text-white font-semibold text-sm cursor-pointer"
            >
              Mode: {playMode === '2p' ? '2P Local' : playMode === 'solo' ? '1P Solo' : '1P vs AI'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
