// Neon Brawl — the fighter: movement, the three ranged strikes, block,
// damage, energy, knockback and KO. All ranges come from config.js.
import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, GRAVITY, JUMP_VEL, MAX_ENERGY, MAX_HP, MOVES, WALK_SPEED } from "./config.js";

export const BODY_W = 56; // half-width 28
export const BODY_H = 168;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export class Fighter {
  constructor(def, index) {
    this.def = def;
    this.index = index;
    this.name = def.name;
    this.color = def.color;
    this.dark = def.dark;
    this.glow = def.glow;
    this.accent = def.accent;
    this.boltColor = def.boltColor;
    this.reset(def.x, index === 0 ? 1 : -1);
    this.wins = 0;
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y; // feet
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = MAX_HP;
    this.hpShown = MAX_HP; // animated bar value, chases hp
    this.energy = 0;
    this.state = "idle";
    this.stateT = 0; // frames in this state
    this.attack = null; // { move, hasHit, hasFired }
    this.onGround = true;
    this.koCounted = false;
  }

  get alive() {
    return this.hp > 0;
  }

  get blocking() {
    return this.state === "block" || this.state === "blockstun";
  }

  bodyBox() {
    return { x: this.x - BODY_W / 2, y: this.y - BODY_H, w: BODY_W, h: BODY_H };
  }

  setState(s) {
    if (this.state === s) return;
    this.state = s;
    this.stateT = 0;
  }

  forceState(s) {
    // Re-enter a state (e.g. a fresh hit while already stunned).
    this.state = s;
    this.stateT = 0;
  }

  startAttack(moveName, events) {
    const move = MOVES[moveName];
    if (moveName === "bolt") {
      if (this.energy < move.cost) {
        events.push({ type: "float", x: this.x, y: this.y - BODY_H - 14, text: "NO ENERGY", color: "#9fb0c8" });
        return false;
      }
      this.energy -= move.cost;
    }
    this.attack = { move, hasHit: false, hasFired: false };
    this.vx = 0;
    this.setState("attack");
    return true;
  }

  takeHit(move, fromX, events) {
    this.attack = null; // a hit interrupts any attack in progress
    const facingAttacker = Math.sign(fromX - this.x) === this.facing || fromX === this.x;
    if (this.state === "block" && facingAttacker) {
      this.hp = Math.max(0, this.hp - move.chip);
      this.forceState("blockstun");
      this.stateT = 0;
      this._stun = move.blockstun;
      this.vx = (this.x < fromX ? -1 : 1) * 40;
      events.push({ type: "sound", name: "block" });
      events.push({ type: "spark", x: this.x + (this.x < fromX ? 26 : -26) * 1, y: this.y - 110, color: "#cfe8ff", n: 6 });
      events.push({ type: "float", x: this.x, y: this.y - BODY_H - 14, text: "BLOCK", color: "#cfe8ff" });
      return { hit: true, blocked: true, dmg: move.chip, ko: this.hp <= 0 };
    }
    this.hp = Math.max(0, this.hp - move.dmg);
    this.energy = Math.min(MAX_ENERGY, this.energy + move.energy * 0.5);
    this.forceState("hit");
    this._stun = move.hitstun;
    this.vx = (this.x < fromX ? -1 : 1) * move.kb;
    this.vy = 0;
    events.push({ type: "sound", name: move.name === "kick" ? "kick" : move.name === "bolt" ? "bolt" : "jab" });
    events.push({ type: "hitstop", frames: move.hitstop });
    events.push({ type: "shake", mag: move.name === "kick" ? 7 : 4 });
    events.push({ type: "spark", x: this.x + (this.x < fromX ? -1 : 1) * 20, y: this.y - 110, color: "#ffe08a", n: move.name === "kick" ? 14 : 9 });
    events.push({ type: "float", x: this.x, y: this.y - BODY_H - 14, text: `-${move.dmg}`, color: "#ffe08a" });
    if (this.hp <= 0) {
      this.forceState("ko");
      this.vy = -260;
      events.push({ type: "sound", name: "ko" });
      events.push({ type: "shake", mag: 12 });
      events.push({ type: "spark", x: this.x, y: this.y - 90, color: "#ffffff", n: 26 });
    }
    return { hit: true, blocked: false, dmg: move.dmg, ko: this.hp <= 0 };
  }

  // Strike hitbox during the active frames of an attack.
  strikeBox() {
    if (this.state !== "attack" || !this.attack) return null;
    const m = this.attack.move;
    if (m.name === "bolt") return null;
    const t = this.stateT;
    if (t < m.startup || t >= m.startup + m.active) return null;
    const front = this.x + (this.facing * BODY_W) / 2;
    const x = this.facing === 1 ? front : front - m.range;
    return { x, y: this.y - m.yOff - m.height / 2, w: m.range, h: m.height };
  }

  static overlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  update(dt, input, opponent, events) {
    this.stateT++;
    // Animated HP bar chases real HP.
    this.hpShown += (this.hp - this.hpShown) * 0.12;
    if (Math.abs(this.hp - this.hpShown) < 0.05) this.hpShown = this.hp;

    if (this.state === "ko" || this.state === "win") {
      this._integrate(dt, opponent);
      return;
    }
    if (this.state === "hit" || this.state === "blockstun") {
      this._integrate(dt, opponent);
      if (this.stateT >= (this._stun || 10)) this.setState("idle");
      return;
    }
    if (this.state === "attack") {
      const m = this.attack.move;
      // Fire the plasma bolt once, at the end of startup.
      if (m.name === "bolt" && !this.attack.hasFired && this.stateT >= m.startup) {
        this.attack.hasFired = true;
        events.push({
          type: "bolt",
          x: this.x + this.facing * 44,
          y: this.y - 118,
          vx: this.facing * m.speed,
          owner: this.index,
          color: this.boltColor,
        });
        events.push({ type: "sound", name: "bolt" });
      }
      // Melee hit check during active frames.
      const box = this.strikeBox();
      if (box && !this.attack.hasHit) {
        const target = opponent.bodyBox();
        if (Fighter.overlap(box, target)) {
          this.attack.hasHit = true;
          this.energy = Math.min(MAX_ENERGY, this.energy + m.energy);
          opponent.takeHit(m, this.x, events);
        }
      }
      this._integrate(dt, opponent);
      if (this.stateT >= m.startup + m.active + m.recover) {
        this.attack = null;
        this.setState("idle");
      }
      return;
    }

    // Grounded, actionable states.
    if (this.onGround) {
      // Face the opponent.
      this.facing = opponent.x >= this.x ? 1 : -1;
      if (input) {
        if (input.bolt) this.startAttack("bolt", events);
        else if (input.kick) this.startAttack("kick", events);
        else if (input.jab) this.startAttack("jab", events);
        else if (input.jump) {
          this.vy = JUMP_VEL;
          this.onGround = false;
          this.setState("jump");
          events.push({ type: "sound", name: "jump" });
        } else if (input.block) {
          this.setState("block");
          this.vx = 0;
        } else if (input.toward || input.back) {
          this.setState("walk");
          this.vx = (input.toward ? 1 : -1) * this.facing * WALK_SPEED;
        } else {
          this.setState("idle");
          this.vx = 0;
        }
      }
    } else {
      // Airborne: keep drifting, steer slightly.
      if (input) {
        if (input.toward) this.vx = this.facing * WALK_SPEED * 0.8;
        else if (input.back) this.vx = -this.facing * WALK_SPEED * 0.8;
      }
    }
    this._integrate(dt, opponent);
  }

  _integrate(dt, opponent) {
    this.vy += GRAVITY * dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (!this.onGround) {
        this.onGround = true;
        if (this.state === "jump") this.setState("idle");
      }
    } else {
      this.onGround = false;
    }
    // Arena walls.
    this.x = clamp(this.x, ARENA_LEFT + BODY_W / 2, ARENA_RIGHT - BODY_W / 2);
    // Bodies never pass through each other.
    const minGap = BODY_W - 4;
    const dx = opponent.x - this.x;
    if (Math.abs(dx) < minGap && Math.abs(this.y - opponent.y) < BODY_H * 0.8) {
      const push = (minGap - Math.abs(dx)) / 2;
      const dir = dx >= 0 ? 1 : -1;
      this.x -= dir * push;
      opponent.x += dir * push;
      this.x = clamp(this.x, ARENA_LEFT + BODY_W / 2, ARENA_RIGHT - BODY_W / 2);
      opponent.x = clamp(opponent.x, ARENA_LEFT + BODY_W / 2, ARENA_RIGHT - BODY_W / 2);
    }
    // Friction on the ground when not walking.
    if (this.onGround && this.state !== "walk") this.vx *= 0.82;
    if (this.state === "ko") this.vx *= 0.9;
  }
}
