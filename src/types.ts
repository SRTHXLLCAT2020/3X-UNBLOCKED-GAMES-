export type GameCategory =
  | 'sports'
  | 'racing'
  | 'action'
  | 'fighting'
  | 'adventure'
  | 'shooting'
  | 'missions'
  | 'survival'
  | 'multiplayer'
  | 'puzzle'
  | 'arcade'
  | 'casual';

export type EngineType =
  | 'tunnel'
  | 'sports'
  | 'randomsports'
  | 'racing'
  | 'shooter'
  | 'platformer'
  | 'arcade'
  | 'puzzle'
  | 'specialty'
  | 'mission';

export type ArtMotif =
  | 'slope'
  | 'tunnel'
  | 'vortex'
  | 'rail'
  | 'prism'
  | 'skydrop'
  | 'football'
  | 'hoops'
  | 'street-hoops'
  | 'penalty'
  | 'hockey'
  | 'pingpong'
  | 'baseball'
  | 'freekick'
  | 'drift'
  | 'moto'
  | 'hyperdrift'
  | 'highway'
  | 'offroad'
  | 'grandprix'
  | 'hover'
  | 'drag'
  | 'crimson-arena'
  | 'shell'
  | 'sniper-strike'
  | 'shmup'
  | 'zombie'
  | 'sniper-city'
  | 'tank'
  | 'asteroid'
  | 'shadow-run'
  | 'rift'
  | 'temple'
  | 'jetpack'
  | 'cavern'
  | 'ninja'
  | 'geo'
  | 'flappy'
  | 'breaker'
  | 'snake'
  | 'pacmaze'
  | 'gravflip'
  | 'duel'
  | 'stack'
  | '2048'
  | 'circuit'
  | 'mines'
  | 'chess'
  | 'connect4'
  | 'tictactoe'
  | 'tetris'
  | 'memory'
  | 'match3'
  | 'wordvault';

export interface GamePalette {
  primary: string;
  secondary: string;
  accent: string;
  bgFrom: string;
  bgTo: string;
}

export interface GameDefinition {
  id: string;
  slug: string;
  title: string;
  shortTitle: string;
  category: GameCategory;
  tags: string[];
  description: string;
  controls: string;
  engine: EngineType;
  variant: string;
  artMotif: ArtMotif;
  thumbnailImage?: string;
  palette: GamePalette;
  isOriginal3X?: boolean;
  isFeatured?: boolean;
  isTrending?: boolean;
  isPopular?: boolean;
  isNewest?: boolean;
  isFamous?: boolean;
  multiplayerLabel?: string;
  baseRating: number;
  baseRatingsCount: number;
  basePlays: number;
  scoreUnit: string;
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme';
  controllerSupport: boolean;
  mobileSupport: boolean;
  addedDate: string;
  highScoreSeed: number;
  subgenre?: string;
  tuning?: {
    speed?: number;
    enemyScale?: number;
    timer?: number;
    weather?: 'clear' | 'rain' | 'snow' | 'storm' | 'sunset' | 'neon';
    pattern?: 'grid' | 'rings' | 'lines' | 'stars' | 'dots' | 'hex' | 'ticks' | 'horizon';
  };
}

export interface LeaderboardEntry {
  id: string;
  player: string;
  score: number;
  gameId: string;
  date: string;
  isUser?: boolean;
}

export interface UserRating {
  stars: number;
  updatedAt: string;
}

export interface GameEngineProps {
  game: GameDefinition;
  onScoreSubmit: (score: number) => void;
  onBestScoreUpdate?: (score: number) => void;
  soundEnabled: boolean;
  gamepadState: GamepadInputState;
  touchInput?: TouchInputState;
  isPaused?: boolean;
}

export interface GamepadInputState {
  connected: boolean;
  name: string;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  axisX: number;
  axisY: number;
  actionA: boolean; // Jump / Confirm / Shoot
  actionB: boolean; // Dash / Brake / Alt
  actionX: boolean; // Secondary / Special
  start: boolean;
}

export interface TouchInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  action: boolean;
  alt: boolean;
}
