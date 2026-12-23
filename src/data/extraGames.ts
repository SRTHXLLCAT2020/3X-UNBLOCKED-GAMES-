import type { ArtMotif, EngineType, GameCategory, GameDefinition, GamePalette } from '../types';

const PALETTES: GamePalette[] = [
  { primary: '#38BDF8', secondary: '#2563EB', accent: '#A855F7', bgFrom: '#0B1633', bgTo: '#070B18' },
  { primary: '#A855F7', secondary: '#6D28D9', accent: '#38BDF8', bgFrom: '#1A0F33', bgTo: '#090714' },
  { primary: '#EF4444', secondary: '#B91C1C', accent: '#38BDF8', bgFrom: '#2B0D18', bgTo: '#0A0710' },
  { primary: '#3B82F6', secondary: '#8B5CF6', accent: '#EF4444', bgFrom: '#0D132B', bgTo: '#07090F' },
  { primary: '#34D399', secondary: '#059669', accent: '#38BDF8', bgFrom: '#082221', bgTo: '#060C12' },
  { primary: '#F59E0B', secondary: '#D97706', accent: '#EF4444', bgFrom: '#261708', bgTo: '#0B080A' },
];

type SeedTuple = [
  title: string,
  category: GameCategory,
  engine: EngineType,
  variant: string,
  artMotif: ArtMotif,
  scoreUnit: string,
  description: string,
  controls: string,
  difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme',
  multiplayer?: string,
  original3x?: boolean
];

