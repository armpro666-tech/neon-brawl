// Neon Brawl — the match: title, rounds, timer, KO, rematch; the HUD,
// the fixed-step loop, hitstop, screen shake, particles, and the
// deterministic ?shot= scenes (see shots.js).
import {
  ARENA_LEFT,
  ARENA_RIGHT,
  BOLT_COST,
  FIGHTERS,
  FLOOR_Y,
  H,
  MAX_ENERGY,
  MAX_HP,
  MODE_VS_2P,
  MODE_VS_CPU,
  MOVES,
  ROUND_TIME,
  ROUNDS_TO_WIN,
  W,
} from "./config.js";
import { Fighter } from "./fighters.js";
import { CPU } from "./ai.js";
import { Input, readFighterInput } from "./input.js";
import { SoundBank } from "./audio.js";
import { drawBackground, drawBolt, drawFighter, drawFloats, drawParticles } from "./render.js";
import { setupShot } from "./shots.js";

const $ = (id) => document.getElementById(id);
const DT = 1 / 60;

function el(tag, cls) {
  const d = document.createElement(tag);
  if (cls) d.className = cls;
  return d;
}

export class Game {
  constructor() {
    this.canvas = $("game");
    this.ctx = this.canvas.getContext("2d");
    this.input = new Input();
    this.sound = new SoundBank();
    this.cpu = new CPU();
    this.mode = MODE_VS_CPU;
    this.phase = "title"; // title | intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.fighters = [new Fighter(FIGHTERS[0], 0), new Fighter(FIGHTERS[1], 1)];
    this.bolts = [];
    this.particles = [];
    this.floats = [];
    this.hitstop = 0;
    this.shakeMag = 0;
    this.frozen = false; // ?shot= scenes: render a fixed frame
    this.renderClock = 0;
    this.paused = false;
    this.winner = null;
    this.roundWinner = null;
    this._bannerT = 0;
    this._acc = 0;
    this._last = 0;
    this._raf = 0;
    this._wireUI();
    this._updateHUD();
    const params = new URLSearchParams(location.search);
    const shot = params.get("shot");
    if (shot) {
      setupShot(this, shot);
      this.frozen = true;
      this.renderClock = 1200;
    }
  }

  // ---- UI wiring ----------------------------------------------------
  _wireUI() {
    const start = (mode) => {
      this.sound.ensure();
      this.sound.click();
      this.startMatch(mode);
    };
    $("btnCPU").addEventListener("click", () => start(MODE_VS_CPU));
    $("btn2P").addEventListener("click", () => start(MODE_VS_2P));
    $("btnRematch").addEventListener("click", () => start(this.mode));
    $("btnMenu").addEventListener("click", () => {
      this.sound.ensure();
      this.sound.click();
      this.toTitle();
    });
    window.addEventListener("keydown", (e) => {
      this.sound.ensure();
      if (this.phase === "title") {
        if (e.code === "Digit1" || e.code === "Enter" || e.code === "Space") start(MODE_VS_CPU);
        else if (e.code === "Digit2") start(MODE_VS_2P);
        return;
      }
      if (e.code === "KeyM") {
        this.sound.setMuted(!this.sound.muted);
        $("btnSound").textContent = this.sound.muted ? "Sound: Off" : "Sound: On";
      }
      if (e.code === "KeyP" && (this.phase === "fight" || this.phase === "intro")) {
        this.paused = !this.paused;
        this._showBanner(this.paused ? "PAUSED — P TO RESUME" : "", 0);
      }
      if (e.code === "KeyR" && this.phase !== "title") start(this.mode);
      if (e.code === "Escape") this.toTitle();
      if ((e.code === "Enter" || e.code === "Space") && this.phase === "matchEnd") start(this.mode);
    });
    $("btnSound").addEventListener("click", () => {
      this.sound.ensure();
      this.sound.setMuted(!this.sound.muted);
      $("btnSound").textContent = this.sound.muted ? "Sound: Off" : "Sound: On";
    });
    $("btnPause").addEventListener("click", () => {
      if (this.phase === "fight" || this.phase === "intro") {
        this.paused = !this.paused;
        this._showBanner(this.paused ? "PAUSED — P TO RESUME" : "", 0);
      }
    });
  }

