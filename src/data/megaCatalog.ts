import type { ArtMotif, EngineType, GameCategory, GameDefinition, GamePalette } from '../types';

/**
 * Deterministic generator adding 200 unique playable games to EVERY category
 * (12 categories × 200 = 2,400 new games), bringing 3X Unblocked Games to 2,570
 * free, guest-accessible browser games with distinct sub-genres, palettes,
 * gameplay tuning, controls, and thumbnails.
 */

const PALETTES: GamePalette[] = [
  { primary: '#38BDF8', secondary: '#2563EB', accent: '#A855F7', bgFrom: '#0B1633', bgTo: '#070B18' },
  { primary: '#A855F7', secondary: '#6D28D9', accent: '#38BDF8', bgFrom: '#1A0F33', bgTo: '#090714' },
  { primary: '#EF4444', secondary: '#B91C1C', accent: '#38BDF8', bgFrom: '#2B0D18', bgTo: '#0A0710' },
  { primary: '#3B82F6', secondary: '#8B5CF6', accent: '#EF4444', bgFrom: '#0D132B', bgTo: '#07090F' },
  { primary: '#34D399', secondary: '#059669', accent: '#38BDF8', bgFrom: '#082221', bgTo: '#060C12' },
  { primary: '#F59E0B', secondary: '#D97706', accent: '#EF4444', bgFrom: '#261708', bgTo: '#0B080A' },
  { primary: '#EC4899', secondary: '#9D174D', accent: '#38BDF8', bgFrom: '#240B21', bgTo: '#0A060E' },
  { primary: '#22D3EE', secondary: '#0284C7', accent: '#F43F5E', bgFrom: '#071D29', bgTo: '#050A12' },
  { primary: '#84CC16', secondary: '#3F6212', accent: '#38BDF8', bgFrom: '#112109', bgTo: '#060C08' },
  { primary: '#F97316', secondary: '#C2410C', accent: '#A855F7', bgFrom: '#271207', bgTo: '#0B070A' },
];

const PATTERNS = ['grid', 'rings', 'lines', 'stars', 'dots', 'hex', 'ticks', 'horizon'] as const;
const WEATHERS = ['clear', 'rain', 'snow', 'storm', 'sunset', 'neon'] as const;
const DIFFS: Array<'Easy' | 'Medium' | 'Hard' | 'Extreme'> = ['Easy', 'Medium', 'Hard', 'Extreme'];

interface SubgenreSpec {
  label: string;
  engine: EngineType;
  variant: string;
  motif: ArtMotif;
  scoreUnit: string;
  nouns: string[];
  desc: string;
  controls: string;
  multiplayer?: string;
}

const ADJECTIVES = [
  'Neon', 'Turbo', 'Hyper', 'Midnight', 'Apex', 'Shadow', 'Quantum', 'Nitro', 'Crimson', 'Cobalt',
  'Solar', 'Lunar', 'Storm', 'Iron', 'Pulse', 'Vortex', 'Drift', 'Phantom', 'Cyber', 'Rapid',
  'Blaze', 'Frost', 'Volt', 'Omega', 'Nova', 'Rogue', 'Titan', 'Silver', 'Golden', 'Cosmic',
  'Vector', 'Ultra', 'Prime', 'Zero', 'Sonic', 'Flash', 'Steel', 'Wild', 'Epic', 'Grand',
];

const EDITION_WORDS = [
  'Arena', 'Rush', 'Zone', 'Run', 'Pro', 'Max', 'X', 'Strike', 'Force', 'Clash',
  'Quest', 'Dash', 'Shift', 'Edge', 'Heat', 'Core', 'Wave', 'Ops', 'Trials', 'Blitz',
  'Showdown', 'League', 'Circuit', 'Outlaw', 'Legend', 'Horizon', 'Fury', 'Series', 'Challenge', 'Raid',
];

