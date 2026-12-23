import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

export function ArcadeEngine({ game, onScoreSubmit, gamepadState, touchInput, isPaused }: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [twoPlayer, setTwoPlayer] = useState(false);

  const keysRef = useRef<Record<string, boolean>>({});
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  const twoPRef = useRef(twoPlayer);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;
  twoPRef.current = twoPlayer;

  const isBreaker = game.variant === 'breaker';
  const isSnake = game.variant === 'snake';
  const isPac = game.variant === 'pacmaze';
  const isGrav = game.variant === 'gravflip';
  const isDuel = game.variant === 'duel';
  const isStack = game.variant === 'stack';

  const sRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    score: 0,
    // Breaker
    px: 480,
    pw: 132,
    bx: 480,
    by: 430,
    bvx: 280,
    bvy: -310,
    bricks: [] as { x: number; y: number; w: number; h: number; hp: number; color: string }[],
    // Snake
    snake: [{ x: 16, y: 9 }, { x: 15, y: 9 }, { x: 14, y: 9 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 22, y: 9 },
    tick: 0,
    // Gravity flip
    gy: 390,
    gravDir: 1,
    speed: 350,
    obs: [] as { x: number; y: number; h: number }[],
    spawnT: 0.5,
    // Stack
    blocks: [] as { x: number; w: number; color: string }[],
    curX: 280,
    curW: 260,
    curDir: 1,
    // Duel
    f1x: 240,
    f2x: 720,
    f1hp: 100,
    f2hp: 100,
    f1Atk: 0,
    f2Atk: 0,
    // Pac-Maze
    pacX: 480,
    pacY: 270,
    dots: [] as { x: number; y: number; eaten: boolean }[],
    ghosts: [] as { x: number; y: number; vx: number; vy: number; color: string }[],
  });

  const startGame = () => {
    sound.click();
    const bricks: { x: number; y: number; w: number; h: number; hp: number; color: string }[] = [];
    const cols = 10;
    const rows = 5;
    const rowCols = ['#EF4444', '#F59E0B', '#A855F7', '#3B82F6', '#38BDF8'];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        bricks.push({ x: 64 + c * 84, y: 74 + r * 30, w: 76, h: 22, hp: 1, color: rowCols[r] });
      }
    }

    const dots: { x: number; y: number; eaten: boolean }[] = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 14; c++) {
        dots.push({ x: 86 + c * 60, y: 76 + r * 54, eaten: false });
      }
    }

    sRef.current = {
      phase: 'PLAYING',
      score: 0,
      px: 480,
      pw: 132,
      bx: 480,
      by: 420,
      bvx: (Math.random() > 0.5 ? 1 : -1) * 290,
      bvy: -320,
      bricks,
      snake: [{ x: 16, y: 9 }, { x: 15, y: 9 }, { x: 14, y: 9 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 24, y: 9 },
      tick: 0,
      gy: 410,
      gravDir: 1,
      speed: 350,
      obs: [],
      spawnT: 0.4,
      blocks: [{ x: 350, w: 260, color: '#3B82F6' }],
      curX: 200,
      curW: 260,
      curDir: 1,
      f1x: 240,
      f2x: 720,
      f1hp: 100,
      f2hp: 100,
      f1Atk: 0,
      f2Atk: 0,
      pacX: 480,
      pacY: 270,
      dots,
      ghosts: [
        { x: 140, y: 120, vx: 130, vy: 95, color: '#EF4444' },
        { x: 820, y: 120, vx: -120, vy: 110, color: '#A855F7' },
        { x: 140, y: 420, vx: 115, vy: -115, color: '#38BDF8' },
      ],
    };
    setScore(0);
    setPhase('PLAYING');
  };

  const endGame = (fs?: number) => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = 'GAME_OVER';
    const finalScore = Math.max(0, Math.round(fs ?? s.score));
    setScore(finalScore);
    setPhase('GAME_OVER');
    sound.crash();
    if (finalScore > 0) {
      setBest((prev) => Math.max(prev, finalScore));
      onScoreSubmit(finalScore);
    }
  };

  const stackDrop = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || !isStack) return;
    const prev = s.blocks[s.blocks.length - 1];
    const left = Math.max(prev.x, s.curX);
    const right = Math.min(prev.x + prev.w, s.curX + s.curW);
    const overlap = right - left;
    if (overlap <= 4) {
      endGame(s.score);
      return;
    }
    const colors = ['#38BDF8', '#3B82F6', '#8B5CF6', '#EC4899', '#EF4444'];
    s.blocks.push({ x: left, w: overlap, color: colors[s.blocks.length % colors.length] });
    if (s.blocks.length > 10) s.blocks.shift();
    s.curW = overlap;
    s.curX = s.curDir > 0 ? 120 : 620;
    s.score += 1;
    setScore(s.score);
    sound.score();
  };

  const triggerFlip = () => {
    const s = sRef.current;
    if (s.phase !== 'PLAYING' || !isGrav) return;
    s.gravDir *= -1;
    sound.flip();
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Space') {
        if (sRef.current.phase !== 'PLAYING') { startGame(); return; }
        if (isGrav) triggerFlip();
        if (isStack) stackDrop();
        if (isDuel && sRef.current.f1Atk <= 0) {
          sRef.current.f1Atk = 0.25;
          if (Math.abs(sRef.current.f1x - sRef.current.f2x) < 92) {
            sRef.current.f2hp = Math.max(0, sRef.current.f2hp - 18);
            sRef.current.score += 1;
            setScore(sRef.current.score);
            sound.hit();
            if (sRef.current.f2hp <= 0) {
              sound.win();
              endGame(sRef.current.score);
            }
          }
        }
      }
      if (isSnake && sRef.current.phase === 'PLAYING') {
        const d = sRef.current.dir;
        if ((e.code === 'ArrowUp' || e.code === 'KeyW') && d.y !== 1) sRef.current.nextDir = { x: 0, y: -1 };
        if ((e.code === 'ArrowDown' || e.code === 'KeyS') && d.y !== -1) sRef.current.nextDir = { x: 0, y: 1 };
        if ((e.code === 'ArrowLeft' || e.code === 'KeyA') && d.x !== 1) sRef.current.nextDir = { x: -1, y: 0 };
        if ((e.code === 'ArrowRight' || e.code === 'KeyD') && d.x !== -1) sRef.current.nextDir = { x: 1, y: 0 };
      }
      if (isDuel && e.code === 'Enter' && sRef.current.f2Atk <= 0) {
        sRef.current.f2Atk = 0.25;
        if (Math.abs(sRef.current.f1x - sRef.current.f2x) < 92) {
          sRef.current.f1hp = Math.max(0, sRef.current.f1hp - 15);
          sound.hit();
          if (sRef.current.f1hp <= 0) endGame(sRef.current.score);
        }
      }
    };
    const up = (e: KeyboardEvent) => { keysRef.current[e.code] = false; };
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
      const keys = keysRef.current;
      const gp = gpRef.current;
      const tc = touchRef.current;

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        const lt = keys['ArrowLeft'] || keys['KeyA'] || gp.left || Boolean(tc?.left);
        const rt = keys['ArrowRight'] || keys['KeyD'] || gp.right || Boolean(tc?.right);
        const up = keys['ArrowUp'] || keys['KeyW'] || gp.up || Boolean(tc?.up);
        const dn = keys['ArrowDown'] || keys['KeyS'] || gp.down || Boolean(tc?.down);

        if (isBreaker) {
          s.px = Math.max(s.pw / 2 + 12, Math.min(w - s.pw / 2 - 12, s.px + ((rt ? 1 : 0) - (lt ? 1 : 0)) * 560 * dt));
          s.bx += s.bvx * dt;
          s.by += s.bvy * dt;
          if (s.bx < 16 || s.bx > w - 16) { s.bvx *= -1; sound.bounce(); }
          if (s.by < 16) { s.bvy *= -1; sound.bounce(); }
          if (s.by > h - 56 && s.by < h - 32 && Math.abs(s.bx - s.px) < s.pw / 2 + 8 && s.bvy > 0) {
            s.bvy = -Math.abs(s.bvy) * 1.03;
            s.bvx = (s.bx - s.px) * 5.2;
            sound.bounce();
          }
          for (let i = s.bricks.length - 1; i >= 0; i--) {
            const b = s.bricks[i];
            if (s.bx > b.x && s.bx < b.x + b.w && s.by > b.y && s.by < b.y + b.h) {
              s.bricks.splice(i, 1);
              s.bvy *= -1;
              s.score += 100;
              setScore(s.score);
              sound.coin();
              break;
            }
          }
          if (s.bricks.length === 0) {
            sound.win();
            endGame(s.score + 500);
          }
          if (s.by > h + 20) endGame();
        } else if (isSnake) {
          const boost = keys['Space'] ? 0.055 : 0.105;
          s.tick += dt;
          if (s.tick >= boost) {
            s.tick = 0;
            s.dir = s.nextDir;
            const head = s.snake[0];
            const nx = (head.x + s.dir.x + 32) % 32;
            const ny = (head.y + s.dir.y + 18) % 18;
            if (s.snake.some((seg) => seg.x === nx && seg.y === ny)) {
              endGame();
            } else {
              s.snake.unshift({ x: nx, y: ny });
              if (nx === s.food.x && ny === s.food.y) {
                s.score += 100;
                setScore(s.score);
                sound.coin();
                s.food = { x: Math.floor(Math.random() * 32), y: Math.floor(Math.random() * 18) };
              } else {
                s.snake.pop();
              }
            }
          }
        } else if (isPac) {
          s.pacX = Math.max(24, Math.min(w - 24, s.pacX + ((rt ? 1 : 0) - (lt ? 1 : 0)) * 270 * dt));
          s.pacY = Math.max(24, Math.min(h - 24, s.pacY + ((dn ? 1 : 0) - (up ? 1 : 0)) * 270 * dt));
          s.dots.forEach((d) => {
            if (!d.eaten && Math.hypot(s.pacX - d.x, s.pacY - d.y) < 24) {
              d.eaten = true;
              s.score += 25;
              setScore(s.score);
              sound.coin();
            }
          });
          s.ghosts.forEach((g) => {
            g.x += g.vx * dt;
            g.y += g.vy * dt;
            if (g.x < 30 || g.x > w - 30) g.vx *= -1;
            if (g.y < 30 || g.y > h - 30) g.vy *= -1;
            if (Math.hypot(g.x - s.pacX, g.y - s.pacY) < 28) endGame();
          });
          if (s.dots.every((d) => d.eaten)) { sound.win(); endGame(s.score + 500); }
        } else if (isGrav) {
          s.gy = Math.max(76, Math.min(440, s.gy + s.gravDir * 680 * dt));
          s.speed = Math.min(580, s.speed + dt * 10);
          s.score += s.speed * dt * 0.08;
          s.spawnT -= dt;
          if (s.spawnT <= 0) {
            const top = Math.random() > 0.5;
            s.obs.push({ x: w + 30, y: top ? 60 : 300, h: 165 });
            s.spawnT = Math.max(0.65, 1.2 - s.speed / 950);
          }
          for (let i = s.obs.length - 1; i >= 0; i--) {
            const o = s.obs[i];
            o.x -= s.speed * dt;
            if (180 + 18 > o.x && 180 - 18 < o.x + 28 && s.gy + 18 > o.y && s.gy - 18 < o.y + o.h) endGame();
            if (o.x < -40) s.obs.splice(i, 1);
          }
          setScore(Math.round(s.score));
        } else if (isStack) {
          s.curX += s.curDir * (250 + s.score * 10) * dt;
          if (s.curX < 100 || s.curX + s.curW > w - 100) s.curDir *= -1;
        } else if (isDuel) {
          s.f1Atk = Math.max(0, s.f1Atk - dt);
          s.f2Atk = Math.max(0, s.f2Atk - dt);
          s.f1x = Math.max(80, Math.min(w - 80, s.f1x + ((keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0)) * 310 * dt));
          if (twoPRef.current) {
            s.f2x = Math.max(80, Math.min(w - 80, s.f2x + ((keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0)) * 310 * dt));
          } else {
            const dx = s.f1x - s.f2x;
            if (Math.abs(dx) > 74) s.f2x += Math.sign(dx) * 190 * dt;
            else if (Math.random() < dt * 1.4 && s.f2Atk <= 0) {
              s.f2Atk = 0.25;
              s.f1hp = Math.max(0, s.f1hp - 12);
              sound.hit();
              if (s.f1hp <= 0) endGame(s.score);
            }
          }
        }
      }

      // === RENDER ===
      ctx.fillStyle = p.bgTo;
      ctx.fillRect(0, 0, w, h);

      if (isBreaker) {
        s.bricks.forEach((b) => {
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 5);
          ctx.fill();
        });
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.roundRect(s.px - s.pw / 2, h - 46, s.pw, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (isSnake) {
        ctx.strokeStyle = 'rgba(255,255,255,0.04)';
        for (let x = 0; x < w; x += 30) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
        for (let y = 0; y < h; y += 30) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
        s.snake.forEach((seg, i) => {
          ctx.fillStyle = i === 0 ? '#FFFFFF' : '#34D399';
          ctx.beginPath();
          ctx.roundRect(seg.x * 30 + 2, seg.y * 30 + 2, 26, 26, 6);
          ctx.fill();
        });
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(s.food.x * 30 + 15, s.food.y * 30 + 15, 11, 0, Math.PI * 2);
        ctx.fill();
      } else if (isPac) {
        s.dots.forEach((d) => {
          if (!d.eaten) { ctx.fillStyle = '#FDE68A'; ctx.beginPath(); ctx.arc(d.x, d.y, 4.5, 0, Math.PI * 2); ctx.fill(); }
        });
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(s.pacX, s.pacY, 18, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(s.pacX, s.pacY);
        ctx.fill();
        s.ghosts.forEach((g) => {
          ctx.fillStyle = g.color;
          ctx.beginPath();
          ctx.arc(g.x, g.y, 16, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (isGrav) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(0, 44, w, 16);
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(0, 464, w, 16);
        s.obs.forEach((o) => {
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(o.x, o.y, 28, o.h);
        });
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(160, s.gy - 18, 36, 36, 8);
        ctx.fill();
      } else if (isStack) {
        s.blocks.forEach((b, idx) => {
          ctx.fillStyle = b.color;
          ctx.fillRect(b.x, h - 60 - idx * 34, b.w, 30);
        });
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(s.curX, h - 60 - s.blocks.length * 34, s.curW, 30);
      } else if (isDuel) {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 420, w, 120);
        // HP Bars
        ctx.fillStyle = '#1E293B'; ctx.fillRect(48, 40, 260, 18); ctx.fillRect(w - 308, 40, 260, 18);
        ctx.fillStyle = '#38BDF8'; ctx.fillRect(48, 40, 260 * (s.f1hp / 100), 18);
        ctx.fillStyle = '#EF4444'; ctx.fillRect(w - 308, 40, 260 * (s.f2hp / 100), 18);
        // Fighters
        const drawStick = (x: number, color: string, dir: number, atk: number) => {
          ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(x, 300, 18, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, 318); ctx.lineTo(x, 376); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, 336); ctx.lineTo(x + dir * (atk > 0 ? 58 : 30), 336); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, 376); ctx.lineTo(x - 20, 420); ctx.moveTo(x, 376); ctx.lineTo(x + 20, 420); ctx.stroke();
        };
        drawStick(s.f1x, '#38BDF8', 1, s.f1Atk);
        drawStick(s.f2x, '#EF4444', -1, s.f2Atk);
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
        onPointerMove={(e) => {
          if (isBreaker && sRef.current.phase === 'PLAYING') {
            const r = e.currentTarget.getBoundingClientRect();
            sRef.current.px = Math.max(78, Math.min(882, ((e.clientX - r.left) / r.width) * 960));
          }
        }}
        onPointerDown={() => {
          if (isGrav) triggerFlip();
          if (isStack) stackDrop();
        }}
        className="w-full h-full object-contain cursor-pointer"
      />
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">Score <strong className="text-white text-sm ml-1">{score}</strong></span>
          <span className="text-[#94A3B8]">Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong></span>
        </div>
        {isDuel && (
          <button
            type="button"
            onClick={() => setTwoPlayer((v) => !v)}
            className="pointer-events-auto px-3 py-1.5 rounded-lg bg-[#0F1320]/90 border border-white/15 text-white cursor-pointer"
          >
            {twoPlayer ? 'Mode: 2P Local' : 'Mode: vs CPU'}
          </button>
        )}
      </div>

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white">{phase === 'GAME_OVER' ? 'Game Over' : game.title}</h3>
          {phase === 'GAME_OVER' ? (
            <p className="mt-2 text-[#CBD5E1] font-mono tabular-nums">Score: <strong className="text-[#38BDF8]">{score} {game.scoreUnit}</strong> · Best: {best}</p>
          ) : (
            <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">{game.controls}</p>
          )}
          <button type="button" onClick={startGame} className="mt-6 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold hover:opacity-95 cursor-pointer">
            {phase === 'GAME_OVER' ? 'Play Again' : 'Start Game'}
          </button>
        </div>
      )}
    </div>
  );
}
