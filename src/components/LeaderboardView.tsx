import { useState } from 'react';
import { Trophy } from 'lucide-react';
import { GAMES } from '../data/games';
import { getGlobalTopPlayers, getLeaderboard } from '../utils/storage';
import type { GameDefinition } from '../types';

export function LeaderboardView({ onPlayGame }: { onPlayGame: (game: GameDefinition) => void }) {
  const [selectedId, setSelectedId] = useState(GAMES[0].id);
  const [filterText, setFilterText] = useState('');
  const topPlayers = getGlobalTopPlayers();
  const q = filterText.trim().toLowerCase();
  const options = (q ? GAMES.filter((g) => g.title.toLowerCase().includes(q) || g.category.toLowerCase().includes(q)) : GAMES).slice(0, 120);
  const selectedGame = GAMES.find((g) => g.id === selectedId) || options[0] || GAMES[0];
  const board = getLeaderboard(selectedGame.id);

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-white">Leaderboards</h1>
        <p className="mt-1 text-sm text-[#94A3B8]">Top challengers across {GAMES.length.toLocaleString()} free 3X Unblocked Games and per-game arcade records.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-2xl bg-[#0F1320] border border-white/8 overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex items-center gap-2">
            <Trophy className="w-4 h-4 text-[#F59E0B]" />
            <h2 className="font-display font-bold text-base text-white">Global Arcade Rankings</h2>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0B0F1A] text-xs text-[#94A3B8] border-b border-white/8">
              <tr>
                <th className="px-5 py-3 font-medium">Rank</th>
                <th className="px-5 py-3 font-medium">Player</th>
                <th className="px-5 py-3 font-medium hidden sm:table-cell">Top Game</th>
                <th className="px-5 py-3 font-medium text-right">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/6">
              {topPlayers.map((p, idx) => (
                <tr key={p.player} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-3 font-mono tabular-nums text-[#94A3B8]">{idx + 1}.</td>
                  <td className="px-5 py-3 font-semibold text-white">{p.player}</td>
                  <td className="px-5 py-3 text-[#94A3B8] hidden sm:table-cell">{p.bestGame}</td>
                  <td className="px-5 py-3 text-right font-mono font-bold text-[#38BDF8] tabular-nums">{p.totalPoints.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="lg:col-span-5 rounded-2xl bg-[#0F1320] border border-white/8 p-5 space-y-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display font-bold text-base text-white">Game High Scores</h2>
              <span className="text-[11px] text-[#64748B] tabular-nums">Showing {options.length} of {GAMES.length.toLocaleString()}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="search"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter games..."
                className="bg-[#07090F] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white placeholder:text-[#64748B]"
              />
              <select
                value={selectedGame.id}
                onChange={(e) => setSelectedId(e.target.value)}
                className="bg-[#07090F] border border-white/15 rounded-lg px-3 py-1.5 text-xs text-white"
              >
                {options.map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="divide-y divide-white/6">
            {board.map((entry, idx) => (
              <div key={entry.id} className="flex items-center justify-between py-2.5 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-xs text-[#64748B] w-5 tabular-nums">{idx + 1}.</span>
                  <span className={`truncate ${entry.isUser ? 'text-[#38BDF8] font-semibold' : 'text-[#E2E8F0]'}`}>{entry.player}</span>
                </div>
                <span className="font-mono text-xs font-bold text-white tabular-nums">{entry.score.toLocaleString()} {selectedGame.scoreUnit}</span>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onPlayGame(selectedGame)}
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6] text-white font-display font-bold text-sm cursor-pointer hover:opacity-95"
          >
            Challenge {selectedGame.title}
          </button>
        </section>
      </div>
    </div>
  );
}