  // ---- Match flow ---------------------------------------------------
  toTitle() {
    this.phase = "title";
    this.paused = false;
    this.winner = null;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.bolts = [];
    this.particles = [];
    this.floats = [];
    this.fighters[0].reset(FIGHTERS[0].x, 1);
    this.fighters[1].reset(FIGHTERS[1].x, -1);
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    $("titleCard").classList.remove("hidden");
    $("resultCard").classList.add("hidden");
    this._showBanner("", 0);
    this._updateHUD();
  }

  startMatch(mode) {
    this.mode = mode;
    this.paused = false;
    this.winner = null;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.bolts = [];
    this.particles = [];
    this.floats = [];
    for (const f of this.fighters) f.wins = 0;
    this._resetRoundPositions();
    this.cpu.reset();
    $("titleCard").classList.add("hidden");
    $("resultCard").classList.add("hidden");
    this.phase = "intro";
    this.phaseT = 0;
    this._showBanner(`ROUND ${this.round}`, 50);
    this.sound.bell();
    this._updateHUD();
  }

  _resetRoundPositions() {
    this.fighters[0].reset(FIGHTERS[0].x, 1);
    this.fighters[1].reset(FIGHTERS[1].x, -1);
    this.bolts = [];
  }

  _endRound(winner, reason) {
    this.roundWinner = winner;
    if (winner) winner.wins++;
    this.phase = "roundEnd";
    this.phaseT = 0;
    this.bolts = [];
    if (winner) {
      this._showBanner(reason === "timeout" ? `TIME UP — ${winner.name} TAKES IT` : `K.O.! — ${winner.name} TAKES ROUND ${this.round}`, 110);
    } else {
      this._showBanner("DRAW — ROUND AGAIN", 110);
    }
    this._updateHUD();
  }

  _endMatch(winner) {
    this.winner = winner;
    this.phase = "matchEnd";
    this.phaseT = 0;
    winner.setState("win");
    $("resTitle").textContent = `K.O. — ${winner.name} WINS THE MATCH`;
    $("resDetail").textContent = `${winner.name} takes it ${winner.wins}–${this.fighters[1 - winner.index].wins} · ${this.mode === MODE_VS_CPU ? "VS CPU" : "2 PLAYERS"} · First to ${ROUNDS_TO_WIN} rounds`;
    $("resultCard").classList.remove("hidden");
    this.sound.win();
    // Confetti burst.
    for (let i = 0; i < 60; i++) {
      this.particles.push({
        x: 200 + Math.random() * 880, y: -20 - Math.random() * 120,
        vx: (Math.random() - 0.5) * 120, vy: 60 + Math.random() * 160,
        life: 2.5, maxLife: 2.5,
        color: ["#37e6ff", "#ff7a3c", "#ff2fb3", "#ffe08a", "#ffffff"][i % 5],
        shape: "dot",
      });
    }
    this._updateHUD();
  }