const EXTRA_SEEDS: SeedTuple[] = [
  // === 15 SPORTS GAMES ===
  ['Dunk Showdown', 'sports', 'sports', 'basketball', 'hoops', 'pts', 'Drain buzzer-beating threes and rising rim dunks under neon arena lights.', 'Hold Space / Click to power jump shot and release at the peak.', 'Easy'],
  ['Pitch Kings', 'sports', 'sports', 'penalty', 'penalty', 'goals', 'Step up to the spot and whip unstoppable strikes into tight corners.', 'Move cursor to aim · Click / Space to strike.', 'Medium'],
  ['Gridiron Blitz', 'sports', 'sports', 'football', 'football', 'pts', 'Thread deep spiral passes past blitzing safeties for game-winning drives.', 'Aim with mouse · Click to throw · Arrows to evade tacklers.', 'Medium'],
  ['Alley-Oop Mania', 'sports', 'randomsports', 'basketball', 'street-hoops', 'pts', 'Bouncy 2v2 arcade dunk chaos with shifting hoops and random gravity.', 'P1: W · P2: Up Arrow · 1P AI / 2P Local.', 'Easy', '1P AI / 2P Local'],
  ['Frost Soccer', 'sports', 'randomsports', 'soccer', 'penalty', 'goals', 'Wild icy-pitch soccer where every player slides and flips uncontrollably.', 'P1: W · P2: Up Arrow · 1P AI / 2P Local.', 'Easy', '1P AI / 2P Local'],
  ['Spike Beach', 'sports', 'randomsports', 'volleyball', 'pingpong', 'pts', 'High-flying twilight beach volleyball with random net heights and ball bounce.', 'P1: W · P2: Up Arrow · 1P AI / 2P Local.', 'Easy', '1P AI / 2P Local'],
  ['Endzone Chaos', 'sports', 'randomsports', 'football', 'football', 'TDs', 'Dive over chaotic tacklers and recover bouncing fumbles in wild stadiums.', 'P1: W · P2: Up Arrow · 1P AI / 2P Local.', 'Easy', '1P AI / 2P Local'],
  ['Grand Slam Rally', 'sports', 'sports', 'pingpong', 'pingpong', 'pts', 'Blistering rooftop racket duels with curved spin shots and fast volleys.', 'Mouse / W-S / Up-Down arrows to return the ball.', 'Medium'],
  ['Corner Kick Pro', 'sports', 'sports', 'freekick', 'freekick', 'pts', 'Curve dead-ball rockets over the defensive wall into bonus corner rings.', 'Move aim reticle · Click / Space to kick.', 'Medium'],
  ['Slugger Night', 'sports', 'sports', 'baseball', 'baseball', 'ft', 'Crush night-game fastballs deep into the neon bleachers for combo distance.', 'Press Space / Click inside the green strike zone.', 'Easy'],
  ['Ice Puck Turbo', 'sports', 'sports', 'hockey', 'hockey', 'goals', 'Lightning-fast glowing air hockey with bank-shot physics and rival AI.', 'Mouse / Touch or WASD to control paddle.', 'Medium', '1P / 2P Local'],
  ['Hoops Fever 3X', 'sports', 'sports', 'streethoops', 'street-hoops', 'pts', 'Original 3X moving-rim shootout built for blazing swish streak combos.', 'Hold Click / Space to charge shot arc and release.', 'Medium', undefined, true],
  ['Quarterback Rush', 'sports', 'sports', 'football', 'football', 'pts', 'Read open routes quickly and sling touchdowns under fierce pass pressure.', 'Click to throw toward moving receivers · Arrows to run.', 'Hard'],
  ['Penalty World Cup', 'sports', 'sports', 'penalty', 'penalty', 'goals', 'Knockout tournament shootout against a rapid-diving championship keeper.', 'Aim corner with cursor or arrows · Space to shoot.', 'Hard'],
  ['Sand Court Smash', 'sports', 'randomsports', 'volleyball', 'pingpong', 'pts', 'Unpredictable sunset volleyball showdown with giant float balls.', 'P1: W · P2: Up Arrow · 1P AI / 2P Local.', 'Easy', '1P AI / 2P Local'],

  // === 15 RACING GAMES ===
  ['Eggy Car', 'racing', 'specialty', 'eggy', 'offroad', 'm', 'Keep the golden egg balanced on your roof across steep winding hills!', 'A/D or Left/Right Arrows to feather gas and brake smoothly.', 'Medium'],
  ['Drive Mad', 'racing', 'specialty', 'eggy', 'moto', 'm', 'Tame bouncy monster-truck suspension over bumpy bridges without flipping cargo.', 'A/D or Left/Right Arrows to control balance and drive.', 'Hard'],
  ['Happy Wheels X', 'racing', 'specialty', 'eggy', 'offroad', 'm', 'Comical obstacle hill runner where reckless speed sends cargo flying.', 'Left/Right Arrows to tilt and accelerate over terrain.', 'Medium'],
  ['Bridge Truck', 'racing', 'specialty', 'eggy', 'grandprix', 'm', 'Carefully guide a fragile cargo rig across steep sky-high ridges.', 'A/D or Left/Right Arrows to accelerate and brake.', 'Hard'],
  ['Peak Climber', 'racing', 'specialty', 'eggy', 'moto', 'm', 'Tackle endless mountain waves while holding your fragile payload steady.', 'A/D or Left/Right Arrows for smooth throttle.', 'Medium'],
  ['Apex Drift Club', 'racing', 'racing', 'drift', 'drift', 'pts', 'Chain sideways drifts around tight neon hairpins for massive multipliers.', 'WASD / Arrows · Space handbrake drift.', 'Medium'],
  ['Tokyo Slide 3X', 'racing', 'racing', 'hyperdrift', 'hyperdrift', 'pts', 'Original 3X midnight circuit drifter built for high-angle twin turbo slides.', 'WASD / Arrows · Space drift.', 'Hard', undefined, true],
  ['Turbo Freeway', 'racing', 'racing', 'highway', 'highway', 'm', 'Thread between speeding expressway cars with clutch nitro weaves.', 'A/D or Left/Right switch lanes · Space nitro.', 'Medium'],
  ['Canyon Trial Bike', 'racing', 'racing', 'moto', 'offroad', 'pts', 'Land big-air dirtbike backflips across rocky desert jumps.', 'Up/W gas · A/D flip tilt · Space boost.', 'Hard'],
  ['Formula Volt', 'racing', 'racing', 'grandprix', 'grandprix', 'pts', 'Open-wheel electric street drifting around a floodlit night circuit.', 'WASD / Arrows · Space handbrake.', 'Medium'],
  ['Metro Hover', 'racing', 'racing', 'subway', 'hover', 'm', 'Carve through three neon metro lanes at blistering hoverboard speeds.', 'Left/Right Arrows to dodge traffic · Space turbo.', 'Easy'],
  ['Quarter Mile King', 'racing', 'racing', 'drag', 'drag', 'pts', 'Time every redline shift perfectly to blow rival dragsters off the strip.', 'Press Space inside the green RPM zone to shift.', 'Easy'],
  ['Night Express', 'racing', 'racing', 'highway', 'highway', 'm', 'Endless rain-slick highway weaving past pulsing taillights.', 'Left/Right Arrows switch lanes · Space nitro.', 'Medium'],
  ['Stunt Ridge Moto', 'racing', 'racing', 'moto', 'moto', 'pts', 'Soar over glowing launch ramps and stack clean mid-air flips.', 'W/Up accelerate · A/D rotate · Space nitro.', 'Hard'],
  ['Outrun Drift', 'racing', 'racing', 'drift', 'drift', 'pts', 'Smooth retro-neon asphalt drifting with endless tire smoke combos.', 'WASD / Arrows · Space handbrake.', 'Easy'],

  // === 15 ACTION & FIGHTING GAMES (8 ACTION + 7 FIGHTING) ===
  ['Stickman Hook', 'action', 'specialty', 'grapple', 'shadow-run', 'm', 'Latch your grapple rope onto ceiling pins and swing across huge gaps!', 'Hold Click / Space to hook & swing · Release to launch.', 'Easy'],
  ['Rope Swing Pro', 'action', 'specialty', 'grapple', 'ninja', 'm', 'High-velocity pendulum swinging across illuminated sky towers.', 'Hold Click / Space to swing · Release for air.', 'Medium'],
  ['Getting Over It X', 'action', 'specialty', 'grapple', 'cavern', 'm', 'Precision swing-and-release climbing challenge that tests pure patience.', 'Hold Click / Space to latch and build momentum.', 'Extreme'],
  ['Sky Grapple 3X', 'action', 'specialty', 'grapple', 'rift', 'm', 'Original 3X cyber-hook speedrunner across floating neon rings.', 'Hold Click / Space to grapple · Release to soar.', 'Medium', undefined, true],
  ['Web City Swing', 'action', 'specialty', 'grapple', 'shadow-run', 'm', 'Zip over midnight avenues by chaining effortless grapple arcs.', 'Hold Click / Space to latch nearest anchor.', 'Easy'],
  ['Cyber Blade Run', 'action', 'platformer', 'ninja', 'ninja', 'm', 'Leap skyscraper gaps and clear laser barricades at ninja pace.', 'Space / Up double-jump · Click / Tap boost.', 'Medium'],
  ['Pulse Runner', 'action', 'tunnel', 'vortex', 'vortex', 'pts', 'Spin rapidly inside a glowing warp tube dodging shifting pulse rings.', 'Left/Right or A/D to rotate around the core.', 'Hard'],
  ['Beat Cube Dash', 'action', 'platformer', 'geometry', 'geo', 'm', 'Snappy one-button spike-vaulting synced to high-speed rhythm tracks.', 'Space / Click / Tap to jump spikes.', 'Extreme'],
  ['Shadow Fist', 'fighting', 'arcade', 'duel', 'duel', 'wins', '1v1 stickman street brawl with crisp timing strikes and counter spacing.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local'],
  ['Cyber Fighter X', 'fighting', 'arcade', 'duel', 'duel', 'wins', 'Neon rooftop duel featuring quick dashes and knockback punches.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local'],
  ['Blade Clash', 'fighting', 'arcade', 'duel', 'duel', 'wins', 'Precision two-player showdown where every hit counts toward KO.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Hard', '1P / 2P Local'],
  ['Iron Boxer', 'fighting', 'arcade', 'duel', 'duel', 'wins', 'Go toe-to-toe inside the glowing canvas ring against a tough CPU boxer.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local'],
  ['Ninja Showdown', 'fighting', 'arcade', 'duel', 'ninja', 'wins', 'Rapid shinobi clash with fast lunge hits and instant rematches.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local'],
  ['Titan Brawl 3X', 'fighting', 'arcade', 'duel', 'duel', 'wins', 'Original 3X head-to-head arena fighter built for local couch rivalries.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local', true],
  ['Karate Pulse', 'fighting', 'arcade', 'duel', 'duel', 'wins', 'Fast one-button strike duels in a clean midnight dojo.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Easy', '1P / 2P Local'],

  // === 15 ADVENTURE GAMES ===
  ['Space Crew Impostor', 'adventure', 'specialty', 'crew', 'shmup', 'pts', 'Finish glowing spaceship tasks while sneaking past the red patrol suspect!', 'WASD / Arrows to move across the station.', 'Medium'],
  ['Station Sabotage', 'adventure', 'specialty', 'crew', 'crimson-arena', 'pts', 'Race to fix every reactor node before the roaming hunter corners you.', 'WASD / Arrows to dodge and complete tasks.', 'Medium'],
  ['Void Suspect', 'adventure', 'specialty', 'crew', 'tunnel', 'pts', 'Stealth-dash between glowing decks on a drifting orbital outpost.', 'WASD / Arrows to navigate safely.', 'Hard'],
  ['Temple Twins', 'adventure', 'platformer', 'temple', 'temple', 'pts', 'Elemental platform escape inspired by classic duo temple adventures.', 'Space / Up to leap hazards and grab relics.', 'Medium'],
  ['Jetpack Vault', 'adventure', 'platformer', 'jetpack', 'jetpack', 'm', 'Blast past vertical laser gates inside a high-security research wing.', 'Hold Space / Click to ignite jetpack.', 'Easy'],
  ['Ember Cave', 'adventure', 'platformer', 'cavern', 'cavern', 'pts', 'Explore glowing lava caverns dodging spikes and snagging gold shards.', 'Space / Up to jump (double jump enabled).', 'Medium'],
  ['Phase Runner', 'adventure', 'platformer', 'rift', 'rift', 'm', 'Shift cleanly between Blue and Red reality to pass solid obstacles.', 'Space jump · Shift/E swap Blue/Red phase.', 'Hard'],
  ['Starlight Rail', 'adventure', 'tunnel', 'rail', 'rail', 'm', 'Surf elevated cosmic rails above a glowing midnight galaxy.', 'Left/Right switch rail · Space jump.', 'Medium'],
  ['Orbital Drop', 'adventure', 'tunnel', 'skydrop', 'skydrop', 'm', 'Plummet endlessly through spinning atmospheric turbine rings.', 'Left/Right steer fall around blades.', 'Medium'],
  ['Prism Runner', 'adventure', 'tunnel', 'rush', 'prism', 'pts', 'Weave inside a kaleidoscope shaft overflowing with rotating barriers.', 'Left/Right or A/D to rotate cleanly.', 'Hard'],
  ['Cosmic Corridor', 'adventure', 'tunnel', 'run3', 'tunnel', 'm', 'Run and flip gravity walls through a crumbling deep-space corridor.', 'A/D shift & rotate · Space jump gaps.', 'Medium'],
  ['Dusk Parkour', 'adventure', 'platformer', 'shadow', 'shadow-run', 'pts', 'Leap across twilight skyscrapers chasing secret data fragments.', 'Space / Up double jump across gaps.', 'Medium'],
  ['Neon Maze Escape', 'adventure', 'arcade', 'pacmaze', 'pacmaze', 'pts', 'Collect every glowing orb in the labyrinth before ghosts trap you.', 'WASD / Arrows to steer through corridors.', 'Medium'],
  ['Sky Island Run', 'adventure', 'platformer', 'cavern', 'geo', 'pts', 'Hop floating stone platforms and grab bonus stars.', 'Space / Up to double jump.', 'Easy'],
  ['Chrono Quest 3X', 'adventure', 'platformer', 'rift', 'rift', 'm', 'Original 3X dimension-hopping expedition through shifting laser vaults.', 'Space jump · Shift swap phase.', 'Hard', undefined, true],

  // === 10 SHOOTING GAMES ===
  ['Time Freeze Strike', 'shooting', 'specialty', 'superhot', 'crimson-arena', 'pts', 'Time moves only when you move! Dodge slow-motion shots and shatter foes.', 'WASD move (advances time) · Click to fire.', 'Hard'],
  ['Bullet Time X', 'shooting', 'specialty', 'superhot', 'sniper-strike', 'pts', 'Tactical slow-mo arena shooter built for stylish matrix dodges.', 'WASD move · Mouse aim & Click fire.', 'Hard'],
  ['Balloon Defense', 'shooting', 'specialty', 'td', 'breaker', 'pts', 'Place Dart, Frost, and Plasma towers along the winding track to pop waves!', 'Select tower type and click + pads to build.', 'Medium'],
  ['Laser Citadel TD', 'shooting', 'specialty', 'td', 'circuit', 'pts', 'Fortify the neon winding lane with escalating plasma defense turrets.', 'Click build pads to deploy towers with gold.', 'Medium'],
  ['Neon TD Arena', 'shooting', 'specialty', 'td', 'prism', 'pts', 'Strategic wave-defense builder with freezing slows and rapid cannons.', 'Place towers on + nodes before waves leak.', 'Hard'],
  ['Drone Swarm', 'shooting', 'shooter', 'crimson', 'crimson-arena', 'pts', 'Twin-stick survival arena against relentless waves of cyber drones.', 'WASD move · Mouse aim & hold Click · Space dash.', 'Medium'],
  ['Reflex Aim Pro', 'shooting', 'shooter', 'krunker', 'sniper-strike', 'pts', 'Sharpen flick-shot speed and bullseye accuracy on timed moving targets.', 'Click targets rapidly before the timer ends.', 'Medium'],
  ['Starfighter X', 'shooting', 'shooter', 'shmup', 'shmup', 'pts', 'Classic vertical space shooter packed with rapid lasers and alien squads.', 'WASD / Arrows / Drag to fly & auto-fire.', 'Easy'],
  ['Deadzone Bunker', 'shooting', 'shooter', 'zombie', 'zombie', 'pts', 'Defend the central floodlight bunker against surging night hordes.', 'WASD move · Mouse aim & shoot.', 'Medium'],
  ['Vector Meteors', 'shooting', 'shooter', 'asteroid', 'asteroid', 'pts', 'Inertia-drift space blaster shattering waves of neon asteroids.', 'A/D rotate · W thrust · Space laser.', 'Medium'],

  // === 10 PUZZLE GAMES ===
  ['4096 Overdrive', 'puzzle', 'puzzle', '2048', '2048', 'pts', 'Fast-flowing number merge grid built for huge combo chains.', 'Arrow keys / WASD / Buttons to slide.', 'Medium'],
  ['Neon Logic Mines', 'puzzle', 'puzzle', 'mines', 'mines', 'pts', 'Crisp deduction minefield with flag mode and instant resets.', 'Click reveal · Flag toggle / Right-click flag.', 'Hard'],
  ['Gem Cascade', 'puzzle', 'puzzle', 'match3', 'match3', 'pts', 'Swap vibrant neon prisms to clear lines and rack up points.', 'Click two adjacent gems to swap.', 'Easy'],
  ['Cipher Word', 'puzzle', 'puzzle', 'wordvault', 'wordvault', 'pts', 'Six guesses to decode the hidden 5-letter arcade keyword.', 'Type letters and hit Enter to guess.', 'Medium'],
  ['Power Conduit', 'puzzle', 'puzzle', 'circuit', 'circuit', 'lvl', 'Rotate glowing fiber segments to link power across every node.', 'Click tiles to rotate conduit direction.', 'Medium'],
  ['Block Drop Classic', 'puzzle', 'puzzle', 'tetris', 'tetris', 'pts', 'Stack falling neon tetrominoes and clear full rows to climb speed tiers.', 'Arrows move & rotate · Down soft drop.', 'Medium'],
  ['Flip Pairs Pro', 'puzzle', 'puzzle', 'memory', 'memory', 'pts', 'Uncover matching neon symbol pairs with minimal moves.', 'Click cards to flip and match pairs.', 'Easy'],
  ['Grandmaster Chess', 'puzzle', 'puzzle', 'chess', 'chess', 'pts', 'Clean dark-mode 8x8 chess board for solo study or local matches.', 'Click piece then destination square.', 'Hard', '1P / 2P Local'],
  ['Gravity Discs', 'puzzle', 'puzzle', 'connect4', 'connect4', 'wins', 'Line up four glowing discs vertically, horizontally, or diagonally.', 'Click any column to drop your disc.', 'Easy', '1P / 2P Local'],
  ['Grid Duel 3X', 'puzzle', 'puzzle', 'tictactoe', 'tictactoe', 'wins', 'Fast X vs O tactical grid battle with AI and 2-player modes.', 'Click empty squares to claim your mark.', 'Easy', '1P / 2P Local', true],

  // === 10 MULTIPLAYER GAMES ===
  ['2P Hockey Blitz', 'multiplayer', 'sports', 'hockey', 'hockey', 'goals', 'High-speed local 2-player air hockey with blistering puck rebounds.', 'P1: WASD · P2: Arrows (or vs CPU).', 'Medium', '1P / 2P Local'],
  ['2P Paddle Clash', 'multiplayer', 'sports', 'pingpong', 'pingpong', 'pts', 'Head-to-head table tennis duel with spin control and rally acceleration.', 'P1: W/S · P2: Up/Down.', 'Medium', '1P / 2P Local'],
  ['2P Tank Arena', 'multiplayer', 'shooter', 'tank', 'tank', 'pts', 'Local tank skirmish firing plasma shells across an open neon arena.', 'P1: WASD + Space · P2: Arrows + Enter.', 'Medium', '1P / 2P Local'],
  ['2P Stick Brawl', 'multiplayer', 'arcade', 'duel', 'duel', 'wins', 'Instant couch fighting showdown to see who lands the fastest KO.', 'P1: A/D + Space · P2: Arrows + Enter.', 'Easy', '1P / 2P Local'],
  ['2P Hoops Random', 'multiplayer', 'randomsports', 'basketball', 'hoops', 'pts', 'Goofy two-player basketball chaos with random arenas and ball weights.', 'P1: W · P2: Up Arrow.', 'Easy', '1P AI / 2P Local'],
  ['2P Soccer Random', 'multiplayer', 'randomsports', 'soccer', 'penalty', 'goals', 'Hilarious local soccer flip kicks on icy, rainy, and beach pitches.', 'P1: W · P2: Up Arrow.', 'Easy', '1P AI / 2P Local'],
  ['2P Gridiron Random', 'multiplayer', 'randomsports', 'football', 'football', 'TDs', 'Local American football scramble packed with wild fumbles and tackles.', 'P1: W · P2: Up Arrow.', 'Easy', '1P AI / 2P Local'],
  ['2P Volley Random', 'multiplayer', 'randomsports', 'volleyball', 'pingpong', 'pts', 'Chaotic two-player net spikes with shifting heights and weather.', 'P1: W · P2: Up Arrow.', 'Easy', '1P AI / 2P Local'],
  ['2P Connect Four', 'multiplayer', 'puzzle', 'connect4', 'connect4', 'wins', 'Take turns dropping glowing discs to win four in a row.', 'Click columns to drop discs.', 'Easy', '1P / 2P Local'],
  ['2P Chess Match', 'multiplayer', 'puzzle', 'chess', 'chess', 'pts', 'Classic two-player board strategy right on a single screen.', 'Click piece then target square.', 'Hard', '1P / 2P Local'],

  // === 10 ARCADE & CASUAL GAMES (5 ARCADE + 5 CASUAL) ===
  ['Pizza Rush', 'casual', 'specialty', 'kitchen', 'match3', 'pts', 'Tap exact ingredient combos fast to fill customer pizza tickets before closing!', 'Click ingredient buttons in order.', 'Easy'],
  ['Burger Express', 'casual', 'specialty', 'kitchen', 'stack', 'pts', 'Assemble speedy kitchen orders under a ticking dinner-rush clock.', 'Tap ingredients matching each order ticket.', 'Easy'],
  ['Neon Taco Chef', 'casual', 'specialty', 'kitchen', 'memory', 'pts', 'Serve crisp custom taco plates in sequence to chain tip bonuses.', 'Tap requested toppings in order.', 'Easy'],
  ['Sky Tower Builder', 'arcade', 'arcade', 'stack', 'stack', 'floors', 'Time each block drop cleanly to stack a towering neon skyscraper.', 'Click / Space to drop moving slab.', 'Easy'],
  ['Turbo Serpent', 'arcade', 'arcade', 'snake', 'snake', 'pts', 'Classic glowing snake with turbo dash speed and warp-around edges.', 'WASD / Arrows · Hold Space for turbo.', 'Easy'],
  ['Brick Smash Neo', 'arcade', 'arcade', 'breaker', 'breaker', 'pts', 'Shatter rows of glowing neon bricks with bouncy paddle physics.', 'Mouse / Left-Right Arrows.', 'Easy'],
  ['Flip Gravity Run', 'arcade', 'arcade', 'gravflip', 'gravflip', 'm', 'Invert ceiling and floor gravity instantly to weave past laser walls.', 'Space / Click / Tap to flip gravity.', 'Medium'],
  ['Glider Wing', 'casual', 'platformer', 'flappy', 'flappy', 'gates', 'Gentle tap-to-fly glider threading illuminated turbine corridors.', 'Space / Click / Tap to boost upward.', 'Hard'],
  ['Cafe Dash 3X', 'casual', 'specialty', 'kitchen', 'wordvault', 'pts', 'Original 3X fast-order café minigame testing recall and click speed.', 'Tap listed ingredients quickly.', 'Easy', undefined, true],
  ['Dot Chomp Retro', 'arcade', 'arcade', 'pacmaze', 'pacmaze', 'pts', 'Zip around the arcade room gobbling dots while dodging patrol ghosts.', 'WASD / Arrows to steer.', 'Easy'],

  // === 12 MISSIONS & SURVIVAL GAMES (6 MISSIONS + 6 SURVIVAL) ===
  ['3X Blackout Ops', 'missions', 'mission', 'ops', 'sniper-city', 'pts', 'Original 3X covert op across 4 escalating stages. Hack security terminals, dodge patrolling guards, and reach the green Extraction zone before time expires.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Complete objectives then extract.', 'Hard', undefined, true],
  ['Hostage Rescue X', 'missions', 'mission', 'hostage', 'sniper-strike', 'pts', 'Breach 4 high-alert sectors to rescue every VIP hostage while clearing armed guard patrols and beating the mission timer.', 'WASD / Arrows move · Mouse aim & Click / Space to fire · Reach Extraction after rescue.', 'Medium'],
  ['Convoy Heist', 'missions', 'mission', 'ops', 'highway', 'pts', 'Multi-stage tactical heist. Neutralize relay nodes across guarded checkpoints and make a clean escape to the extraction point.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Extract before timer hits zero.', 'Hard'],
  ['Stealth Recon', 'missions', 'mission', 'ops', 'shadow-run', 'pts', 'Infiltrate neon rooftops across 4 covert stages, overriding security relays and evading patrol bots on the way to extraction.', 'WASD / Arrows move · Mouse aim & Click / Space to fire · Clear all relays then extract.', 'Medium'],
  ['Bomb Defusal Unit', 'missions', 'mission', 'bomb', 'mines', 'pts', 'Race the countdown clock through 4 tense zones to defuse every active charge (Alpha to Omega) and reach safe extraction.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Defuse all bombs then extract.', 'Hard'],
  ['Orbital Extraction', 'missions', 'mission', 'ops', 'shmup', 'pts', 'Board a compromised orbital station, hack mainframe cores under tight oxygen timers, and sprint to the extraction airlock.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Complete all cores then extract.', 'Extreme'],
  ['3X Last Stand', 'survival', 'mission', 'laststand', 'crimson-arena', 'pts', 'Original 3X endless wave arena. Grab scrap to unlock Rapid Fire at 500 pts, heal with medkits, and outlast escalating cyber squads.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Grab medkits & scrap.', 'Hard', undefined, true],
  ['Frostbite Survival', 'survival', 'mission', 'warmth', 'cavern', 'pts', 'Brutal sub-zero survival arena. Gather glowing wood bundles to keep your warmth above zero while fighting off relentless ambush waves.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Collect Wood to stay warm.', 'Hard'],
  ['Island Castaway', 'survival', 'mission', 'island', 'temple', 'pts', 'Stranded on a hostile neon island. Scavenge glowing supplies to maintain stamina, pick up medkits, and survive wave after wave.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Gather supplies to survive.', 'Medium'],
  ['Nightfall Siege', 'survival', 'mission', 'siege', 'zombie', 'pts', 'Hold the midnight perimeter against surging swarms. Kite enemies, collect scrap for Rapid Fire, and stay standing as waves accelerate.', 'WASD / Arrows move · Mouse aim & Click / Space to fire · Collect medkits & scrap.', 'Hard'],
  ['Toxic Zone Escape', 'survival', 'mission', 'storm', 'vortex', 'pts', 'A deadly purple storm closes in! Stay inside the shrinking blue safe ring while fending off fast hunters and grabbing medkits.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Stay inside the blue circle.', 'Extreme'],
  ['Endless Outpost', 'survival', 'mission', 'outpost', 'tank', 'pts', 'Fortify an isolated outpost against unstoppable armored waves. Unlock Rapid Fire at 500 pts and chase the top survival score.', 'WASD / Arrows move · Mouse aim & Click / Space to shoot · Grab medkits & scrap.', 'Medium'],
];

