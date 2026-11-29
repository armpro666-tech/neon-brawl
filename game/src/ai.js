// Neon Brawl — the CPU opponent: a simple reactive brain. It keeps a
// decision timer (its "reaction time"), then picks a plan from range,
// health and energy: close in, strike, throw a plasma bolt from afar,
// block an incoming attack, or back off when hurt.
import { BOLT_COST, MOVES } from "./config.js";

export class CPU {
  constructor() {
    this.decideIn = 0; // frames until the next decision
    this.plan = "approach";
    this.planT = 0;
    this.aggression = 0.62;
  }

  reset() {
    this.decideIn = 30;
    this.plan = "approach";
    this.planT = 0;
  }

  decide(me, foe) {
    this.decideIn--;
    this.planT++;
    if (this.decideIn > 0) return this._inputForPlan(me, foe);
    // New decision.
    this.decideIn = 10 + Math.floor(Math.random() * 14);
    this.planT = 0;
    const dist = Math.abs(foe.x - me.x);
    const foeAttacking = foe.state === "attack";
    const r = Math.random();
    if (me.hp < 25 && r < 0.4) this.plan = "retreat";
    else if (foeAttacking && dist < 190 && r < 0.55) this.plan = "block";
    else if (dist > 300 && me.energy >= BOLT_COST && r < 0.4) this.plan = "bolt";
    else if (dist <= MOVES.kick.range + 46 && r < this.aggression) this.plan = r < 0.45 ? "kick" : "jab";
    else if (dist <= MOVES.jab.range + 30 && r < this.aggression + 0.2) this.plan = "jab";
    else if (dist > 150) this.plan = "approach";
    else if (r < 0.12) this.plan = "jump";
    else this.plan = "approach";
    return this._inputForPlan(me, foe);
  }

  _inputForPlan(me, foe) {
    const out = { toward: false, back: false, jump: false, block: false, jab: false, kick: false, bolt: false };
    switch (this.plan) {
      case "approach":
        out.toward = true;
        break;
      case "retreat":
        out.back = true;
        break;
      case "block":
        out.block = true;
        break;
      case "jump":
        if (this.planT === 1) out.jump = true;
        out.toward = true;
        break;
      case "jab":
        if (this.planT === 1) out.jab = true;
        break;
      case "kick":
        if (this.planT === 1) out.kick = true;
        break;
      case "bolt":
        if (this.planT === 1) out.bolt = true;
        break;
      default:
        break;
    }
    return out;
  }
}
