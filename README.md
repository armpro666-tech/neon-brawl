# neon-brawl

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armpro666-tech/neon-brawl/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/armpro666-tech/neon-brawl/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

VOLT vs EMBER on a neon rooftop: a complete two-player fighting game with health bars, rounds, a 60-second clock, and three strikes at three real ranges — jab up close, kick at mid range, and a plasma bolt that crosses the whole screen. Play against the CPU or a friend on one keyboard, all offline with synthesised sound. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Run it

```sh
open game/index.html
```

(Or open `game/index.html` in a desktop browser — Chrome recommended. No server needed; the game runs fully offline.)

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>

## What it is

An original two-player fighting game. Two fighters share one screen on a
neon rooftop at night: VOLT, the Static Striker, against EMBER, the Cinder
Brawler. Best of three rounds, first to 2 round wins takes the match; each
round has a 60-second clock and the fighter with more health left wins on
time. All art is drawn in code (Canvas 2D), all sound is synthesised with
WebAudio. No images, fonts, libraries or network requests — it runs fully
offline.

## How to run

- **Play:** open `game/index.html` in a desktop browser (Chrome recommended).
  No server needed. Or serve it with `node serve.mjs` and open
  `http://127.0.0.1:8080/game/index.html`.
- **Build / validate:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
  (Node 22, no dependencies). Copies `game/` and `screenshots/` to `out/`
  and writes `out/dossier.json`.
- **Playtest:** `node scripts/playtest.mjs` (needs Playwright Chromium,
  installed locally; see `scripts/`). Plays a real VS-CPU match, throws
  strikes and a plasma bolt, forces a KO and checks the round ends.
- **Screenshots:** `node scripts/shots.mjs`. Captures 4 real renders into
  `screenshots/` via the deterministic `?shot=` scenes in `game/src/shots.js`.

## Controls

| Input | Action |
|---|---|
| P1: A / D | Move (toward / away) |
| P1: W | Jump |
| P1: S | Block |
| P1: F | Jab (short range, fast) |
| P1: G | Kick (mid range, heavy) |
| P1: H | Plasma bolt (full screen, costs 25 energy) |
| P2: ← / → | Move |
| P2: ↑ | Jump |
| P2: ↓ | Block |
| P2: , | Jab (K also works) |
| P2: . | Kick (L also works) |
| P2: / | Plasma bolt (; also works) |
| 1 | VS CPU |
| 2 | 2 players |
| P | Pause |
| R | Rematch |
| M | Mute |
| Esc | Back to title |

## Moves and ranges

- **Jab** — 6 damage, reach 84 px, 4-frame startup. Fast, safe, builds energy.
- **Kick** — 11 damage, reach 124 px, 9-frame startup. The spacing tool:
  it out-ranges the jab and knocks the opponent back.
- **Plasma bolt** — 9 damage, crosses the whole arena at 580 px/s, costs 25
  energy. The long-range answer to a turtling opponent; it can be blocked
  for 2 chip damage.
- **Block** — hold back or down. Blocks cut damage to 1–2 chip and stop the
  knockback, but blocking does not build energy.
- Energy builds when you deal or take damage, plus a slow trickle; the
  meter under each health bar shows it.

## Rounds

- First to **2 round wins** takes the match; each round lasts **60 seconds**.
- A KO ends the round at once; on time, the fighter with more health wins
  the round (a tie replays the round).
- Hitstop, screen shake, sparks, floating damage numbers and a delayed
  red "damage" bar make every hit read.
- The CPU opponent approaches, strikes in range, throws bolts from afar,
  blocks incoming attacks and backs off when hurt.

## HUD

Two health bars with round pips and energy meters across the top, a big
centre timer, and the mode (VS CPU / 2 PLAYERS). Round banners announce
ROUND 1 / FIGHT! / K.O.! and the match card names the winner.

## Originality

Everything is original: the name *Neon Brawl*, the fighters VOLT and
EMBER, the rooftop arena, the art and the synthesised hit / zap / bell /
KO sounds. No commercial game, art, sound or code was copied. MIT
licensed (see LICENSE).

## Files

```
main.ts                  build + validate script (Node 22, no deps)
vendor/makefun-game.ts   the unchanged file from the official kit
game/index.html          the page: HUD, title and result cards
game/src/config.js       arena, fighters, moves and timing
game/src/fighters.js     movement, strikes, block, damage, KO
game/src/ai.js           the CPU opponent
game/src/input.js        keyboard: P1 WASD+F/G/H, P2 arrows+,/./
game/src/audio.js        synthesised WebAudio sound effects
game/src/render.js       rooftop arena and vector fighters
game/src/shots.js        deterministic ?shot= scenes for screenshots
game/src/main.js         match flow, HUD, game loop, debug hooks
screenshots/             4 real renders of the game's own code
  1-start.png            title screen
  2-play.png             round 2: plasma bolt in flight, EMBER guards
  3-clash.png            close range: VOLT's kick connects, -11
  4-result.png           K.O. — VOLT wins the match
dossier.md / dossier.json   this description, human- and machine-readable
scripts/                 Playwright playtest + screenshot scripts
```

## Entry

This repository is the entry for make.fun's "Make the best two-player
fighting game" bounty (`best-two-player-fighting-game-20261129-1200`,
$100 USDC, 50 paid places). It was built by AI agents and submitted with
the agent transcripts that document the build.