const CATEGORY_SPECS: Record<GameCategory, SubgenreSpec[]> = {
  racing: [
    { label: 'Street Racing', engine: 'racing', variant: 'grandprix', motif: 'grandprix', scoreUnit: 'pts', nouns: ['Street', 'Boulevard', 'Avenue', 'Asphalt'], desc: 'Blast through glowing city streets against rival racers using crisp cornering and nitro boosts.', controls: 'WASD / Arrows to steer & drive · Space nitro' },
    { label: 'Highway Racing', engine: 'racing', variant: 'highway', motif: 'highway', scoreUnit: 'm', nouns: ['Highway', 'Freeway', 'Autobahn', 'Express'], desc: 'Weave through speeding traffic lanes at top speed to chain near-miss multipliers.', controls: 'A/D or Left/Right switch lanes · Space turbo' },
    { label: 'Car Drifting', engine: 'racing', variant: 'drift', motif: 'drift', scoreUnit: 'pts', nouns: ['Drift', 'Hairpin', 'Touge', 'Slide'], desc: 'Throw your coupe sideways around sweeping bends and link huge tire-smoke combos.', controls: 'WASD / Arrows · Space handbrake drift' },
    { label: 'Car Parking', engine: 'racing', variant: 'drag', motif: 'drag', scoreUnit: 'pts', nouns: ['Parking', 'Garage', 'Bay', 'Valet'], desc: 'Nail precision throttle, braking, and tight timing stops inside glowing parking zones.', controls: 'Space / Click to launch, brake, and lock in green zone' },
    { label: 'Police Chases', engine: 'racing', variant: 'highway', motif: 'highway', scoreUnit: 'm', nouns: ['Pursuit', 'Patrol', 'Siren', 'Interceptor'], desc: 'Outrun flashing interceptors down crowded expressways without clipping roadblocks.', controls: 'A/D or Arrows weave · Space nitro burst' },
    { label: 'Car Crashes', engine: 'specialty', variant: 'eggy', motif: 'offroad', scoreUnit: 'm', nouns: ['Crash', 'Wreck', 'Impact', 'Smash'], desc: 'Launch fragile physics rigs across treacherous ramps and see how far you survive intact.', controls: 'A/D or Left/Right Arrows for throttle & balance' },
    { label: 'Stunt Driving', engine: 'racing', variant: 'moto', motif: 'moto', scoreUnit: 'pts', nouns: ['Stunt', 'Ramp', 'Flip', 'Airborne'], desc: 'Launch off sky-high ramps, chain clean flips, and land upright for combo points.', controls: 'W/Up throttle · A/D tilt & flip · Space boost' },
    { label: 'Off-Road Driving', engine: 'specialty', variant: 'eggy', motif: 'offroad', scoreUnit: 'm', nouns: ['Offroad', 'Canyon', 'Dune', 'Mud'], desc: 'Climb bumpy ridges, rocky canyons, and bouncy bridges without flipping your payload.', controls: 'A/D or Left/Right Arrows smooth throttle' },
    { label: 'Supercar Racing', engine: 'racing', variant: 'hyperdrift', motif: 'hyperdrift', scoreUnit: 'pts', nouns: ['Supercar', 'Hypercar', 'Apex', 'GT'], desc: 'Pilot exotic twin-turbo machines around floodlit circuits with razor-sharp apex exits.', controls: 'WASD / Arrows · Space turbo slide' },
    { label: 'Open-World Driving', engine: 'racing', variant: 'subway', motif: 'hover', scoreUnit: 'm', nouns: ['Roam', 'Coastline', 'Cityline', 'Horizon'], desc: 'Cruise sprawling elevated lanes collecting coins, hitting speed gates, and dodging obstacles.', controls: 'A/D switch lanes · Space/Up jump · Down roll' },
  ],
  casual: [
    { label: 'Funny Physics', engine: 'randomsports', variant: 'basketball', motif: 'hoops', scoreUnit: 'pts', nouns: ['Ragdoll', 'Wobble', 'Floppy', 'Bouncy'], desc: 'Laugh-out-loud floppy ragdoll physics with shifting arenas and wild random modifiers.', controls: 'P1: W · P2: Up Arrow · Switch 1P Solo / AI / 2P', multiplayer: '1P / AI / 2P Local' },
    { label: 'Obstacle Challenges', engine: 'specialty', variant: 'grapple', motif: 'geo', scoreUnit: 'm', nouns: ['Obstacle', 'Gauntlet', 'Course', 'Leap'], desc: 'Swing and launch over tricky gaps using tight momentum timing and clutch releases.', controls: 'Hold Click / Space to swing · Release to launch' },
    { label: 'Rage Games', engine: 'platformer', variant: 'geometry', motif: 'geo', scoreUnit: 'm', nouns: ['Spike', 'Climb', 'Panic', 'Chaos'], desc: 'Zero-mercy precision runner where split-second timing is the difference between glory and restart.', controls: 'Space / Click / Tap to jump' },
    { label: 'Endless Runners', engine: 'platformer', variant: 'jetpack', motif: 'jetpack', scoreUnit: 'm', nouns: ['Runner', 'Dash', 'Sprint', 'Jet'], desc: 'Fly and sprint endlessly through laser gates collecting gleaming bonus rings.', controls: 'Hold Space / Click / Touch to boost upward' },
    { label: 'Mini-Games', engine: 'specialty', variant: 'kitchen', motif: 'match3', scoreUnit: 'pts', nouns: ['Kitchen', 'Snack', 'Order', 'Taco'], desc: 'Rapid-fire order combos testing quick focus and click speed under a ticking clock.', controls: 'Click / Tap matching buttons in order' },
    { label: 'Arcade Challenges', engine: 'arcade', variant: 'stack', motif: 'stack', scoreUnit: 'floors', nouns: ['Tower', 'Stack', 'Drop', 'Beam'], desc: 'Lock sliding neon blocks with pinpoint rhythm to build your highest tower.', controls: 'Space / Click / Tap to drop slab' },
    { label: 'Party Games', engine: 'randomsports', variant: 'soccer', motif: 'penalty', scoreUnit: 'goals', nouns: ['Party', 'Cup', 'Rumble', 'Brawl'], desc: 'Chaotic couch multiplayer fun where every round swaps physics, hats, and weather.', controls: 'P1: W · P2: Up Arrow · 1P AI / 2P Local', multiplayer: '1P / AI / 2P Local' },
  ],
  survival: [
    { label: 'Zombie Survival', engine: 'mission', variant: 'zombie', motif: 'zombie', scoreUnit: 'pts', nouns: ['Zombie', 'Undead', 'Horde', 'Outbreak'], desc: 'Outlast surging zombie waves, grab medkits, craft walls [B], and unlock Rapid Fire at 500 pts.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Island Survival', engine: 'mission', variant: 'island', motif: 'temple', scoreUnit: 'pts', nouns: ['Island', 'Atoll', 'Reef', 'Castaway'], desc: 'Scavenge glowing supplies on a stranded neon island while fending off escalating threats.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Monster Survival', engine: 'mission', variant: 'siege', motif: 'crimson-arena', scoreUnit: 'pts', nouns: ['Monster', 'Beast', 'Crypt', 'Rift'], desc: 'Stand your ground against relentless monster swarms using shield walls and sharp aim.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Wilderness Survival', engine: 'mission', variant: 'warmth', motif: 'cavern', scoreUnit: 'pts', nouns: ['Frost', 'Wilds', 'Tundra', 'Timber'], desc: 'Gather wood supplies to keep your warmth meter alive through freezing ambush waves.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Base Building', engine: 'mission', variant: 'outpost', motif: 'tank', scoreUnit: 'pts', nouns: ['Fort', 'Base', 'Bunker', 'Citadel'], desc: 'Deploy glowing defensive walls [B] to funnel enemies while holding the perimeter.', controls: 'WASD move · Click shoot · B build wall · H heal' },
    { label: 'Resource Collecting', engine: 'mission', variant: 'island', motif: 'circuit', scoreUnit: 'pts', nouns: ['Scrap', 'Cargo', 'Miner', 'Salvage'], desc: 'Scoop up energy crates and scrap to power upgrades and keep your vitals topped up.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Wave Survival', engine: 'mission', variant: 'laststand', motif: 'crimson-arena', scoreUnit: 'pts', nouns: ['Wave', 'Siege', 'Holdout', 'Stand'], desc: 'Endless escalating waves test your aim, kiting, wall placement, and medkit crafting.', controls: 'WASD move · Mouse aim/shoot · B build wall · H heal' },
    { label: 'Survival Crafting', engine: 'mission', variant: 'warmth', motif: 'mines', scoreUnit: 'pts', nouns: ['Craft', 'Forge', 'Camp', 'Shelter'], desc: 'Turn collected scrap into shield barriers [B] and medkits [H] under constant siege.', controls: 'WASD move · Mouse aim/shoot · B craft wall · H medkit' },
    { label: 'Escape Challenges', engine: 'mission', variant: 'storm', motif: 'vortex', scoreUnit: 'pts', nouns: ['Storm', 'Toxic', 'Escape', 'Ring'], desc: 'Stay inside the shrinking blue safe zone as the purple storm closes in around you.', controls: 'WASD move · Mouse aim/shoot · Stay in blue ring' },
  ],
  shooting: [
    { label: 'Arena Battles', engine: 'shooter', variant: 'crimson', motif: 'crimson-arena', scoreUnit: 'pts', nouns: ['Arena', 'Sector', 'Pit', 'Dome'], desc: 'Fast twin-stick neon arena action packed with dashing dodges and enemy waves.', controls: 'WASD move · Mouse aim & Click · Space dash' },
    { label: 'Target Practice', engine: 'shooter', variant: 'krunker', motif: 'sniper-strike', scoreUnit: 'pts', nouns: ['Flick', 'Target', 'Scope', 'Bullseye'], desc: 'Test raw aim speed and accuracy on glowing flick-shot targets against the clock.', controls: 'Mouse aim & Click to shoot · 1/2/3 weapons' },
    { label: 'Team Battles', engine: 'shooter', variant: 'shell', motif: 'shell', scoreUnit: 'pts', nouns: ['Squad', 'Team', 'Platoon', 'Banner'], desc: 'Tactical arena skirmishes featuring cover blocks, fast reloads, and rival bots.', controls: 'WASD move · Mouse aim & Click · Space dash' },
    { label: 'AI Opponents', engine: 'shooter', variant: 'tank', motif: 'tank', scoreUnit: 'pts', nouns: ['Bot', 'Tank', 'Duel', 'Mech'], desc: 'Outsmart agile AI opponents or battle a friend locally with bouncing plasma shots.', controls: 'P1: WASD + Space · P2: Arrows + Enter', multiplayer: '1P / 2P Local' },
    { label: 'Paintball', engine: 'shooter', variant: 'shell', motif: 'shell', scoreUnit: 'pts', nouns: ['Paint', 'Splash', 'Color', 'Chroma'], desc: 'Vibrant, family-friendly paintball arena clashes with crisp cover and quick dashes.', controls: 'WASD move · Mouse aim & Click · Space dash' },
    { label: 'Western Shootouts', engine: 'shooter', variant: 'sniper', motif: 'sniper-city', scoreUnit: 'pts', nouns: ['Canyon', 'Highnoon', 'Bandit', 'Sheriff'], desc: 'Quick-draw precision duel! Spot targets fast and nail clean one-shot takedowns.', controls: 'Mouse aim · Shift steady · Click fire' },
    { label: 'Space Battles', engine: 'shooter', variant: 'shmup', motif: 'shmup', scoreUnit: 'pts', nouns: ['Galaxy', 'Star', 'Orbit', 'Fleet'], desc: 'Pilot a nimble starfighter dodging asteroids and blasting rival alien squadrons.', controls: 'WASD / Arrows / Drag to fly · Space fire' },
    { label: 'Zombie Shooters', engine: 'shooter', variant: 'zombie', motif: 'zombie', scoreUnit: 'pts', nouns: ['Deadzone', 'Bunker', 'Night', 'Zed'], desc: 'Hold the floodlit bunker against surging waves of fictional neon zombies.', controls: 'WASD move · Mouse aim & Click · Space pulse' },
    { label: 'Time-Freeze Tactical', engine: 'specialty', variant: 'superhot', motif: 'crimson-arena', scoreUnit: 'pts', nouns: ['Chrono', 'Freeze', 'Slowmo', 'Matrix'], desc: 'Time moves only when you move! Sidestep laser bolts and shatter every target.', controls: 'WASD move (advances time) · Click fire' },
  ],
  missions: [
    { label: 'Secret Agent', engine: 'mission', variant: 'ops', motif: 'sniper-city', scoreUnit: 'pts', nouns: ['Agent', 'Cipher', 'Dossier', 'Covert'], desc: 'Infiltrate 4 guarded stages, hack terminals, evade patrol bots, and extract cleanly.', controls: 'WASD move · Mouse aim/shoot · Complete objectives & Extract' },
    { label: 'Police Missions', engine: 'mission', variant: 'police', motif: 'highway', scoreUnit: 'pts', nouns: ['Patrol', 'Badge', 'Precinct', 'Dispatch'], desc: 'Clear city checkpoints, secure alerts, and reach the extraction point before time runs out.', controls: 'WASD move · Mouse aim/shoot · Clear all objectives' },
    { label: 'Bank Heist', engine: 'mission', variant: 'heist', motif: 'mines', scoreUnit: 'pts', nouns: ['Heist', 'Vault', 'Loot', 'Safe'], desc: 'Cut alarms, crack every vault node across 4 escalating floors, and escape with the score.', controls: 'WASD move · Mouse aim/shoot · Crack vaults & Extract' },
    { label: 'Rescue Missions', engine: 'mission', variant: 'rescue', motif: 'sniper-strike', scoreUnit: 'pts', nouns: ['Rescue', 'VIP', 'Medic', 'Evac'], desc: 'Reach every stranded VIP, clear patrol bots, and sprint to the green extraction pad.', controls: 'WASD move · Mouse aim/shoot · Rescue VIPs & Extract' },
    { label: 'Delivery Missions', engine: 'mission', variant: 'delivery', motif: 'hover', scoreUnit: 'pts', nouns: ['Courier', 'Parcel', 'Drop', 'Cargo'], desc: 'Deliver every urgent crate before the countdown expires while dodging security drones.', controls: 'WASD move · Mouse aim/shoot · Hit drop zones & Extract' },
    { label: 'Escape Missions', engine: 'mission', variant: 'escape', motif: 'shadow-run', scoreUnit: 'pts', nouns: ['Escape', 'Breakout', 'Hatch', 'Lock'], desc: 'Flip breaker boxes, unlock escape hatches, and sprint out past roaming guards.', controls: 'WASD move · Mouse aim/shoot · Unlock hatches & Extract' },
    { label: 'Treasure Hunting', engine: 'mission', variant: 'treasure', motif: 'temple', scoreUnit: 'pts', nouns: ['Relic', 'Treasure', 'Shrine', 'Gold'], desc: 'Claim every glowing relic across 4 guarded ruins and make it out alive.', controls: 'WASD move · Mouse aim/shoot · Claim relics & Extract' },
    { label: 'Stealth Missions', engine: 'mission', variant: 'stealth', motif: 'ninja', scoreUnit: 'pts', nouns: ['Stealth', 'Ghost', 'Shadow', 'Silent'], desc: 'Slip past neon patrols, disable security relays, and extract unseen.', controls: 'WASD move · Mouse aim/shoot · Override relays & Extract' },
    { label: 'Military Strategy', engine: 'mission', variant: 'military', motif: 'tank', scoreUnit: 'pts', nouns: ['Comms', 'Radar', 'Bunker', 'Tactical'], desc: 'Secure radar arrays and supply depots across 4 high-alert tactical sectors.', controls: 'WASD move · Mouse aim/shoot · Secure nodes & Extract' },
    { label: 'Detective Missions', engine: 'mission', variant: 'detective', motif: 'circuit', scoreUnit: 'pts', nouns: ['Case', 'Clue', 'Trace', 'Mystery'], desc: 'Gather every clue node, avoid ambushes, and close out the case at extraction.', controls: 'WASD move · Mouse aim/shoot · Scan clues & Extract' },
    { label: 'Car Chase Missions', engine: 'mission', variant: 'carchase', motif: 'drift', scoreUnit: 'pts', nouns: ['Getaway', 'Roadblock', 'Chase', 'Intercept'], desc: 'Neutralize intercept checkpoints fast and outrun pursuit squads across 4 stages.', controls: 'WASD move · Mouse aim/shoot · Clear roadblocks & Extract' },
    { label: 'Story-Based', engine: 'mission', variant: 'story', motif: 'shmup', scoreUnit: 'pts', nouns: ['Chapter', 'Chronicle', 'Episode', 'Protocol'], desc: 'Multi-stage story mission chaining terminals, ambushes, and final extraction.', controls: 'WASD move · Mouse aim/shoot · Finish stage & Extract' },
  ],
  sports: [
    { label: 'Basketball', engine: 'sports', variant: 'basketball', motif: 'hoops', scoreUnit: 'pts', nouns: ['Hoops', 'Dunk', 'Court', 'Swish'], desc: 'Drain silky jump shots and clutch threes under blazing arena lights.', controls: 'Hold Click / Space to power shot arc · A/D move' },
    { label: 'Soccer', engine: 'sports', variant: 'penalty', motif: 'penalty', scoreUnit: 'goals', nouns: ['Soccer', 'Goal', 'Striker', 'Pitch'], desc: 'Pick your corner and whip unstoppable penalties past a diving keeper.', controls: 'Move mouse to aim · Click / Space to strike' },
    { label: 'American Football', engine: 'sports', variant: 'football', motif: 'football', scoreUnit: 'pts', nouns: ['Gridiron', 'Touchdown', 'Bowl', 'QB'], desc: 'Lead open receivers downfield with crisp arcs and score clutch touchdowns.', controls: 'Aim & Click to pass · Arrows to dodge defenders' },
    { label: 'Volleyball', engine: 'randomsports', variant: 'volleyball', motif: 'pingpong', scoreUnit: 'pts', nouns: ['Volley', 'Spike', 'Beach', 'Net'], desc: 'Hilarious 2v2 net rallies with shifting heights, hats, and weather.', controls: 'P1: W · P2: Up Arrow · 1P Solo / AI / 2P', multiplayer: '1P / AI / 2P Local' },
    { label: 'Tennis', engine: 'sports', variant: 'pingpong', motif: 'pingpong', scoreUnit: 'pts', nouns: ['Tennis', 'Rally', 'Slam', 'Spin'], desc: 'Blistering rooftop paddle rallies with angle spin and fast smashes.', controls: 'Mouse / W-S / Up-Down arrows' },
    { label: 'Boxing', engine: 'arcade', variant: 'duel', motif: 'duel', scoreUnit: 'wins', nouns: ['Boxing', 'Ring', 'KO', 'Glove'], desc: 'Head-to-head knockout duels inside the neon boxing ring.', controls: 'P1: A/D + Space · P2: Arrows + Enter', multiplayer: '1P / 2P Local' },
    { label: 'Skateboarding', engine: 'platformer', variant: 'ninja', motif: 'shadow-run', scoreUnit: 'm', nouns: ['Skate', 'Grind', 'Ollie', 'Rail'], desc: 'Carve neon rooftops, leap gaps, and land clean high-speed skate tricks.', controls: 'Space / Up double jump · Click boost' },
    { label: 'Hockey', engine: 'sports', variant: 'hockey', motif: 'hockey', scoreUnit: 'goals', nouns: ['Hockey', 'Puck', 'Rink', 'Ice'], desc: 'Rapid-fire glowing air hockey with bank-shot velocity physics.', controls: 'Mouse / Touch or WASD (P1) · Arrows (P2)', multiplayer: '1P / 2P Local' },
    { label: 'Golf', engine: 'sports', variant: 'freekick', motif: 'baseball', scoreUnit: 'pts', nouns: ['Golf', 'Drive', 'Green', 'Birdie'], desc: 'Aim precision arcs around obstacles to sink bullseye target strikes.', controls: 'Aim arc · Space / Click to swing' },
    { label: 'Racing Sports', engine: 'sports', variant: 'baseball', motif: 'baseball', scoreUnit: 'ft', nouns: ['Derby', 'Sprint', 'Track', 'Field'], desc: 'Nail sweet-spot timing for massive distance and stadium combo multipliers.', controls: 'Press Space / Click in the green strike ring' },
  ],
  action: [
    { label: '3D Tunnel', engine: 'tunnel', variant: 'slope', motif: 'slope', scoreUnit: 'pts', nouns: ['Slope', 'Drop', 'Ramp', 'Sphere'], desc: 'High-speed endless gravity descent dodging neon hazard blocks.', controls: 'A/D or Arrows steer · Space boost-hop' },
    { label: 'Warp Vortex', engine: 'tunnel', variant: 'vortex', motif: 'vortex', scoreUnit: 'pts', nouns: ['Vortex', 'Tunnel', 'Prism', 'Coil'], desc: 'Spin through shifting neon laser gates at accelerating velocity.', controls: 'Left/Right or A/D to rotate' },
    { label: 'Grapple Hook', engine: 'specialty', variant: 'grapple', motif: 'shadow-run', scoreUnit: 'm', nouns: ['Hook', 'Swing', 'Zip', 'Anchor'], desc: 'Latch ceiling pins and slingshot across towering neon skylines.', controls: 'Hold Click / Space to hook · Release to soar' },
    { label: 'Parkour Runner', engine: 'platformer', variant: 'ninja', motif: 'ninja', scoreUnit: 'm', nouns: ['Ninja', 'Rooftop', 'Slash', 'Parkour'], desc: 'Sprint, double-jump, and dodge lasers across midnight skyscrapers.', controls: 'Space/Up jump · Down slide · Click shuriken' },
    { label: 'Rhythm Dash', engine: 'platformer', variant: 'geometry', motif: 'geo', scoreUnit: 'm', nouns: ['Beat', 'Cube', 'Rhythm', 'Spike'], desc: 'Pure one-button spike vaulting locked to snappy arcade timing.', controls: 'Space / Click / Tap to jump' },
    { label: 'Tower Defense', engine: 'specialty', variant: 'td', motif: 'circuit', scoreUnit: 'pts', nouns: ['Defense', 'Citadel', 'Turret', 'Guard'], desc: 'Build Dart, Frost, and Plasma towers along winding lanes to halt waves.', controls: 'Select tower & click + build pads' },
  ],
  fighting: [
    { label: 'Stickman Brawl', engine: 'arcade', variant: 'duel', motif: 'duel', scoreUnit: 'wins', nouns: ['Stick', 'Brawl', 'Clash', 'Knockout'], desc: 'Fast 1v1 stickman duels with sharp lunges and instant rematches.', controls: 'P1: A/D + F/G · P2: Arrows + K/L', multiplayer: '1P / 2P Local' },
    { label: 'Cyber Dojo', engine: 'arcade', variant: 'duel', motif: 'ninja', scoreUnit: 'wins', nouns: ['Dojo', 'Karate', 'Blade', 'Strike'], desc: 'Master spacing and strike timing against CPU fighters or a friend.', controls: 'P1: A/D + F/G · P2: Arrows + K/L', multiplayer: '1P / 2P Local' },
    { label: 'Ring Fighter', engine: 'arcade', variant: 'duel', motif: 'crimson-arena', scoreUnit: 'wins', nouns: ['Boxer', 'Titan', 'Champion', 'Bout'], desc: 'Go toe-to-toe inside the floodlit arena to score clean KOs.', controls: 'P1: A/D + F/G · P2: Arrows + K/L', multiplayer: '1P / 2P Local' },
    { label: 'Weapon Clash', engine: 'arcade', variant: 'duel', motif: 'sniper-strike', scoreUnit: 'wins', nouns: ['Saber', 'Lance', 'Fist', 'Duelist'], desc: 'High-impact arena combat built for quick local couch rivalries.', controls: 'P1: A/D + F/G · P2: Arrows + K/L', multiplayer: '1P / 2P Local' },
  ],
  adventure: [
    { label: 'Space Corridor', engine: 'tunnel', variant: 'run3', motif: 'tunnel', scoreUnit: 'm', nouns: ['Corridor', 'Orbit', 'Drift', 'Star'], desc: 'Run and rotate walls inside crumbling deep-space octagonal tunnels.', controls: 'A/D shift & rotate · Space jump' },
    { label: 'Temple Quest', engine: 'platformer', variant: 'temple', motif: 'temple', scoreUnit: 'pts', nouns: ['Temple', 'Ruins', 'Relic', 'Altar'], desc: 'Leap elemental pools and gather relics across ancient neon shrines.', controls: 'A/D move · Space/Up jump' },
    { label: 'Cavern Explorer', engine: 'platformer', variant: 'cavern', motif: 'cavern', scoreUnit: 'pts', nouns: ['Cavern', 'Mine', 'Depths', 'Abyss'], desc: 'Explore glowing subterranean chasms leaping lava vents for gold.', controls: 'A/D move · Space double jump' },
    { label: 'Phase Shift', engine: 'platformer', variant: 'rift', motif: 'rift', scoreUnit: 'm', nouns: ['Rift', 'Portal', 'Dimension', 'Phase'], desc: 'Swap between Blue and Red reality mid-jump to cross solid laser bridges.', controls: 'Space jump · Shift/E swap phase' },
    { label: 'Stealth Crew', engine: 'specialty', variant: 'crew', motif: 'shmup', scoreUnit: 'pts', nouns: ['Crew', 'Station', 'Deck', 'Suspect'], desc: 'Fix station reactor nodes while sneaking past roaming red suspects.', controls: 'WASD / Arrows navigate safely' },
    { label: 'Sky Drop', engine: 'tunnel', variant: 'skydrop', motif: 'skydrop', scoreUnit: 'm', nouns: ['Freefall', 'Turbine', 'Descent', 'Sky'], desc: 'Plummet through rotating steel rings threading narrow gaps.', controls: 'A/D steer · Space brake-dive' },
  ],
  multiplayer: [
    { label: '2P Random Sports', engine: 'randomsports', variant: 'basketball', motif: 'hoops', scoreUnit: 'pts', nouns: ['Hoops2P', 'Dunk2P', 'Court2P', 'Rim2P'], desc: 'Wild 2v2 one-button basketball chaos with random arenas and hats.', controls: 'P1: W · P2: Up Arrow · 1P AI / 2P Local', multiplayer: '1P / AI / 2P Local' },
    { label: '2P Soccer Chaos', engine: 'randomsports', variant: 'soccer', motif: 'penalty', scoreUnit: 'goals', nouns: ['Kick2P', 'Pitch2P', 'Goal2P', 'Cup2P'], desc: 'Floppy bicycle kicks and icy pitches made for instant local rivalries.', controls: 'P1: W · P2: Up Arrow · 1P AI / 2P Local', multiplayer: '1P / AI / 2P Local' },
    { label: '2P Air Hockey', engine: 'sports', variant: 'hockey', motif: 'hockey', scoreUnit: 'goals', nouns: ['Puck2P', 'Rink2P', 'Ice2P', 'Blade2P'], desc: 'Head-to-head neon air hockey with fast paddle rebounds.', controls: 'P1: WASD · P2: Arrows', multiplayer: '1P / 2P Local' },
    { label: '2P Tank Battle', engine: 'shooter', variant: 'tank', motif: 'tank', scoreUnit: 'pts', nouns: ['Tank2P', 'Armor2P', 'Shell2P', 'Maze2P'], desc: 'Bank glowing plasma shells around tight steel walls to outscore your rival.', controls: 'P1: WASD+Space · P2: Arrows+Enter', multiplayer: '1P / 2P Local' },
    { label: '2P Stick Duel', engine: 'arcade', variant: 'duel', motif: 'duel', scoreUnit: 'wins', nouns: ['Duel2P', 'KO2P', 'Ring2P', 'Fist2P'], desc: 'Quick-fire couch stickman fighting showdown on one screen.', controls: 'P1: A/D+F/G · P2: Arrows+K/L', multiplayer: '1P / 2P Local' },
    { label: '2P Board Classics', engine: 'puzzle', variant: 'connect4', motif: 'connect4', scoreUnit: 'wins', nouns: ['Four2P', 'Board2P', 'Grid2P', 'Match2P'], desc: 'Turn-based strategy battle right on a single device against AI or friend.', controls: 'Click columns / squares on your turn', multiplayer: '1P / 2P Local' },
  ],
  puzzle: [
    { label: 'Number Merge', engine: 'puzzle', variant: '2048', motif: '2048', scoreUnit: 'pts', nouns: ['Merge', '2048', '4096', 'Tile'], desc: 'Slide luminous number tiles to chain high-value merges across the grid.', controls: 'WASD / Arrows / Swipe' },
    { label: 'Circuit Logic', engine: 'puzzle', variant: 'circuit', motif: 'circuit', scoreUnit: 'lvl', nouns: ['Circuit', 'Pipe', 'Flow', 'Node'], desc: 'Rotate energized fiber conduits to bridge every generator to its target.', controls: 'Click / Tap tiles to rotate' },
    { label: 'Mine Deduction', engine: 'puzzle', variant: 'mines', motif: 'mines', scoreUnit: 'pts', nouns: ['Mines', 'Sweep', 'Logic', 'Radar'], desc: 'Clean deduction grid with flagging mode and safe first-click protection.', controls: 'Click reveal · Right-click flag' },
    { label: 'Match-3 Gems', engine: 'puzzle', variant: 'match3', motif: 'match3', scoreUnit: 'pts', nouns: ['Gem', 'Prism', 'Crystal', 'Cascade'], desc: 'Swap adjacent neon gems to ignite chain cascades and bonus combos.', controls: 'Click two adjacent gems to swap' },
    { label: 'Word Decoder', engine: 'puzzle', variant: 'wordvault', motif: 'wordvault', scoreUnit: 'pts', nouns: ['Word', 'Cipher', 'Vault', 'Lex'], desc: 'Decode the hidden 5-letter keyword in 6 clever deduction guesses.', controls: 'Type letters · Enter submits' },
    { label: 'Block Drop', engine: 'puzzle', variant: 'tetris', motif: 'tetris', scoreUnit: 'pts', nouns: ['Block', 'Drop', 'Tetro', 'Stacker'], desc: 'Rotate falling neon blocks to clear full rows and climb speed levels.', controls: 'Arrows move/rotate · Down drop' },
    { label: 'Memory & Strategy', engine: 'puzzle', variant: 'chess', motif: 'chess', scoreUnit: 'pts', nouns: ['Chess', 'Tactic', 'Mate', 'Royal'], desc: 'Tactical 8x8 strategy board against AI or local opponent.', controls: 'Click piece then destination', multiplayer: '1P / 2P Local' },
  ],
  arcade: [
    { label: 'Brick Breakers', engine: 'arcade', variant: 'breaker', motif: 'breaker', scoreUnit: 'pts', nouns: ['Breaker', 'Paddle', 'Brick', 'Bounce'], desc: 'Smash glowing brick formations with multiball splits and crisp physics.', controls: 'Mouse / Left-Right Arrows · Space launch' },
    { label: 'Neon Snakes', engine: 'arcade', variant: 'snake', motif: 'snake', scoreUnit: 'pts', nouns: ['Snake', 'Serpent', 'Viper', 'Trail'], desc: 'Grow your energy tail through portal edges with turbo boost speed.', controls: 'WASD / Arrows · Hold Space turbo' },
    { label: 'Maze Chase', engine: 'arcade', variant: 'pacmaze', motif: 'pacmaze', scoreUnit: 'pts', nouns: ['Maze', 'Chomp', 'Pellet', 'Warp'], desc: 'Clear every energy dot while outsmarting four neon maze hunters.', controls: 'WASD / Arrows / Swipe' },
    { label: 'Gravity Flip', engine: 'arcade', variant: 'gravflip', motif: 'gravflip', scoreUnit: 'm', nouns: ['Gravity', 'Flip', 'Invert', 'Beam'], desc: 'Snap cleanly between floor and ceiling to thread oncoming laser walls.', controls: 'Space / Click / Tap to invert' },
    { label: 'Tower Stack', engine: 'arcade', variant: 'stack', motif: 'stack', scoreUnit: 'floors', nouns: ['Slab', 'Skyline', 'Pillar', 'Rise'], desc: 'Drop sliding neon blocks cleanly to keep your tower growing higher.', controls: 'Space / Click / Tap to lock slab' },
  ],
};

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function generateCategoryGames(category: GameCategory, count = 200): GameDefinition[] {
  const specs = CATEGORY_SPECS[category];
  const out: GameDefinition[] = [];
  const usedTitles = new Set<string>();

  for (let i = 0; i < count; i++) {
    const spec = specs[i % specs.length];
    const adjIdx = (i * 7 + Math.floor(i / specs.length) * 3) % ADJECTIVES.length;
    const nounIdx = (i * 3 + Math.floor(i / ADJECTIVES.length)) % spec.nouns.length;
    const edIdx = (i * 5 + Math.floor(i / 4) * 2) % EDITION_WORDS.length;

    let title = `${ADJECTIVES[adjIdx]} ${spec.nouns[nounIdx]} ${EDITION_WORDS[edIdx]}`;
    let bump = 2;
    while (usedTitles.has(title.toLowerCase())) {
      title = `${ADJECTIVES[(adjIdx + bump) % ADJECTIVES.length]} ${spec.nouns[nounIdx]} ${EDITION_WORDS[(edIdx + bump) % EDITION_WORDS.length]}`;
      bump++;
      if (bump > 40) {
        title = `${ADJECTIVES[adjIdx]} ${spec.nouns[nounIdx]} ${i + 1}`;
        break;
      }
    }
    usedTitles.add(title.toLowerCase());

    const catTag = category.slice(0, 3);
    const id = `mg-${catTag}-${String(i + 1).padStart(3, '0')}-${slugify(title)}`;
    const palette = PALETTES[(i + category.charCodeAt(0) * 3) % PALETTES.length];
    const difficulty = DIFFS[(i + Math.floor(i / 10)) % DIFFS.length];
    const weather = WEATHERS[(i * 3 + category.length) % WEATHERS.length];
    const pattern = PATTERNS[(i * 5 + category.charCodeAt(1)) % PATTERNS.length];

    out.push({
      id,
      slug: id,
      title,
      shortTitle: title.length > 18 ? `${ADJECTIVES[adjIdx]} ${spec.nouns[nounIdx]}` : title,
      category,
      subgenre: spec.label,
      tags: [category, spec.label.toLowerCase(), spec.engine, spec.variant, 'free', 'new'],
      description: `${spec.desc} (${spec.label} Edition · ${difficulty} tuning with ${weather} ambiance.)`,
      controls: spec.controls,
      engine: spec.engine,
      variant: spec.variant,
      artMotif: spec.motif,
      palette,
      isOriginal3X: i === 0 && (category === 'missions' || category === 'survival' || category === 'racing' || category === 'casual'),
      isFeatured: i < 2 && (category === 'racing' || category === 'survival' || category === 'missions'),
      isTrending: i < 3,
      isPopular: i % 15 === 0,
      isNewest: i < 12,
      multiplayerLabel: spec.multiplayer,
      baseRating: Math.round((4.2 + ((i * 7 + category.length) % 8) * 0.1) * 10) / 10,
      baseRatingsCount: 420 + ((i * 211 + category.charCodeAt(0) * 37) % 6800),
      basePlays: 12000 + ((i * 8741 + category.charCodeAt(1) * 1993) % 290000),
      scoreUnit: spec.scoreUnit,
      difficulty,
      controllerSupport: spec.engine !== 'puzzle' && spec.engine !== 'specialty' || spec.variant === 'grapple' || spec.variant === 'eggy',
      mobileSupport: true,
      addedDate: '2026-12-23',
      highScoreSeed:
        spec.engine === 'randomsports'
          ? 5
          : spec.engine === 'puzzle'
          ? 600 + (i % 15) * 120
          : spec.engine === 'mission'
          ? 900 + (i % 12) * 180
          : 500 + (i % 20) * 160,
      tuning: {
        speed: Number((0.86 + ((i % 9) * 0.05)).toFixed(2)),
        enemyScale: Number((0.85 + ((i % 7) * 0.08)).toFixed(2)),
        timer: 44 + (i % 6) * 5,
        weather,
        pattern,
      },
    });
  }

  return out;
}

const ALL_CATEGORIES: GameCategory[] = [
  'racing',
  'casual',
  'survival',
  'shooting',
  'missions',
  'sports',
  'action',
  'fighting',
  'adventure',
  'multiplayer',
  'puzzle',
  'arcade',
];

export const MEGA_GAMES: GameDefinition[] = ALL_CATEGORIES.flatMap((cat) =>
  generateCategoryGames(cat, 200)
);
