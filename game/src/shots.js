// Neon Brawl — deterministic demo scenes for screenshots.
// Each ?shot= scene sets a fixed match state (positions, HP, timer,
// poses, projectiles, particles) and the game then renders it frozen,
// so every screenshot is a real render of the game's own code.
import { BODY_H, BODY_W } from "./fighters.js";
import { FIGHTERS, MOVES } from "./config.js";

function showOnly(id) {
  for (const card of ["titleCard", "resultCard"]) {
    document.getElementById(card).classList.toggle("hidden", card !== id);
  }
  if (!id) {
    document.getElementById("titleCard").classList.add("hidden");
    document.getElementById("resultCard").classList.add("hidden");
  }
}

function sparkBurst(game, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const sp = 140 + (i % 4) * 70;
    game.particles.push({
      x, y,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.35, maxLife: 0.35, color, shape: "line",
    });
  }
}

export function setupShot(game, name) {
  const [p1, p2] = game.fighters;
  game.bolts = [];
  game.particles = [];
  game.floats = [];
  game.shakeMag = 0;
  game.hitstop = 0;
  game.paused = false;

  if (name === "start") {
    // Title screen: both fighters idle in the arena behind the card.
    game.phase = "title";
    game.mode = "cpu";
    game.round = 1;
    game.timer = 60;
    p1.reset(FIGHTERS[0].x, 1);
    p2.reset(FIGHTERS[1].x, -1);
    p1.wins = 0;
    p2.wins = 0;
    showOnly("titleCard");
    game._showBanner("", 0);
  } else if (name === "play") {
    // Mid-fight, round 2: VOLT has just thrown a plasma bolt across the
    // arena; EMBER is guarding. Health bars show the fight's progress.
    game.phase = "fight";
    game.mode = "cpu";
    game.round = 2;
    game.timer = 41;
    p1.reset(470, 1);
    p2.reset(880, -1);
    p1.wins = 1;
    p2.wins = 0;
    p1.hp = 72;
    p1.hpShown = 72;
    p1.energy = 40;
    p2.hp = 58;
    p2.hpShown = 58;
    p2.energy = 65;
    p1.state = "attack";
    p1.stateT = 13;
    p1.attack = { move: MOVES.bolt, hasHit: false, hasFired: true };
    p2.state = "block";
    p2.stateT = 8;
    game.bolts.push({ x: 690, y: 622 - 118, vx: 580, owner: 0, color: p1.boltColor, life: 3 });
    showOnly(null);
    game._showBanner("", 0);
  } else if (name === "clash") {
    // Close range: VOLT's kick connects, sparks and a damage number.
    game.phase = "fight";
    game.mode = "2p";
    game.round = 1;
    game.timer = 53;
    p1.reset(640, 1);
    p2.reset(742, -1);
    p1.wins = 0;
    p2.wins = 0;
    p1.hp = 88;
    p1.hpShown = 88;
    p1.energy = 22;
    p2.hp = 71;
    p2.hpShown = 71;
    p2.energy = 10;
    p1.state = "attack";
    p1.stateT = 10;
    p1.attack = { move: MOVES.kick, hasHit: true, hasFired: false };
    p2.state = "hit";
    p2.stateT = 3;
    p2._stun = 17;
    sparkBurst(game, 706, 622 - 108, "#ffe08a", 12);
    game.floats.push({ x: 742, y: 622 - BODY_H - 14, text: "-11", color: "#ffe08a", life: 0.9, maxLife: 0.9 });
    showOnly(null);
    game._showBanner("", 0);
  } else if (name === "result") {
    // The round is over: EMBER is down, VOLT raises a fist, the match
    // card names the winner.
    game.phase = "matchEnd";
    game.phaseT = 40;
    game.mode = "cpu";
    game.round = 2;
    game.timer = 23;
    p1.reset(560, 1);
    p2.reset(830, -1);
    p1.wins = 2;
    p2.wins = 0;
    p1.hp = 64;
    p1.hpShown = 64;
    p1.energy = 55;
    p2.hp = 0;
    p2.hpShown = 0;
    p2.energy = 30;
    p1.state = "win";
    p1.stateT = 20;
    p2.state = "ko";
    p2.stateT = 20;
    document.getElementById("resTitle").textContent = "K.O. — VOLT WINS THE MATCH";
    document.getElementById("resDetail").textContent = "VOLT takes it 2–0 · VS CPU · First to 2 rounds";
    showOnly("resultCard");
    game._showBanner("", 0);
    sparkBurst(game, 830, 622 - 90, "#ffffff", 10);
  } else {
    // Unknown scene: fall back to the title.
    setupShot(game, "start");
    return;
  }
  game._updateHUD();
}