function slugify(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

export const EXTRA_GAMES: GameDefinition[] = EXTRA_SEEDS.map((tuple, idx) => {
  const [
    title,
    category,
    engine,
    variant,
    artMotif,
    scoreUnit,
    description,
    controls,
    difficulty,
    multiplayerLabel,
    isOriginal3X,
  ] = tuple;
  const slug = slugify(title);
  const id = `ex-${slug}`;
  const palette = PALETTES[idx % PALETTES.length];
  return {
    id,
    slug,
    title,
    shortTitle: title,
    category,
    tags: [category, engine, variant, 'free', 'new'],
    description,
    controls,
    engine,
    variant,
    artMotif,
    palette,
    isOriginal3X: Boolean(isOriginal3X),
    isFeatured: idx < 3 || idx === 30 || idx === 60 || idx === 100 || idx === 106,
    isTrending: idx % 7 === 0 || engine === 'mission',
    isPopular: idx % 5 === 0,
    isNewest: true,
    multiplayerLabel,
    baseRating: Math.round((4.3 + ((idx * 3) % 7) * 0.1) * 10) / 10,
    baseRatingsCount: 920 + ((idx * 379) % 5400),
    basePlays: 28000 + ((idx * 14923) % 210000),
    scoreUnit,
    difficulty,
    controllerSupport: engine !== 'specialty' || variant === 'grapple' || variant === 'eggy',
    mobileSupport: true,
    addedDate: '2026-12-23',
    highScoreSeed: engine === 'randomsports' ? 5 : engine === 'mission' ? 1200 + (idx % 6) * 240 : engine === 'puzzle' ? 850 + idx * 10 : 600 + idx * 25,
  };
});
