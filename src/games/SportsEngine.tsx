import { useEffect, useRef, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';
import { getUserBestScore } from '../utils/storage';

export function SportsEngine({
  game,
  onScoreSubmit,
  gamepadState,
  touchInput,
  isPaused,
}: GameEngineProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<'TITLE' | 'PLAYING' | 'GAME_OVER'>('TITLE');
  const [score, setScore] = useState(0);
  const [oppScore, setOppScore] = useState(0);
  const [best, setBest] = useState(() => getUserBestScore(game.id));
  const [twoPlayer, setTwoPlayer] = useState(false);
  const [infoText, setInfoText] = useState('');

  const keysRef = useRef<Record<string, boolean>>({});
  const mouseRef = useRef({ x: 480, y: 270, down: false });
  const gpRef = useRef(gamepadState);
  const touchRef = useRef(touchInput);
  const pausedRef = useRef(isPaused);
  const twoPRef = useRef(twoPlayer);
  gpRef.current = gamepadState;
  touchRef.current = touchInput;
  pausedRef.current = isPaused;
  twoPRef.current = twoPlayer;

  const isDuel = game.variant === 'hockey' || game.variant === 'pingpong';

  const stateRef = useRef({
    phase: 'TITLE' as 'TITLE' | 'PLAYING' | 'GAME_OVER',
    score: 0,
    oppScore: 0,
    timer: 60,
    // Hockey / Ping Pong
    p1x: 110,
    p1y: 270,
    p1vx: 0,
    p1vy: 0,
    p2x: 850,
    p2y: 270,
    p2vx: 0,
    p2vy: 0,
    bx: 480,
    by: 270,
    bvx: 260,
    bvy: 150,
    // Hoops / Football / Soccer / Baseball
    shotActive: false,
    shotCharge: 0,
    charging: false,
    hoopX: 770,
    hoopDir: 1,
    streak: 0,
    roundsLeft: 10,
    keeperX: 480,
    keeperDir: 1,
    wrY: 160,
    wrX: 280,
    defX: 520,
    defY: 220,
    down: 1,
    ballCaught: false,
    qbX: 160,
    qbY: 270,
    aimX: 480,
    aimY: 190,
    pitchZ: 0,
    pitchSpeed: 1,
    banner: '',
    bannerT: 0,
  });

  const showBanner = (msg: string) => {
    stateRef.current.banner = msg;
    stateRef.current.bannerT = 1.4;
    setInfoText(msg);
  };

  const resetRound = () => {
    const s = stateRef.current;
    s.bx = game.variant === 'hockey' || game.variant === 'pingpong' ? 480 : game.variant === 'football' ? 160 : game.variant === 'penalty' || game.variant === 'freekick' ? 480 : 190;
    s.by = game.variant === 'hockey' || game.variant === 'pingpong' ? 270 : game.variant === 'penalty' || game.variant === 'freekick' ? 450 : 350;
    s.bvx = (Math.random() > 0.5 ? 1 : -1) * (game.variant === 'pingpong' ? 370 : 280);
    s.bvy = (Math.random() * 2 - 1) * 180;
    s.shotActive = false;
    s.ballCaught = false;
    s.wrX = 240;
    s.wrY = 120 + Math.random() * 260;
    s.defX = 560;
    s.defY = s.wrY + 30;
    s.qbX = 160;
    s.qbY = 270;
    s.pitchZ = 0;
    s.pitchSpeed = 0.8 + Math.random() * 0.55;
  };

  const startGame = () => {
    sound.click();
    stateRef.current = {
      ...stateRef.current,
      phase: 'PLAYING',
      score: 0,
      oppScore: 0,
      timer: game.variant === 'basketball' || game.variant === 'streethoops' ? 60 : 90,
      streak: 0,
      roundsLeft: game.variant === 'penalty' || game.variant === 'freekick' || game.variant === 'baseball' ? 10 : 12,
      down: 1,
      p1x: 120,
      p1y: 270,
      p2x: 840,
      p2y: 270,
      hoopX: 760,
      charging: false,
      shotCharge: 0,
      banner: '',
      bannerT: 0,
    };
    resetRound();
    setScore(0);
    setOppScore(0);
    setInfoText('');
    setPhase('PLAYING');
  };

  const finishGame = (finalScore?: number) => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    s.phase = 'GAME_OVER';
    const fs = Math.max(0, Math.round(finalScore ?? s.score));
    setScore(fs);
    setPhase('GAME_OVER');
    if (fs > 0) {
      sound.win();
      setBest((prev) => Math.max(prev, fs));
      onScoreSubmit(fs);
    }
  };

  const triggerShoot = () => {
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    if (game.variant === 'basketball' || game.variant === 'streethoops') {
      if (!s.shotActive) {
        s.shotActive = true;
        const pwr = Math.max(0.45, Math.min(1.15, s.shotCharge || 0.8));
        s.bx = 190;
        s.by = 340;
        s.bvx = 540 * (0.72 + pwr * 0.36);
        s.bvy = -590 * (0.72 + pwr * 0.34);
        s.shotCharge = 0;
        s.charging = false;
        sound.jump();
      }
    } else if (game.variant === 'penalty' || game.variant === 'freekick') {
      if (!s.shotActive) {
        s.shotActive = true;
        const dx = s.aimX - 480;
        const dy = s.aimY - 450;
        s.bx = 480;
        s.by = 450;
        s.bvx = dx * 1.9;
        s.bvy = dy * 1.9;
        sound.hit();
      }
    } else if (game.variant === 'football') {
      if (!s.shotActive && !s.ballCaught) {
        s.shotActive = true;
        s.bx = s.qbX;
        s.by = s.qbY;
        const dx = mouseRef.current.x - s.qbX;
        const dy = mouseRef.current.y - s.qbY;
        const len = Math.hypot(dx, dy) || 1;
        s.bvx = (dx / len) * 560;
        s.bvy = (dy / len) * 560;
        sound.flip();
      }
    } else if (game.variant === 'baseball') {
      if (s.pitchZ >= 0.72 && s.pitchZ <= 1.06) {
        const accuracy = 1 - Math.abs(s.pitchZ - 0.9) / 0.18;
        const dist = Math.round(180 + accuracy * 320);
        if (dist >= 340) {
          s.score += dist;
          sound.win();
          showBanner(`Home Run! ${dist} ft`);
        } else {
          s.score += Math.round(dist * 0.4);
          sound.hit();
          showBanner(`Hit! ${dist} ft`);
        }
        setScore(s.score);
      } else {
        sound.bounce();
        showBanner('Swing & Miss');
      }
      s.roundsLeft -= 1;
      s.pitchZ = 0;
      if (s.roundsLeft <= 0) finishGame(s.score);
    }
  };

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Space') {
        if (stateRef.current.phase !== 'PLAYING') {
          startGame();
        } else if (game.variant === 'basketball' || game.variant === 'streethoops') {
          stateRef.current.charging = true;
        } else {
          triggerShoot();
        }
      }
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
      if (e.code === 'Space' && (game.variant === 'basketball' || game.variant === 'streethoops') && stateRef.current.charging) {
        triggerShoot();
      }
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

    const loop = (now: number) => {
      const dt = Math.min(0.045, (now - last) / 1000);
      last = now;
      const w = canvas.width;
      const h = canvas.height;
      const s = stateRef.current;
      const keys = keysRef.current;
      const gp = gpRef.current;
      const tc = touchRef.current;

      if (s.bannerT > 0) {
        s.bannerT -= dt;
        if (s.bannerT <= 0) setInfoText('');
      }

      if (s.phase === 'PLAYING' && !pausedRef.current) {
        const up = keys['KeyW'] || (!twoPRef.current && keys['ArrowUp']) || gp.up || Boolean(tc?.up);
        const dn = keys['KeyS'] || (!twoPRef.current && keys['ArrowDown']) || gp.down || Boolean(tc?.down);
        const lt = keys['KeyA'] || (!twoPRef.current && keys['ArrowLeft']) || gp.left || Boolean(tc?.left);
        const rt = keys['KeyD'] || (!twoPRef.current && keys['ArrowRight']) || gp.right || Boolean(tc?.right);

        if (game.variant === 'hockey' || game.variant === 'pingpong') {
          const speed = game.variant === 'pingpong' ? 460 : 420;
          const prev1x = s.p1x;
          const prev1y = s.p1y;
          s.p1y += ((dn ? 1 : 0) - (up ? 1 : 0)) * speed * dt;
          if (game.variant === 'hockey') {
            s.p1x += ((rt ? 1 : 0) - (lt ? 1 : 0)) * speed * dt;
            s.p1x = Math.max(48, Math.min(w / 2 - 28, s.p1x));
          } else {
            s.p1x = 46;
          }
          s.p1y = Math.max(48, Math.min(h - 48, s.p1y));
          s.p1vx = (s.p1x - prev1x) / Math.max(0.008, dt);
          s.p1vy = (s.p1y - prev1y) / Math.max(0.008, dt);

          // P2 or CPU
          if (twoPRef.current) {
            s.p2y += ((keys['ArrowDown'] ? 1 : 0) - (keys['ArrowUp'] ? 1 : 0)) * speed * dt;
            if (game.variant === 'hockey') {
              s.p2x += ((keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0)) * speed * dt;
              s.p2x = Math.max(w / 2 + 28, Math.min(w - 48, s.p2x));
            }
          } else {
            const targetY = s.by + Math.sin(now * 0.004) * 18;
            s.p2y += Math.max(-290 * dt, Math.min(290 * dt, targetY - s.p2y));
            if (game.variant === 'hockey') {
              const tx = s.bx > w / 2 ? Math.max(w / 2 + 60, s.bx - 20) : w - 115;
              s.p2x += Math.max(-240 * dt, Math.min(240 * dt, tx - s.p2x));
            } else {
              s.p2x = w - 46;
            }
          }
          s.p2y = Math.max(48, Math.min(h - 48, s.p2y));

          // Puck / ball movement
          s.bx += s.bvx * dt;
          s.by += s.bvy * dt;
          if (s.by < 26 || s.by > h - 26) {
            s.bvy *= -1;
            s.by = Math.max(26, Math.min(h - 26, s.by));
            sound.bounce();
          }

          if (game.variant === 'hockey') {
            [
              { x: s.p1x, y: s.p1y, vx: s.p1vx, vy: s.p1vy },
              { x: s.p2x, y: s.p2y, vx: 0, vy: 0 },
            ].forEach((pd) => {
              const dx = s.bx - pd.x;
              const dy = s.by - pd.y;
              const d = Math.hypot(dx, dy);
              if (d < 42 && d > 0) {
                const nx = dx / d;
                const ny = dy / d;
                s.bx = pd.x + nx * 44;
                s.by = pd.y + ny * 44;
                const baseSpd = Math.min(640, Math.max(380, Math.hypot(s.bvx, s.bvy) * 1.06));
                s.bvx = nx * baseSpd + pd.vx * 0.28;
                s.bvy = ny * baseSpd + pd.vy * 0.28;
                sound.hit();
              }
            });
            // Goals
            if (s.bx < 16 && s.by > h / 2 - 86 && s.by < h / 2 + 86) {
              s.oppScore += 1;
              setOppScore(s.oppScore);
              sound.crash();
              resetRound();
              if (s.oppScore >= 7) finishGame(s.score);
            } else if (s.bx > w - 16 && s.by > h / 2 - 86 && s.by < h / 2 + 86) {
              s.score += 1;
              setScore(s.score);
              sound.score();
              resetRound();
              if (s.score >= 7) finishGame(s.score);
            } else if (s.bx < 22 || s.bx > w - 22) {
              s.bvx *= -1;
              s.bx = Math.max(22, Math.min(w - 22, s.bx));
            }
          } else {
            // Table Tennis
            if (s.bx < 62 && s.bx > 36 && Math.abs(s.by - s.p1y) < 54 && s.bvx < 0) {
              s.bvx = Math.min(720, Math.abs(s.bvx) * 1.08);
              s.bvy = (s.by - s.p1y) * 7.2;
              sound.bounce();
            }
            if (s.bx > w - 62 && s.bx < w - 36 && Math.abs(s.by - s.p2y) < 54 && s.bvx > 0) {
              s.bvx = -Math.min(720, Math.abs(s.bvx) * 1.08);
              s.bvy = (s.by - s.p2y) * 7.2;
              sound.bounce();
            }
            if (s.bx < 10) {
              s.oppScore += 1;
              setOppScore(s.oppScore);
              sound.crash();
              resetRound();
              if (s.oppScore >= 11) finishGame(s.score);
            } else if (s.bx > w - 10) {
              s.score += 1;
              setScore(s.score);
              sound.score();
              resetRound();
              if (s.score >= 11) finishGame(s.score);
            }
          }
        } else if (game.variant === 'basketball' || game.variant === 'streethoops') {
          s.timer -= dt;
          if (s.timer <= 0) finishGame(s.score);
          if (game.variant === 'streethoops') {
            s.hoopX += s.hoopDir * 85 * dt;
            if (s.hoopX > 815 || s.hoopX < 620) s.hoopDir *= -1;
          }
          if (s.charging) {
            s.shotCharge = Math.min(1.18, s.shotCharge + dt * 1.35);
          }
          if (s.shotActive) {
            s.bvy += 680 * dt;
            s.bx += s.bvx * dt;
            s.by += s.bvy * dt;
            // Hoop detection
            if (Math.abs(s.bx - s.hoopX) < 34 && Math.abs(s.by - 210) < 22 && s.bvy > 0) {
              s.streak += 1;
              const pts = s.streak >= 3 ? 3 : 2;
              s.score += pts;
              setScore(s.score);
              sound.score();
              showBanner(s.streak >= 3 ? `Swish Streak x${s.streak}! +${pts}` : `Bucket! +${pts}`);
              s.shotActive = false;
              s.bx = 190;
              s.by = 340;
            } else if (s.by > h + 40 || s.bx > w + 40) {
              s.streak = 0;
              s.shotActive = false;
              s.bx = 190;
              s.by = 340;
            }
          }
        } else if (game.variant === 'penalty' || game.variant === 'freekick') {
          s.keeperX += s.keeperDir * 195 * dt;
          if (s.keeperX > 650 || s.keeperX < 310) s.keeperDir *= -1;
          s.aimX += ((rt ? 1 : 0) - (lt ? 1 : 0)) * 320 * dt;
          s.aimY += ((dn ? 1 : 0) - (up ? 1 : 0)) * 220 * dt;
          s.aimX = Math.max(260, Math.min(700, s.aimX));
          s.aimY = Math.max(96, Math.min(250, s.aimY));

          if (s.shotActive) {
            s.bx += s.bvx * dt;
            s.by += s.bvy * dt;
            if (s.by <= 195) {
              if (Math.abs(s.bx - s.keeperX) < 52) {
                sound.crash();
                showBanner('Saved by Keeper');
              } else if (s.bx > 260 && s.bx < 700) {
                const pts = game.variant === 'freekick' ? (Math.abs(s.bx - 480) > 150 ? 200 : 100) : 1;
                s.score += pts;
                setScore(s.score);
                sound.score();
                showBanner(pts >= 200 ? 'Top Corner! +200' : 'GOAL!');
              } else {
                showBanner('Wide!');
              }
              s.roundsLeft -= 1;
              s.shotActive = false;
              s.bx = 480;
              s.by = 450;
              if (s.roundsLeft <= 0) finishGame(s.score);
            }
          }
        } else if (game.variant === 'football') {
          // Retro Bowl arcade drive
          s.wrX += (s.ballCaught ? 0 : 155) * dt;
          s.wrY += Math.sin(now * 0.004) * 90 * dt;
          if (s.wrX > w - 120) s.wrX = 240;

          if (!s.ballCaught) {
            s.defX += (s.qbX - s.defX) * dt * 0.45;
            s.defY += (s.qbY - s.defY) * dt * 0.45;
          } else {
            s.wrX += 195 * dt + ((rt ? 1 : 0) - (lt ? 1 : 0)) * 90 * dt;
            s.wrY += ((dn ? 1 : 0) - (up ? 1 : 0)) * 220 * dt;
            s.wrY = Math.max(54, Math.min(h - 54, s.wrY));
            s.defX += (s.wrX - s.defX) * dt * 1.1;
            s.defY += (s.wrY - s.defY) * dt * 1.1;
            if (s.wrX > w - 80) {
              s.score += 7;
              setScore(s.score);
              sound.win();
              showBanner('TOUCHDOWN! +7');
              resetRound();
            } else if (Math.hypot(s.wrX - s.defX, s.wrY - s.defY) < 28) {
              sound.hit();
              showBanner('Tackled!');
              s.down += 1;
              if (s.down > 4) finishGame(s.score);
              else resetRound();
            }
          }

          if (s.shotActive) {
            s.bx += s.bvx * dt;
            s.by += s.bvy * dt;
            if (Math.hypot(s.bx - s.wrX, s.by - s.wrY) < 42) {
              s.shotActive = false;
              s.ballCaught = true;
              sound.coin();
              showBanner('Caught! Run to Endzone');
            } else if (s.bx > w || s.by < 0 || s.by > h) {
              s.shotActive = false;
              s.down += 1;
              sound.bounce();
              showBanner('Incomplete Pass');
              if (s.down > 4) finishGame(s.score);
              else resetRound();
            }
          }
        } else if (game.variant === 'baseball') {
          s.pitchZ += dt * s.pitchSpeed * 0.68;
          if (s.pitchZ > 1.16) {
            s.pitchZ = 0;
            s.roundsLeft -= 1;
            showBanner('Strike!');
            if (s.roundsLeft <= 0) finishGame(s.score);
          }
        }
      }

      // === RENDER ===
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      if (game.variant === 'football' || game.variant === 'penalty' || game.variant === 'freekick' || game.variant === 'baseball') {
        bg.addColorStop(0, '#07221B');
        bg.addColorStop(1, '#0B3A2C');
      } else {
        bg.addColorStop(0, game.palette.bgTo);
        bg.addColorStop(1, game.palette.bgFrom);
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (game.variant === 'hockey' || game.variant === 'pingpong') {
        ctx.strokeStyle = 'rgba(255,255,255,0.18)';
        ctx.lineWidth = 3;
        ctx.strokeRect(20, 20, w - 40, h - 40);
        ctx.beginPath();
        ctx.moveTo(w / 2, 20);
        ctx.lineTo(w / 2, h - 20);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, 68, 0, Math.PI * 2);
        ctx.stroke();

        if (game.variant === 'hockey') {
          // Goal slots
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(10, h / 2 - 86, 10, 172);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(w - 20, h / 2 - 86, 10, 172);
          // Paddles
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(s.p1x, s.p1y, 26, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.arc(s.p2x, s.p2y, 26, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(38, s.p1y - 46, 14, 92);
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(w - 52, s.p2y - 46, 14, 92);
        }
        // Puck / ball
        ctx.fillStyle = '#F8FAFC';
        ctx.shadowColor = '#FFFFFF';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (game.variant === 'basketball' || game.variant === 'streethoops') {
        // Court floor
        ctx.fillStyle = '#171C2E';
        ctx.fillRect(0, 420, w, 120);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 420);
        ctx.lineTo(w, 420);
        ctx.stroke();

        // Backboard + Rim
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 4;
        ctx.fillRect(s.hoopX + 28, 120, 16, 110);
        ctx.strokeRect(s.hoopX + 28, 120, 16, 110);
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(s.hoopX - 30, 210);
        ctx.lineTo(s.hoopX + 28, 210);
        ctx.stroke();
        // Net
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.hoopX - 26, 212);
        ctx.lineTo(s.hoopX - 16, 265);
        ctx.lineTo(s.hoopX + 14, 265);
        ctx.lineTo(s.hoopX + 24, 212);
        ctx.stroke();

        // Shooter silhouette
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(170, 326, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(156, 342, 28, 76);

        // Power meter
        if (s.charging || s.shotCharge > 0) {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(110, 290, 18, 120);
          ctx.fillStyle = s.shotCharge > 0.72 && s.shotCharge < 0.96 ? '#34D399' : '#F59E0B';
          ctx.fillRect(110, 410 - Math.min(1, s.shotCharge) * 120, 18, Math.min(1, s.shotCharge) * 120);
        }

        // Basketball
        ctx.fillStyle = '#F97316';
        ctx.strokeStyle = '#FED7AA';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else if (game.variant === 'penalty' || game.variant === 'freekick') {
        // Goal frame
        ctx.strokeStyle = '#F8FAFC';
        ctx.lineWidth = 6;
        ctx.strokeRect(260, 86, 440, 164);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        for (let x = 290; x < 700; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, 86);
          ctx.lineTo(x, 250);
          ctx.stroke();
        }
        // Defensive wall in free kick
        if (game.variant === 'freekick') {
          [430, 470, 510].forEach((wx) => {
            ctx.fillStyle = '#A855F7';
            ctx.fillRect(wx - 13, 278, 26, 54);
          });
        }
        // Goalkeeper
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(s.keeperX - 36, 170, 72, 74);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s.keeperX, 158, 13, 0, Math.PI * 2);
        ctx.fill();

        // Aim reticle
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(s.aimX, s.aimY, 18, 0, Math.PI * 2);
        ctx.stroke();

        // Soccer ball
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(s.bx, s.by, 16, 0, Math.PI * 2);
        ctx.fill();
      } else if (game.variant === 'football') {
        // Yard lines
        for (let x = 80; x < w - 60; x += 80) {
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, 20);
          ctx.lineTo(x, h - 20);
          ctx.stroke();
        }
        // Endzone
        ctx.fillStyle = 'rgba(59,130,246,0.3)';
        ctx.fillRect(w - 84, 0, 84, h);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 20px Outfit, sans-serif';
        ctx.fillText('TD', w - 58, h / 2);

        // Aim line
        if (!s.shotActive && !s.ballCaught) {
          ctx.strokeStyle = '#F59E0B';
          ctx.setLineDash([7, 6]);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(s.qbX, s.qbY);
          ctx.lineTo(mouseRef.current.x, mouseRef.current.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // QB
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(s.qbX, s.qbY, 16, 0, Math.PI * 2);
        ctx.fill();
        // WR
        ctx.fillStyle = '#34D399';
        ctx.beginPath();
        ctx.arc(s.wrX, s.wrY, 16, 0, Math.PI * 2);
        ctx.fill();
        // Defender
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(s.defX, s.defY, 16, 0, Math.PI * 2);
        ctx.fill();
        // Football
        if (s.shotActive) {
          ctx.fillStyle = '#D97706';
          ctx.beginPath();
          ctx.ellipse(s.bx, s.by, 12, 7, Math.atan2(s.bvy, s.bvx), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (game.variant === 'baseball') {
        // Strike zone
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(410, 210, 140, 140);
        // Sweet spot ring
        ctx.strokeStyle = '#34D399';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(480, 280, 26, 0, Math.PI * 2);
        ctx.stroke();
        // Incoming pitch ball
        const rad = 6 + s.pitchZ * 26;
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(480, 120 + s.pitchZ * 175, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [game.id, game.variant]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 960;
    const y = ((e.clientY - rect.top) / rect.height) * 540;
    mouseRef.current.x = x;
    mouseRef.current.y = y;
    const s = stateRef.current;
    if (s.phase !== 'PLAYING') return;
    if (game.variant === 'hockey' || game.variant === 'pingpong') {
      s.p1y = Math.max(48, Math.min(492, y));
      if (game.variant === 'hockey') s.p1x = Math.max(48, Math.min(450, x));
    } else if (game.variant === 'penalty' || game.variant === 'freekick') {
      s.aimX = Math.max(260, Math.min(700, x));
      s.aimY = Math.max(96, Math.min(250, y));
    }
  };

  return (
    <div className="relative w-full h-full bg-[#07090F] overflow-hidden select-none flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={960}
        height={540}
        onPointerMove={handlePointerMove}
        onPointerDown={() => {
          if (stateRef.current.phase !== 'PLAYING') return;
          if (game.variant === 'basketball' || game.variant === 'streethoops') {
            stateRef.current.charging = true;
          } else {
            triggerShoot();
          }
        }}
        onPointerUp={() => {
          if ((game.variant === 'basketball' || game.variant === 'streethoops') && stateRef.current.charging) {
            triggerShoot();
          }
        }}
        className="w-full h-full object-contain cursor-crosshair"
      />

      {/* HUD */}
      <div className="pointer-events-none absolute top-4 left-4 right-4 flex items-center justify-between text-xs font-mono tabular-nums">
        <div className="flex items-center gap-4 bg-[#07090F]/80 backdrop-blur-sm px-3.5 py-2 rounded-lg border border-white/10">
          <span className="text-[#94A3B8]">
            {isDuel ? 'P1' : 'Score'} <strong className="text-white text-sm ml-1">{score}</strong>
          </span>
          {isDuel ? (
            <span className="text-[#94A3B8]">
              {twoPlayer ? 'P2' : 'CPU'} <strong className="text-[#EF4444] text-sm ml-1">{oppScore}</strong>
            </span>
          ) : (
            <span className="text-[#94A3B8]">
              Best <strong className="text-[#38BDF8] text-sm ml-1">{Math.max(best, score)}</strong>
            </span>
          )}
        </div>
        {isDuel && (
          <button
            type="button"
            onClick={() => setTwoPlayer((v) => !v)}
            className="pointer-events-auto px-3 py-1.5 rounded-lg bg-[#0F1320]/90 border border-white/15 text-white hover:border-[#38BDF8] cursor-pointer"
          >
            {twoPlayer ? 'Mode: 2P Local' : 'Mode: vs CPU'}
          </button>
        )}
      </div>

      {infoText && phase === 'PLAYING' && (
        <div className="pointer-events-none absolute top-16 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-lg bg-[#07090F]/85 border border-[#38BDF8]/40 text-sm font-display font-bold text-[#38BDF8]">
          {infoText}
        </div>
      )}

      {phase !== 'PLAYING' && (
        <div className="absolute inset-0 bg-[#07090F]/72 backdrop-blur-[3px] flex flex-col items-center justify-center p-6 text-center">
          <h3 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {phase === 'GAME_OVER' ? 'Match Over' : game.title}
          </h3>
          {phase === 'GAME_OVER' ? (
            <p className="mt-2 text-[#CBD5E1] font-mono tabular-nums">
              Final: <strong className="text-[#38BDF8]">{score} {game.scoreUnit}</strong>
              {isDuel ? ` · Rival: ${oppScore}` : ` · Best: ${best}`}
            </p>
          ) : (
            <p className="mt-2 max-w-md text-sm text-[#CBD5E1]">{game.controls}</p>
          )}
          <button
            type="button"
            onClick={startGame}
            className="mt-6 px-7 py-3 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold text-base hover:opacity-95 active:scale-[0.98] cursor-pointer"
          >
            {phase === 'GAME_OVER' ? 'Play Again' : 'Start Match'}
          </button>
        </div>
      )}
    </div>
  );
}
