// Neon Brawl — keyboard input. P1: WASD + F/G/H. P2: arrows + , . /
// (K/L/; also work as alternates). Tracks held keys and fresh presses.
export class Input {
  constructor() {
    this.down = new Set(); // currently held codes
    this.pressed = new Set(); // pressed since last consume (edge)
    this._onKeyDown = (e) => {
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
    };
    this._onKeyUp = (e) => this.down.delete(e.code);
    this._onBlur = () => {
      this.down.clear();
      this.pressed.clear();
    };
    window.addEventListener("keydown", this._onKeyDown);
    window.addEventListener("keyup", this._onKeyUp);
    window.addEventListener("blur", this._onBlur);
  }

  // Call once per game tick after reading presses.
  endTick() {
    this.pressed.clear();
  }

  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  isDown(...codes) {
    return codes.some((c) => this.down.has(c));
  }
}

// Per-player control state derived from the shared Input each tick.
export function readFighterInput(input, playerIndex, facing) {
  // facing: +1 means the fighter looks right, -1 looks left.
  // "toward" is the direction the fighter faces; "back" is away.
  const p1 = playerIndex === 0;
  const left = p1 ? "KeyA" : "ArrowLeft";
  const right = p1 ? "KeyD" : "ArrowRight";
  const jump = p1 ? "KeyW" : "ArrowUp";
  const block = p1 ? "KeyS" : "ArrowDown";
  const jab = p1 ? ["KeyF"] : ["Comma", "KeyK"];
  const kick = p1 ? ["KeyG"] : ["Period", "KeyL"];
  const bolt = p1 ? ["KeyH"] : ["Slash", "Semicolon"];

  const toward = facing === 1 ? right : left;
  const back = facing === 1 ? left : right;
  return {
    toward: input.isDown(toward),
    back: input.isDown(back),
    jump: input.wasPressed(jump),
    block: input.isDown(block) || input.isDown(back),
    jab: input.wasPressed(...jab),
    kick: input.wasPressed(...kick),
    bolt: input.wasPressed(...bolt),
  };
}
