// Neon Brawl — shared constants: arena, fighters, moves, timing.
// All art, names and sounds are original; no assets are copied.
export const W = 1280;
export const H = 720;
export const FLOOR_Y = 622; // feet rest here
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 2400; // px/s^2
export const WALK_SPEED = 265; // px/s
export const JUMP_VEL = -820; // px/s
export const ROUND_TIME = 60; // seconds per round
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_ENERGY = 100;
export const BOLT_COST = 25;

// Moves: every strike has a real range, so spacing matters. Ranges are
// measured from the attacker's front edge.
export const MOVES = {
  jab: { name: "jab", startup: 4, active: 4, recover: 9, range: 84, height: 46, yOff: 118, dmg: 6, chip: 1, kb: 90, hitstun: 11, blockstun: 8, hitstop: 3, energy: 6 },
  kick: { name: "kick", startup: 9, active: 5, recover: 15, range: 124, height: 40, yOff: 96, dmg: 11, chip: 2, kb: 190, hitstun: 17, blockstun: 12, hitstop: 5, energy: 10 },
  bolt: { name: "bolt", startup: 12, active: 1, recover: 18, range: 0, height: 0, yOff: 0, dmg: 9, chip: 2, kb: 120, hitstun: 14, blockstun: 10, hitstop: 4, energy: 0, cost: BOLT_COST, speed: 580 },
};

// The two fighters. VOLT is the cyan striker, EMBER the orange brawler.
export const FIGHTERS = [
  {
    id: "volt",
    name: "VOLT",
    title: "the Static Striker",
    color: "#37e6ff",
    dark: "#0e7fa8",
    glow: "rgba(55,230,255,0.55)",
    accent: "#b8f6ff",
    boltColor: "#7df3ff",
    x: 430,
  },
  {
    id: "ember",
    name: "EMBER",
    title: "the Cinder Brawler",
    color: "#ff7a3c",
    dark: "#b3401a",
    glow: "rgba(255,122,60,0.55)",
    accent: "#ffd2b8",
    boltColor: "#ffb13c",
    x: 850,
  },
];

export const MODE_VS_CPU = "cpu";
export const MODE_VS_2P = "2p";
