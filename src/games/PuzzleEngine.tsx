import { useEffect, useState } from 'react';
import type { GameEngineProps } from '../types';
import { sound } from '../utils/sound';

// === 1. 2048 NEON ===
function Game2048({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const empty = () => Array(4).fill(null).map(() => Array(4).fill(0));
  const addTile = (g: number[][]) => {
    const spots: [number, number][] = [];
    g.forEach((r, ri) => r.forEach((v, ci) => { if (v === 0) spots.push([ri, ci]); }));
    if (spots.length === 0) return g;
    const [r, c] = spots[Math.floor(Math.random() * spots.length)];
    const ng = g.map((row) => [...row]);
    ng[r][c] = Math.random() < 0.9 ? 2 : 4;
    return ng;
  };
  const init = () => addTile(addTile(empty()));
  const [grid, setGrid] = useState<number[][]>(init);
  const [score, setScore] = useState(0);

  const slideRow = (row: number[]) => {
    const arr = row.filter((v) => v !== 0);
    let gained = 0;
    for (let i = 0; i < arr.length - 1; i++) {
      if (arr[i] === arr[i + 1]) {
        arr[i] *= 2;
        gained += arr[i];
        arr.splice(i + 1, 1);
      }
    }
    while (arr.length < 4) arr.push(0);
    return { row: arr, gained };
  };

  const move = (dir: 'L' | 'R' | 'U' | 'D') => {
    let changed = false;
    let totalGain = 0;
    const ng = grid.map((r) => [...r]);
    if (dir === 'L' || dir === 'R') {
      for (let r = 0; r < 4; r++) {
        const line = dir === 'R' ? [...ng[r]].reverse() : ng[r];
        const res = slideRow(line);
        const out = dir === 'R' ? res.row.reverse() : res.row;
        if (out.join(',') !== ng[r].join(',')) changed = true;
        ng[r] = out;
        totalGain += res.gained;
      }
    } else {
      for (let c = 0; c < 4; c++) {
        const col = [0, 1, 2, 3].map((r) => ng[r][c]);
        const line = dir === 'D' ? [...col].reverse() : col;
        const res = slideRow(line);
        const out = dir === 'D' ? res.row.reverse() : res.row;
        for (let r = 0; r < 4; r++) {
          if (ng[r][c] !== out[r]) changed = true;
          ng[r][c] = out[r];
        }
        totalGain += res.gained;
      }
    }
    if (changed) {
      sound.bounce();
      const next = addTile(ng);
      setGrid(next);
      const ns = score + totalGain;
      setScore(ns);
      if (totalGain > 0) {
        sound.coin();
        onScoreSubmit(ns);
      }
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' || e.key === 'a') move('L');
      if (e.key === 'ArrowRight' || e.key === 'd') move('R');
      if (e.key === 'ArrowUp' || e.key === 'w') move('U');
      if (e.key === 'ArrowDown' || e.key === 's') move('D');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const colors: Record<number, string> = {
    0: 'bg-[#0F172A] text-transparent',
    2: 'bg-[#1E293B] text-white',
    4: 'bg-[#1E3A8A] text-white',
    8: 'bg-[#2563EB] text-white',
    16: 'bg-[#4F46E5] text-white',
    32: 'bg-[#7C3AED] text-white',
    64: 'bg-[#9333EA] text-white',
    128: 'bg-[#C026D3] text-white',
    256: 'bg-[#DB2777] text-white',
    512: 'bg-[#E11D48] text-white',
    1024: 'bg-[#EF4444] text-white',
    2048: 'bg-gradient-to-br from-[#38BDF8] to-[#EF4444] text-white',
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <div className="flex items-center gap-6 font-mono tabular-nums text-sm">
        <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        <button type="button" onClick={() => { setGrid(init()); setScore(0); }} className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs cursor-pointer">New Board</button>
      </div>
      <div className="grid grid-cols-4 gap-2.5 p-3 rounded-2xl bg-[#0B1020] border border-white/10">
        {grid.flat().map((v, i) => (
          <div key={i} className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl flex items-center justify-center font-display font-extrabold text-xl sm:text-2xl tabular-nums transition-all ${colors[v] || 'bg-[#EF4444] text-white'}`}>
            {v || ''}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        {(['L', 'U', 'D', 'R'] as const).map((d) => (
          <button key={d} type="button" onClick={() => move(d)} className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-mono cursor-pointer">
            {d === 'L' ? '←' : d === 'R' ? '→' : d === 'U' ? '↑' : '↓'}
          </button>
        ))}
      </div>
    </div>
  );
}

// === 2. TIC-TAC-TOE ULTIMATE ===
function TicTacToe({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const [board, setBoard] = useState<(string | null)[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'X' | 'O'>('X');
  const [twoP, setTwoP] = useState(false);
  const [wins, setWins] = useState(0);

  const checkWin = (b: (string | null)[]) => {
    const lines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return b.every(Boolean) ? 'DRAW' : null;
  };
  const winner = checkWin(board);

  const play = (idx: number) => {
    if (board[idx] || winner) return;
    const nb = [...board];
    nb[idx] = turn;
    sound.click();
    setBoard(nb);
    const w = checkWin(nb);
    if (w === 'X') {
      const nw = wins + 1;
      setWins(nw);
      onScoreSubmit(nw);
      sound.win();
      return;
    }
    if (w) return;
    if (twoP) {
      setTurn(turn === 'X' ? 'O' : 'X');
    } else {
      setTimeout(() => {
        const empties = nb.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
        if (empties.length === 0) return;
        const pick = empties.includes(4) ? 4 : empties[Math.floor(Math.random() * empties.length)];
        const cb = [...nb];
        cb[pick] = 'O';
        setBoard(cb);
        sound.bounce();
      }, 280);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <div className="flex items-center gap-4 text-sm">
        <span className="font-mono tabular-nums">Wins <strong className="text-[#38BDF8]">{wins}</strong></span>
        <button type="button" onClick={() => setTwoP((v) => !v)} className="px-3 py-1 rounded-lg bg-white/10 text-xs cursor-pointer">
          {twoP ? '2P Local' : 'vs CPU'}
        </button>
        <button type="button" onClick={() => { setBoard(Array(9).fill(null)); setTurn('X'); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] text-xs cursor-pointer">Reset</button>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {board.map((cell, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            className="w-24 h-24 rounded-2xl bg-[#0F172A] border border-white/10 hover:border-[#38BDF8] font-display text-4xl font-extrabold cursor-pointer transition-colors"
            style={{ color: cell === 'X' ? '#38BDF8' : '#EF4444' }}
          >
            {cell}
          </button>
        ))}
      </div>
      <p className="text-sm text-[#CBD5E1]">{winner ? (winner === 'DRAW' ? 'Draw!' : `${winner} Wins!`) : `Turn: ${turn}`}</p>
    </div>
  );
}

// === 3. CONNECT 4 DUEL ===
function Connect4({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const ROWS = 6, COLS = 7;
  const empty = () => Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
  const [grid, setGrid] = useState<number[][]>(empty);
  const [turn, setTurn] = useState<1 | 2>(1);
  const [winner, setWinner] = useState<number>(0);
  const [wins, setWins] = useState(0);

  const check = (g: number[][], p: number) => {
    const dirs = [[0,1],[1,0],[1,1],[1,-1]];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (g[r][c] !== p) continue;
        for (const [dr, dc] of dirs) {
          let ok = true;
          for (let k = 1; k < 4; k++) {
            const nr = r + dr * k, nc = c + dc * k;
            if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || g[nr][nc] !== p) { ok = false; break; }
          }
          if (ok) return true;
        }
      }
    }
    return false;
  };

  const drop = (col: number) => {
    if (winner) return;
    const ng = grid.map((r) => [...r]);
    let row = -1;
    for (let r = ROWS - 1; r >= 0; r--) if (ng[r][col] === 0) { row = r; break; }
    if (row === -1) return;
    ng[row][col] = turn;
    sound.bounce();
    setGrid(ng);
    if (check(ng, turn)) {
      setWinner(turn);
      sound.win();
      if (turn === 1) { const nw = wins + 1; setWins(nw); onScoreSubmit(nw); }
      return;
    }
    if (turn === 1) {
      setTurn(2);
      setTimeout(() => {
        const valid = Array.from({ length: COLS }, (_, i) => i).filter((c) => ng[0][c] === 0);
        if (valid.length === 0) return;
        const pick = valid[Math.floor(Math.random() * valid.length)];
        const cg = ng.map((r) => [...r]);
        for (let r = ROWS - 1; r >= 0; r--) if (cg[r][pick] === 0) { cg[r][pick] = 2; break; }
        setGrid(cg);
        sound.click();
        if (check(cg, 2)) setWinner(2);
        else setTurn(1);
      }, 320);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center gap-4 p-4">
      <div className="flex items-center gap-4 text-sm font-mono">
        <span>Wins <strong className="text-[#38BDF8]">{wins}</strong></span>
        <button type="button" onClick={() => { setGrid(empty()); setWinner(0); setTurn(1); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] text-xs cursor-pointer">New Match</button>
      </div>
      <div className="bg-[#172554] p-3 rounded-2xl border border-[#38BDF8]/40 grid grid-cols-7 gap-2">
        {grid.map((row, r) => row.map((v, c) => (
          <button
            key={`${r}-${c}`}
            type="button"
            onClick={() => drop(c)}
            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border border-white/10 cursor-pointer transition-transform hover:scale-105"
            style={{ backgroundColor: v === 1 ? '#38BDF8' : v === 2 ? '#EF4444' : '#07090F' }}
            aria-label={`Column ${c + 1}`}
          />
        )))}
      </div>
      <p className="text-sm text-[#CBD5E1]">{winner ? (winner === 1 ? 'Blue Wins!' : 'Red CPU Wins!') : 'Click a column to drop your disc'}</p>
    </div>
  );
}

// === 4. MINESWEEPER PRO ===
function Minesweeper({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const N = 8, MINES = 10;
  const makeBoard = () => {
    const mines = new Set<number>();
    while (mines.size < MINES) mines.add(Math.floor(Math.random() * N * N));
    return Array.from({ length: N * N }, (_, i) => ({ mine: mines.has(i), open: false, flag: false, count: 0 }));
  };
  const [cells, setCells] = useState(makeBoard);
  const [flagMode, setFlagMode] = useState(false);
  const [status, setStatus] = useState<'play' | 'win' | 'lose'>('play');
  const [score, setScore] = useState(0);

  const countAdj = (arr: typeof cells, i: number) => {
    const r = Math.floor(i / N), c = i % N;
    let cnt = 0;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < N && nc >= 0 && nc < N && arr[nr * N + nc].mine) cnt++;
    }
    return cnt;
  };

  const reveal = (i: number) => {
    if (status !== 'play') return;
    const next = cells.map((c) => ({ ...c }));
    if (flagMode) {
      next[i].flag = !next[i].flag;
      setCells(next);
      return;
    }
    if (next[i].open || next[i].flag) return;
    if (next[i].mine) {
      next.forEach((c) => { if (c.mine) c.open = true; });
      setCells(next);
      setStatus('lose');
      sound.crash();
      return;
    }
    next[i].open = true;
    next[i].count = countAdj(next, i);
    const opened = next.filter((c) => c.open && !c.mine).length;
    const ns = opened * 25;
    setScore(ns);
    sound.click();
    setCells(next);
    if (opened === N * N - MINES) {
      setStatus('win');
      sound.win();
      onScoreSubmit(ns + 500);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4">
      <div className="flex items-center gap-4 text-xs font-mono">
        <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        <button type="button" onClick={() => setFlagMode((v) => !v)} className={`px-3 py-1 rounded-lg cursor-pointer ${flagMode ? 'bg-[#F59E0B] text-black font-bold' : 'bg-white/10 text-white'}`}>
          {flagMode ? 'Flag Mode ON' : 'Reveal Mode'}
        </button>
        <button type="button" onClick={() => { setCells(makeBoard()); setStatus('play'); setScore(0); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] cursor-pointer">New</button>
      </div>
      <div className="grid grid-cols-8 gap-1.5 bg-[#0B1020] p-2.5 rounded-xl border border-white/10">
        {cells.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => reveal(i)}
            onContextMenu={(e) => { e.preventDefault(); const n = cells.map((x) => ({ ...x })); n[i].flag = !n[i].flag; setCells(n); }}
            className={`w-9 h-9 sm:w-10 sm:h-10 rounded-md font-mono font-bold text-sm cursor-pointer ${c.open ? (c.mine ? 'bg-[#EF4444] text-white' : 'bg-[#0F172A] text-[#38BDF8]') : 'bg-[#1E293B] hover:bg-[#334155]'}`}
          >
            {c.open ? (c.mine ? '●' : c.count || '') : c.flag ? '⚑' : ''}
          </button>
        ))}
      </div>
      {status !== 'play' && <p className="text-sm font-bold text-[#38BDF8]">{status === 'win' ? 'Sector Cleared!' : 'Mine Triggered!'}</p>}
    </div>
  );
}

// === 5. MEMORY MATRIX ===
function MemoryMatrix({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const SYMS = ['◆', '▲', '●', '★', '✦', '⬢', '⚡', '❖'];
  const build = () => [...SYMS, ...SYMS].sort(() => Math.random() - 0.5).map((sym, i) => ({ id: i, sym, open: false, matched: false }));
  const [cards, setCards] = useState(build);
  const [sel, setSel] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  const flip = (idx: number) => {
    if (sel.length === 2 || cards[idx].open || cards[idx].matched) return;
    sound.click();
    const nc = cards.map((c, i) => (i === idx ? { ...c, open: true } : c));
    const ns = [...sel, idx];
    setCards(nc);
    setSel(ns);
    if (ns.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = ns;
      if (nc[a].sym === nc[b].sym) {
        sound.coin();
        const done = nc.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c));
        setCards(done);
        setSel([]);
        if (done.every((c) => c.matched)) {
          const pts = Math.max(200, 1200 - moves * 35);
          sound.win();
          onScoreSubmit(pts);
        }
      } else {
        setTimeout(() => {
          setCards((prev) => prev.map((c, i) => (i === a || i === b ? { ...c, open: false } : c)));
          setSel([]);
        }, 550);
      }
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 p-4">
      <div className="flex items-center gap-4 text-sm font-mono">
        <span>Moves <strong className="text-[#38BDF8]">{moves}</strong></span>
        <button type="button" onClick={() => { setCards(build()); setMoves(0); setSel([]); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] text-xs cursor-pointer">Shuffle</button>
      </div>
      <div className="grid grid-cols-4 gap-2.5">
        {cards.map((c, i) => (
          <button
            key={c.id}
            type="button"
            onClick={() => flip(i)}
            className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl font-display text-2xl font-bold cursor-pointer transition-all ${c.open || c.matched ? 'bg-[#3B82F6]/25 border border-[#38BDF8] text-[#38BDF8]' : 'bg-[#1E293B] border border-white/10 hover:border-white/30 text-transparent'}`}
          >
            {c.open || c.matched ? c.sym : '?'}
          </button>
        ))}
      </div>
    </div>
  );
}

// === 6. 3X WORD VAULT ===
function WordVault({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const WORDS = ['PIXEL', 'LASER', 'DRIFT', 'TURBO', 'SCORE', 'BOOST', 'ARENA', 'QUEST', 'FLASH', 'HYPER', 'CYBER', 'PULSE'];
  const [target, setTarget] = useState(() => WORDS[Math.floor(Math.random() * WORDS.length)]);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const won = guesses.includes(target);
  const lost = !won && guesses.length >= 6;

  const submit = () => {
    const g = input.trim().toUpperCase();
    if (g.length !== 5 || won || lost) return;
    const ng = [...guesses, g];
    setGuesses(ng);
    setInput('');
    if (g === target) {
      sound.win();
      onScoreSubmit(700 - ng.length * 100);
    } else sound.hit();
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4">
      <div className="grid gap-1.5">
        {Array.from({ length: 6 }).map((_, r) => {
          const g = guesses[r] || (r === guesses.length ? input.toUpperCase() : '');
          return (
            <div key={r} className="flex gap-1.5">
              {Array.from({ length: 5 }).map((__, c) => {
                const ch = g[c] || '';
                const submitted = r < guesses.length;
                const bg = !submitted
                  ? 'bg-[#0F172A] border-white/15'
                  : ch === target[c]
                  ? 'bg-[#10B981] border-[#34D399]'
                  : target.includes(ch)
                  ? 'bg-[#F59E0B] border-[#FBBF24]'
                  : 'bg-[#1E293B] border-white/10';
                return (
                  <div key={c} className={`w-11 h-11 sm:w-12 sm:h-12 rounded-lg border flex items-center justify-center font-display font-extrabold text-xl text-white ${bg}`}>
                    {ch}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      {!won && !lost ? (
        <div className="flex gap-2 mt-2">
          <input
            value={input}
            maxLength={5}
            onChange={(e) => setInput(e.target.value.replace(/[^a-zA-Z]/g, '').toUpperCase())}
            onKeyDown={(e) => { if (e.key === 'Enter') submit(); }}
            placeholder="5-letter word"
            className="px-3 py-2 rounded-lg bg-[#0F172A] border border-white/15 text-white font-mono text-sm uppercase w-36"
          />
          <button type="button" onClick={submit} className="px-4 py-2 rounded-lg bg-[#3B82F6] text-white text-sm font-bold cursor-pointer">Enter</button>
        </div>
      ) : (
        <div className="text-center mt-2">
          <p className="font-bold text-[#38BDF8]">{won ? 'Vault Cracked!' : `Word was ${target}`}</p>
          <button type="button" onClick={() => { setTarget(WORDS[Math.floor(Math.random() * WORDS.length)]); setGuesses([]); setInput(''); }} className="mt-2 px-4 py-1.5 rounded-lg bg-white/10 text-sm cursor-pointer">Next Word</button>
        </div>
      )}
    </div>
  );
}

// === 7. 3X COLOR MATCH ===
function ColorMatch({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const N = 6;
  const COLS = ['#38BDF8', '#A855F7', '#EF4444', '#10B981', '#F59E0B'];
  const gen = () => Array.from({ length: N * N }, () => Math.floor(Math.random() * COLS.length));
  const [board, setBoard] = useState(gen);
  const [sel, setSel] = useState<number | null>(null);
  const [score, setScore] = useState(0);

  const clickTile = (i: number) => {
    if (sel === null) { setSel(i); return; }
    const dr = Math.abs(Math.floor(sel / N) - Math.floor(i / N));
    const dc = Math.abs((sel % N) - (i % N));
    if (dr + dc === 1) {
      const nb = [...board];
      [nb[sel], nb[i]] = [nb[i], nb[sel]];
      let cleared = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N - 2; c++) {
          const idx = r * N + c;
          if (nb[idx] === nb[idx + 1] && nb[idx] === nb[idx + 2]) {
            nb[idx] = Math.floor(Math.random() * COLS.length);
            nb[idx + 1] = Math.floor(Math.random() * COLS.length);
            nb[idx + 2] = Math.floor(Math.random() * COLS.length);
            cleared += 3;
          }
        }
      }
      if (cleared > 0) {
        sound.coin();
        const ns = score + cleared * 50;
        setScore(ns);
        onScoreSubmit(ns);
      } else sound.bounce();
      setBoard(nb);
    }
    setSel(null);
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4">
      <div className="flex items-center gap-4 text-sm font-mono">
        <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        <button type="button" onClick={() => { setBoard(gen()); setScore(0); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] text-xs cursor-pointer">Shuffle</button>
      </div>
      <div className="grid grid-cols-6 gap-2 bg-[#0B1020] p-3 rounded-2xl border border-white/10">
        {board.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => clickTile(i)}
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl cursor-pointer transition-transform ${sel === i ? 'scale-110 ring-2 ring-white' : 'hover:scale-105'}`}
            style={{ backgroundColor: COLS[c] }}
            aria-label="Swap gem"
          />
        ))}
      </div>
    </div>
  );
}

// === 8. 3X CIRCUIT GRID ===
function CircuitGrid({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const [rots, setRots] = useState<number[]>([90, 0, 180, 90, 0, 90, 270, 0, 90, 0, 180, 0, 90, 180, 0, 0]);
  const [lvl, setLvl] = useState(1);

  const rotate = (i: number) => {
    sound.click();
    const nr = [...rots];
    nr[i] = (nr[i] + 90) % 360;
    setRots(nr);
    if (nr.filter((v) => v === 0 || v === 180).length >= 10) {
      sound.win();
      const nl = lvl + 1;
      setLvl(nl);
      onScoreSubmit(nl);
      setRots(Array.from({ length: 16 }, () => [0, 90, 180, 270][Math.floor(Math.random() * 4)]));
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 p-4">
      <div className="text-sm font-mono">Level <strong className="text-[#38BDF8]">{lvl}</strong> · Align conduits horizontally to power the Red Node</div>
      <div className="grid grid-cols-4 gap-2 bg-[#0B1020] p-4 rounded-2xl border border-white/10">
        {rots.map((deg, i) => (
          <button
            key={i}
            type="button"
            onClick={() => rotate(i)}
            className="w-16 h-16 rounded-xl bg-[#0F172A] border border-white/10 hover:border-[#38BDF8] flex items-center justify-center cursor-pointer"
          >
            <div
              className="w-12 h-2.5 rounded-full transition-transform duration-150"
              style={{
                background: i === 0 ? '#38BDF8' : i === 15 ? '#EF4444' : deg % 180 === 0 ? '#38BDF8' : '#475569',
                transform: `rotate(${deg}deg)`,
              }}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

// === 9. TETRIS BLOCKS ===
function TetrisGame({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const W = 10, H = 16;
  const SHAPES = [
    [[1,1,1,1]],
    [[1,1],[1,1]],
    [[0,1,0],[1,1,1]],
    [[1,0,0],[1,1,1]],
    [[0,0,1],[1,1,1]],
  ];
  const COLORS = ['#38BDF8', '#F59E0B', '#A855F7', '#3B82F6', '#EF4444'];
  const [board, setBoard] = useState<number[][]>(() => Array(H).fill(null).map(() => Array(W).fill(0)));
  const [piece, setPiece] = useState({ x: 3, y: 0, s: 0, shape: SHAPES[0] });
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);

  const collides = (b: number[][], px: number, py: number, sh: number[][]) => {
    for (let r = 0; r < sh.length; r++) for (let c = 0; c < sh[r].length; c++) {
      if (!sh[r][c]) continue;
      const nx = px + c, ny = py + r;
      if (nx < 0 || nx >= W || ny >= H || (ny >= 0 && b[ny][nx])) return true;
    }
    return false;
  };

  const lock = (b: number[][], p: typeof piece) => {
    const nb = b.map((r) => [...r]);
    p.shape.forEach((row, r) => row.forEach((v, c) => {
      if (v && p.y + r >= 0) nb[p.y + r][p.x + c] = p.s + 1;
    }));
    const kept = nb.filter((row) => row.some((v) => v === 0));
    const cleared = H - kept.length;
    while (kept.length < H) kept.unshift(Array(W).fill(0));
    if (cleared > 0) {
      sound.score();
      const ns = score + cleared * 200;
      setScore(ns);
      onScoreSubmit(ns);
    }
    const nextS = Math.floor(Math.random() * SHAPES.length);
    const nextP = { x: 3, y: 0, s: nextS, shape: SHAPES[nextS] };
    if (collides(kept, nextP.x, nextP.y, nextP.shape)) {
      setOver(true);
      sound.crash();
    } else {
      setBoard(kept);
      setPiece(nextP);
    }
  };

  useEffect(() => {
    if (over) return;
    const t = setInterval(() => {
      setPiece((prev) => {
        if (!collides(board, prev.x, prev.y + 1, prev.shape)) return { ...prev, y: prev.y + 1 };
        lock(board, prev);
        return prev;
      });
    }, 500);
    return () => clearInterval(t);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (over) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.key)) e.preventDefault();
      if (e.key === 'ArrowLeft' && !collides(board, piece.x - 1, piece.y, piece.shape)) setPiece((p) => ({ ...p, x: p.x - 1 }));
      if (e.key === 'ArrowRight' && !collides(board, piece.x + 1, piece.y, piece.shape)) setPiece((p) => ({ ...p, x: p.x + 1 }));
      if (e.key === 'ArrowDown' && !collides(board, piece.x, piece.y + 1, piece.shape)) setPiece((p) => ({ ...p, y: p.y + 1 }));
      if (e.key === 'ArrowUp') {
        const rot = piece.shape[0].map((_, ci) => piece.shape.map((row) => row[ci]).reverse());
        if (!collides(board, piece.x, piece.y, rot)) setPiece((p) => ({ ...p, shape: rot }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    setBoard(Array(H).fill(null).map(() => Array(W).fill(0)));
    setPiece({ x: 3, y: 0, s: 0, shape: SHAPES[0] });
    setScore(0);
    setOver(false);
  };

  return (
    <div className="flex flex-col items-center gap-3 p-3">
      <div className="flex items-center gap-4 text-xs font-mono">
        <span>Score <strong className="text-[#38BDF8]">{score}</strong></span>
        <button type="button" onClick={reset} className="px-3 py-1 rounded-lg bg-[#3B82F6] cursor-pointer">Restart</button>
      </div>
      <div className="grid grid-cols-10 gap-0.5 bg-[#0B1020] p-2 rounded-xl border border-white/10">
        {Array.from({ length: H }).map((_, r) => Array.from({ length: W }).map((__, c) => {
          let val = board[r][c];
          const pr = r - piece.y, pc = c - piece.x;
          if (pr >= 0 && pr < piece.shape.length && pc >= 0 && pc < piece.shape[0].length && piece.shape[pr][pc]) val = piece.s + 1;
          return <div key={`${r}-${c}`} className="w-5 h-5 sm:w-6 sm:h-6 rounded-[3px]" style={{ backgroundColor: val ? COLORS[val - 1] : '#0F172A' }} />;
        }))}
      </div>
      {over && <p className="text-sm font-bold text-[#EF4444]">Board Full — Press Restart</p>}
    </div>
  );
}

// === 10. CHESS ARENA ===
function ChessArena({ onScoreSubmit }: { onScoreSubmit: (s: number) => void }) {
  const initBoard = () => [
    ['r','n','b','q','k','b','n','r'],
    ['p','p','p','p','p','p','p','p'],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['','','','','','','',''],
    ['P','P','P','P','P','P','P','P'],
    ['R','N','B','Q','K','B','N','R'],
  ];
  const GLYPH: Record<string, string> = {
    K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙',
    k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
  };
  const [board, setBoard] = useState(initBoard);
  const [sel, setSel] = useState<[number, number] | null>(null);
  const [score, setScore] = useState(0);
  const [turn, setTurn] = useState<'W' | 'B'>('W');

  const isWhite = (ch: string) => ch !== '' && ch === ch.toUpperCase();

  const clickSq = (r: number, c: number) => {
    const piece = board[r][c];
    if (sel) {
      const [sr, sc] = sel;
      const moving = board[sr][sc];
      if (sr === r && sc === c) { setSel(null); return; }
      if (piece && isWhite(piece) === isWhite(moving)) { setSel([r, c]); return; }
      const nb = board.map((row) => [...row]);
      const cap = nb[r][c];
      nb[r][c] = moving;
      nb[sr][sc] = '';
      setBoard(nb);
      setSel(null);
      if (cap) {
        sound.score();
        const ns = score + 150;
        setScore(ns);
        onScoreSubmit(ns);
      } else sound.click();
      setTurn(turn === 'W' ? 'B' : 'W');
    } else if (piece && ((turn === 'W' && isWhite(piece)) || (turn === 'B' && !isWhite(piece)))) {
      setSel([r, c]);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 p-3">
      <div className="flex items-center gap-4 text-xs font-mono">
        <span>Turn: <strong className={turn === 'W' ? 'text-[#38BDF8]' : 'text-[#EF4444]'}>{turn === 'W' ? 'White' : 'Black'}</strong></span>
        <span>Captures <strong className="text-[#38BDF8]">{score}</strong></span>
        <button type="button" onClick={() => { setBoard(initBoard()); setSel(null); setTurn('W'); setScore(0); }} className="px-3 py-1 rounded-lg bg-[#3B82F6] cursor-pointer">Reset</button>
      </div>
      <div className="grid grid-cols-8 border-2 border-[#38BDF8]/40 rounded-lg overflow-hidden">
        {board.map((row, r) => row.map((sq, c) => {
          const light = (r + c) % 2 === 0;
          const active = sel?.[0] === r && sel?.[1] === c;
          return (
            <button
              key={`${r}-${c}`}
              type="button"
              onClick={() => clickSq(r, c)}
              className={`w-10 h-10 sm:w-12 sm:h-12 flex items-center justify-center text-2xl sm:text-3xl cursor-pointer ${active ? 'bg-[#3B82F6]/60' : light ? 'bg-[#1E293B]' : 'bg-[#0B1120]'} ${sq && isWhite(sq) ? 'text-[#38BDF8]' : 'text-[#EF4444]'}`}
            >
              {GLYPH[sq] || ''}
            </button>
          );
        }))}
      </div>
    </div>
  );
}

export function PuzzleEngine({ game, onScoreSubmit }: GameEngineProps) {
  return (
    <div className="w-full h-full bg-[#07090F] flex items-center justify-center overflow-auto select-none">
      {game.variant === '2048' && <Game2048 onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'tictactoe' && <TicTacToe onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'connect4' && <Connect4 onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'mines' && <Minesweeper onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'memory' && <MemoryMatrix onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'wordvault' && <WordVault onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'match3' && <ColorMatch onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'circuit' && <CircuitGrid onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'tetris' && <TetrisGame onScoreSubmit={onScoreSubmit} />}
      {game.variant === 'chess' && <ChessArena onScoreSubmit={onScoreSubmit} />}
    </div>
  );
}