  // ---- Per-tick update ----------------------------------------------
  _update(dt) {
    this.phaseT++;
    if (this._bannerT > 0) {
      this._bannerT--;
      if (this._bannerT === 0) $("banner").classList.remove("show");
    }
    // Particles and floats always animate.
    this._updateParticles(dt);

    if (this.phase === "title") {
      const events = [];
      for (const f of this.fighters) f.update(dt, null, this.fighters[1 - f.index], events);
      this._drainEvents(events);
      return;
    }
    if (this.phase === "intro") {
      if (this.phaseT === 50) {
        this._showBanner("FIGHT!", 40);
        this.sound.bell();
      }
      if (this.phaseT >= 72) {
        this.phase = "fight";
        this.phaseT = 0;
      }
      return;
    }
    if (this.phase === "roundEnd") {
      const events = [];
      for (const f of this.fighters) f.update(dt, null, this.fighters[1 - f.index], events);
      this._drainEvents(events);
      if (this.phaseT >= 110) {
        if (this.roundWinner && this.roundWinner.wins >= ROUNDS_TO_WIN) {
          this._endMatch(this.roundWinner);
        } else {
          if (this.roundWinner) this.round++; // a draw replays the same round
          this.timer = ROUND_TIME;
          this._resetRoundPositions();
          this.phase = "intro";
          this.phaseT = 0;
          this._showBanner(`ROUND ${this.round}`, 50);
          this.sound.bell();
        }
      }
      return;
    }
    if (this.phase === "matchEnd") {
      const events = [];
      for (const f of this.fighters) f.update(dt, null, this.fighters[1 - f.index], events);
      this._drainEvents(events);
      if (this.phaseT % 20 === 0 && this.particles.length < 120) {
        this.particles.push({
          x: 200 + Math.random() * 880, y: -20, vx: (Math.random() - 0.5) * 80, vy: 80 + Math.random() * 120,
          life: 2.5, maxLife: 2.5, color: ["#37e6ff", "#ff7a3c", "#ff2fb3", "#ffe08a"][this.phaseT % 4], shape: "dot",
        });
      }
      return;
    }
    // phase === "fight"
    if (this.paused) return;
    this.timer -= dt;
    const [p1, p2] = this.fighters;
    // Passive energy trickle.
    p1.energy = Math.min(MAX_ENERGY, p1.energy + 2 * dt);
    p2.energy = Math.min(MAX_ENERGY, p2.energy + 2 * dt);

    const events = [];
    const in1 = readFighterInput(this.input, 0, p1.facing);
    const in2 = this.mode === MODE_VS_2P ? readFighterInput(this.input, 1, p2.facing) : this.cpu.decide(p2, p1);
    p1.update(dt, in1, p2, events);
    p2.update(dt, in2, p1, events);
    this._updateBolts(dt, events);
    this._drainEvents(events);
    this.input.endTick();

    // Round end by KO or by the clock.
    if (!p1.alive || !p2.alive) {
      const winner = p1.alive ? p1 : p2.alive ? p2 : null;
      this._endRound(winner, "ko");
    } else if (this.timer <= 0) {
      this.timer = 0;
      let winner = null;
      if (p1.hp !== p2.hp) winner = p1.hp > p2.hp ? p1 : p2;
      this._endRound(winner, "timeout");
    }
    this._updateHUD();
  }

  _updateBolts(dt, events) {
    for (const b of this.bolts) {
      b.x += b.vx * dt;
      b.life -= dt;
    }
    this.bolts = this.bolts.filter((b) => b.life > 0 && b.x > ARENA_LEFT - 40 && b.x < ARENA_RIGHT + 40);
    for (const b of [...this.bolts]) {
      const target = this.fighters[1 - b.owner];
      if (!target.alive) continue;
      const box = target.bodyBox();
      if (b.x > box.x - 10 && b.x < box.x + box.w + 10 && b.y > box.y && b.y < box.y + box.h) {
        this.bolts.splice(this.bolts.indexOf(b), 1);
        target.takeHit(MOVES.bolt, b.x - Math.sign(b.vx) * 40, events);
      }
    }
  }

