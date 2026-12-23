import { useState } from 'react';
import { LogOut, Trophy, Heart, Clock, Check } from 'lucide-react';
import type { GameDefinition, UserRating } from '../types';
import { useAuth } from '../context/AuthContext';
import { getDisplayRating } from '../utils/storage';
import { GAME_BY_ID } from '../data/games';
import { GameCard } from './GameCard';

const SWATCHES = ['#38BDF8', '#3B82F6', '#8B5CF6', '#A855F7', '#EF4444', '#EC4899', '#10B981'];

interface ProfileViewProps {
  favorites: string[];
  recent: string[];
  userRatings: Record<string, UserRating>;
  onPlayGame: (game: GameDefinition) => void;
  onToggleFavorite: (gameId: string) => void;
}

export function ProfileView({
  favorites,
  recent,
  userRatings,
  onPlayGame,
  onToggleFavorite,
}: ProfileViewProps) {
  const { user, logOut, updateProfile, openAuthModal } = useAuth();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarColor, setAvatarColor] = useState(user?.avatarColor || SWATCHES[0]);
  const [saveMsg, setSaveMsg] = useState('');

  if (!user) {
    return (
      <div className="rounded-2xl bg-[#0F1320] border border-white/10 p-10 text-center max-w-xl mx-auto my-8">
        <h2 className="font-display text-2xl font-extrabold text-white">Your 3X Player Profile</h2>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Sign up or log in to save your favorite games, keep track of personal best high scores across sessions, and customize your gamer profile.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#EF4444] text-white font-display font-bold text-sm cursor-pointer"
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="px-6 py-2.5 rounded-xl bg-white/8 hover:bg-white/14 text-white font-semibold text-sm cursor-pointer"
          >
            Log In
          </button>
        </div>
      </div>
    );
  }

  const favGames = favorites.map((id) => GAME_BY_ID.get(id)).filter((g): g is GameDefinition => Boolean(g));
  const recentGames = recent.map((id) => GAME_BY_ID.get(id)).filter((g): g is GameDefinition => Boolean(g));
  const scoreEntries = Object.entries(user.highScores)
    .map(([gameId, score]) => ({ game: GAME_BY_ID.get(gameId), score }))
    .filter((x): x is { game: GameDefinition; score: number } => Boolean(x.game))
    .sort((a, b) => b.score - a.score);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const res = updateProfile({ username, bio, avatarColor });
    if (res.ok) {
      setEditing(false);
      setSaveMsg('Profile updated');
      setTimeout(() => setSaveMsg(''), 2200);
    } else {
      setSaveMsg(res.error || 'Could not update profile');
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header Card */}
      <section className="rounded-2xl bg-[#0F1320] border border-white/10 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <div
            className="w-16 h-16 rounded-2xl flex items-center justify-center font-display text-2xl font-extrabold text-white shrink-0 shadow-lg"
            style={{ backgroundColor: user.avatarColor }}
          >
            {user.username.slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-extrabold text-white truncate">{user.username}</h1>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              {user.email} <span aria-hidden="true">·</span> Joined {user.createdAt}
            </p>
            <p className="text-sm text-[#CBD5E1] mt-1.5">{user.bio}</p>
            {saveMsg && (
              <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#34D399]">
                <Check className="w-3.5 h-3.5" /> {saveMsg}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setUsername(user.username);
              setBio(user.bio);
              setAvatarColor(user.avatarColor);
              setEditing((v) => !v);
            }}
            className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-sm font-semibold text-white cursor-pointer"
          >
            {editing ? 'Cancel' : 'Edit Profile'}
          </button>
          <button
            type="button"
            onClick={logOut}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/30 text-sm font-semibold text-[#FCA5A5] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </section>

      {editing && (
        <form onSubmit={handleSave} className="rounded-2xl bg-[#0F1320] border border-[#38BDF8]/30 p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-[#CBD5E1]">Gamer Tag</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={20}
              className="mt-1.5 w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/12 text-white text-sm"
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-[#CBD5E1]">Bio</span>
            <input
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={120}
              className="mt-1.5 w-full px-3 py-2 rounded-xl bg-[#07090F] border border-white/12 text-white text-sm"
            />
          </label>
          <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#94A3B8] mr-1">Avatar Color</span>
              {SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarColor(hex)}
                  className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${avatarColor === hex ? 'ring-2 ring-white scale-110' : ''}`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Choose ${hex}`}
                />
              ))}
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-bold cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Stats Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Favorite Games', value: favGames.length, color: '#EF4444' },
          { label: 'Saved High Scores', value: scoreEntries.length, color: '#38BDF8' },
          { label: 'Games Played', value: user.gamesPlayedCount || recentGames.length, color: '#A855F7' },
          { label: 'Games Rated', value: Object.keys(userRatings).length, color: '#F59E0B' },
        ].map((st) => (
          <div key={st.label} className="rounded-2xl bg-[#0F1320] border border-white/8 p-5">
            <p className="text-xs text-[#94A3B8]">{st.label}</p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums" style={{ color: st.color }}>
              {st.value}
            </p>
          </div>
        ))}
      </section>

      {/* Saved High Scores Table */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#F59E0B]" />
          Saved High Scores
        </h2>
        {scoreEntries.length === 0 ? (
          <p className="rounded-2xl bg-[#0F1320] border border-white/8 p-6 text-sm text-[#94A3B8]">
            No high scores saved yet. Play any game and finish a round to record your best score here!
          </p>
        ) : (
          <div className="rounded-2xl bg-[#0F1320] border border-white/8 overflow-hidden">
            <table className="w-full text-sm text-left">
              <thead className="bg-[#0B0F1A] text-xs text-[#94A3B8] border-b border-white/8">
                <tr>
                  <th className="px-5 py-3 font-medium">Game</th>
                  <th className="px-5 py-3 font-medium">Category</th>
                  <th className="px-5 py-3 font-medium text-right">Personal Best</th>
                  <th className="px-5 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6">
                {scoreEntries.map(({ game, score }) => (
                  <tr key={game.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3 font-semibold text-white">{game.title}</td>
                    <td className="px-5 py-3 text-[#94A3B8] capitalize">{game.category}</td>
                    <td className="px-5 py-3 text-right font-mono font-bold text-[#38BDF8] tabular-nums">
                      {score.toLocaleString()} {game.scoreUnit}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onPlayGame(game)}
                        className="text-xs font-semibold text-[#A855F7] hover:text-white cursor-pointer"
                      >
                        Play Again
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Favorite Games */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
          <Heart className="w-5 h-5 text-[#EF4444]" />
          Favorite Games
        </h2>
        {favGames.length === 0 ? (
          <p className="text-sm text-[#94A3B8]">Tap the heart icon on any game card to add it to your favorites.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {favGames.map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite
                displayRating={getDisplayRating(g, userRatings).avg}
                userBest={user.highScores[g.id]}
                onPlay={onPlayGame}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recently Played */}
      {recentGames.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-white inline-flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#38BDF8]" />
            Recently Played
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {recentGames.slice(0, 5).map((g) => (
              <GameCard
                key={g.id}
                game={g}
                isFavorite={favorites.includes(g.id)}
                displayRating={getDisplayRating(g, userRatings).avg}
                userBest={user.highScores[g.id]}
                onPlay={onPlayGame}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
