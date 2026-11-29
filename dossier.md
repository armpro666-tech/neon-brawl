# Neon Brawl — dossier

## Entry

- **Game:** Neon Brawl
- **Bounty:** Make the best two-player fighting game — `best-two-player-fighting-game-20261129-1200`
- **Prize:** $100 USDC, 50 paid places (1st $20 … 50th $1)
- **Opened:** 2026-11-29 21:00 JST (2026-11-29 12:00 UTC)
- **Final deadline:** 2026-11-30 21:00 JST (2026-11-30 12:00 UTC)
- **Author account:** @armpro666-tech (GitHub armpro666-tech)
- **License:** MIT (see LICENSE)

## What the player does

Two fighters share one neon rooftop at night: VOLT, the Static Striker,
against EMBER, the Cinder Brawler. Best of three rounds, first to 2 round
wins takes the match; each round has a 60-second clock. Two modes:

- **VS CPU (1):** fight the CPU opponent, which approaches, strikes in
  range, throws plasma bolts from afar, blocks incoming attacks and backs
  off when hurt.
- **2 players (2):** both fighters on one keyboard — P1 on WASD + F/G/H,
  P2 on the arrow keys + ,/./.

## Controls

- P1 — A/D move, W jump, S block, F jab, G kick, H plasma bolt
- P2 — ←/→ move, ↑ jump, ↓ block, , jab, . kick, / plasma bolt
  (K / L / ; also work as alternates)
- 1 — VS CPU; 2 — 2 players; P — pause; R — rematch; M — mute;
  Esc — back to title; buttons on the title and result cards do the same

## Moves and ranges

- Jab: 6 damage, reach 84 px, 4-frame startup — fast, builds energy
- Kick: 11 damage, reach 124 px, 9-frame startup — out-ranges the jab,
  heavy knockback
- Plasma bolt: 9 damage, crosses the whole arena at 580 px/s, costs 25
  energy — the long-range answer; blockable for 2 chip damage
- Block: hold back or down — cuts damage to 1–2 chip, stops knockback
- Energy builds on dealing/taking damage plus a slow trickle; the meter
  under each health bar shows it

## Rounds

- First to 2 round wins takes the match; 60 seconds per round
- A KO ends the round at once; on time, more health wins the round
  (a tie replays the round)
- Hitstop, screen shake, sparks, floating damage numbers, a delayed red
  "damage" bar on the health bar, and a KO flash make hits read

## Combat / tech

- Fixed 60 Hz simulation with an accumulator: fighters carry position,
  velocity, facing, HP, energy and a state machine (idle, walk, jump,
  attack, block, hit, blockstun, ko, win); attacks have startup / active /
  recovery frames and a real hitbox in front of the attacker
- Bodies never pass through each other; arena walls clamp movement;
  gravity and jump arcs; knockback with ground friction
- Plasma bolts are projectiles with a lifetime, a trail and a hit test
  against the defender's body box
- One code path for play and for screenshots: `?shot=` scenes build a
  fixed match state and render it frozen, so every screenshot is a real
  render of the game's own code

## Rendering / sound

- Single self-contained page: `game/index.html` + ES modules under
  `game/src/` (Canvas 2D, no libraries)
- Procedurally drawn: night sky, stars, neon moon, lit skyline, rooftop
  floor with a neon edge line; both fighters are original vector
  characters with glow, per-state poses (idle bob, walk cycle, jump tuck,
  punch/kick extension, guard, hit recoil, KO fall, win raise)
- DOM HUD: two health bars (with delayed red damage bar and low-HP
  pulse), round pips, energy meters, centre timer, mode label, round
  banners, title and result cards
- All sound synthesised with WebAudio: jab thwack, kick thud, block
  clink, bolt zap, jump whoosh, round bell, KO boom, win arpeggio

## Verification

- Playwright playtest (`node scripts/playtest.mjs`): title → intro →
  fight, P1 walks and damages the CPU, pause/resume, a plasma bolt seen
  in flight and hitting, a forced KO ending round 1 with P1 winning it,
  round 2 starting — 0 console errors, 0 failed/external requests
- Screenshots (`node scripts/shots.mjs`): 4 real renders at 1280×720,
  each under 256 KiB, 0 console errors, 0 failed/external requests
- Dossier build (`MAKEFUN_OUTPUT_DIR=out node main.ts`) run twice,
  byte-identical

## Screenshots

- `1-start.png` — title screen: VOLT vs EMBER, mode select, controls
- `2-play.png` — round 2 mid-fight: VOLT's plasma bolt crosses the arena,
  EMBER guards, health bars show the fight (72 vs 58)
- `3-clash.png` — close range: VOLT's kick connects, sparks, "-11"
- `4-result.png` — K.O. — VOLT wins the match 2–0, EMBER down