  _updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floats) f.life -= dt;
    this.floats = this.floats.filter((f) => f.life > 0);
    if (this.shakeMag > 0) this.shakeMag = Math.max(0, this.shakeMag - 30 * dt);
  }

  _drainEvents(events) {
    for (const e of events) {
      if (e.type === "sound") this.sound[e.name] && this.sound[e.name]();
      else if (e.type === "spark") {
        for (let i = 0; i < e.n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 120 + Math.random() * 320;
          this.particles.push({
            x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
            life: 0.35, maxLife: 0.35, color: e.color, shape: "line",
          });
        }
      } else if (e.type === "float") {
        this.floats.push({ x: e.x, y: e.y, text: e.text, color: e.color, life: 0.9, maxLife: 0.9 });
      } else if (e.type === "hitstop") {
        this.hitstop = Math.max(this.hitstop, e.frames);
      } else if (e.type === "shake") {
        this.shakeMag = Math.max(this.shakeMag, e.mag);
      } else if (e.type === "bolt") {
        this.bolts.push({ x: e.x, y: e.y, vx: e.vx, owner: e.owner, color: e.color, life: 3 });
      }
    }
  }

  // ---- HUD ------------------------------------------------------------
  _updateHUD() {
    const [p1, p2] = this.fighters;
    const setBar = (prefix, f) => {
      $(`${prefix}Fill`).style.width = `${(f.hp / MAX_HP) * 100}%`;
      $(`${prefix}Ghost`).style.width = `${(f.hpShown / MAX_HP) * 100}%`;
      $(`${prefix}Energy`).style.width = `${(f.energy / MAX_ENERGY) * 100}%`;
    };
    setBar("hp1", p1);
    setBar("hp2", p2);
    $("hudTime").textContent = this.phase === "fight" || this.phase === "intro" || this.phase === "roundEnd" || this.phase === "matchEnd"
      ? String(Math.max(0, Math.ceil(this.timer)))
      : "60";
    $("modeLabel").textContent = this.mode === MODE_VS_CPU ? "VS CPU" : "2 PLAYERS";
    for (let i = 0; i < ROUNDS_TO_WIN; i++) {
      $(`pip1-${i}`).classList.toggle("won", p1.wins > i);
      $(`pip2-${i}`).classList.toggle("won", p2.wins > i);
    }
    // Low-HP pulse.
    $("hp1Fill").classList.toggle("low", p1.hp <= 25);
    $("hp2Fill").classList.toggle("low", p2.hp <= 25);
  }

  _showBanner(text, frames) {
    const b = $("banner");
    if (!text) {
      b.classList.remove("show");
      this._bannerT = 0;
      return;
    }
    b.textContent = text;
    b.classList.add("show");
    this._bannerT = frames;
  }

  // ---- Render ---------------------------------------------------------
  _render() {
    const ctx = this.ctx;
    const t = this.frozen ? this.renderClock : performance.now();
    ctx.save();
    ctx.clearRect(0, 0, W, H);
    if (this.shakeMag > 0.3) {
      ctx.translate((Math.random() - 0.5) * this.shakeMag, (Math.random() - 0.5) * this.shakeMag);
    }
    drawBackground(ctx, t);
    // Fighter order: draw the one further back first (not needed here).
    for (const f of this.fighters) drawFighter(ctx, f, t);
    for (const b of this.bolts) drawBolt(ctx, b, t);
    drawParticles(ctx, this.particles);
    drawFloats(ctx, this.floats);
    ctx.restore();
    this._updateHUD();
  }

  // ---- Main loop ------------------------------------------------------
  run() {
    const loop = (now) => {
      this._raf = requestAnimationFrame(loop);
      if (this.frozen) {
        this._render();
        return;
      }
      if (!this._last) this._last = now;
      let elapsed = (now - this._last) / 1000;
      this._last = now;
      if (elapsed > 0.25) elapsed = 0.25;
      this._acc += elapsed;
      let steps = 0;
      while (this._acc >= DT && steps < 5) {
        if (this.hitstop > 0) {
          this.hitstop--;
          this._acc -= DT;
          steps++;
          continue;
        }
        this._update(DT);
        this._acc -= DT;
        steps++;
      }
      if (steps === 5) this._acc = 0;
      this._render();
    };
    this._raf = requestAnimationFrame(loop);
  }
}

// Boot.
const game = new Game();
game.run();

// Debug hooks for the playtest and screenshots: not part of play.
window.NEON = {
  game,
  startMatch: (mode) => game.startMatch(mode || MODE_VS_CPU),
  damage: (idx, amt) => {
    const f = game.fighters[idx];
    const events = [];
    f.takeHit({ ...MOVES.jab, dmg: amt, chip: 0, hitstun: 8, blockstun: 6, hitstop: 2 }, game.fighters[1 - idx].x, events);
    game._drainEvents(events);
    game._updateHUD();
    return f.hp;
  },
  setEnergy: (idx, v) => {
    game.fighters[idx].energy = v;
    game._updateHUD();
    return v;
  },
  state: () => ({
    phase: game.phase,
    round: game.round,
    timer: Math.round(game.timer * 10) / 10,
    p1: { hp: game.fighters[0].hp, state: game.fighters[0].state, x: Math.round(game.fighters[0].x), wins: game.fighters[0].wins, energy: Math.round(game.fighters[0].energy) },
    p2: { hp: game.fighters[1].hp, state: game.fighters[1].state, x: Math.round(game.fighters[1].x), wins: game.fighters[1].wins, energy: Math.round(game.fighters[1].energy) },
    bolts: game.bolts.length,
  }),
};
