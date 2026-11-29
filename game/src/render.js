// Neon Brawl — canvas rendering: the rooftop arena, the two fighters
// (drawn as original vector characters with neon glow), plasma bolts,
// sparks, floating damage numbers and the round banners.
import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, H, W } from "./config.js";
import { mulberry32 } from "./rng.js";

const rng = mulberry32(20261129);
// Fixed skyline: seeded once, so every render looks the same.
const BUILDINGS = [];
for (let i = 0; i < 26; i++) {
  const w = 60 + rng() * 90;
  const h = 90 + rng() * 210;
  BUILDINGS.push({ x: i * 52 + rng() * 20, w, h, lit: rng() });
}
const STARS = [];
for (let i = 0; i < 70; i++) STARS.push({ x: rng() * W, y: rng() * 300, r: rng() * 1.4 + 0.4, tw: rng() * 6.28 });

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, t) {
  // Night sky.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#0a0620");
  sky.addColorStop(0.55, "#1b1040");
  sky.addColorStop(0.78, "#3a1c5e");
  sky.addColorStop(1, "#120a24");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Stars.
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.001 + s.tw);
    ctx.fillStyle = "#dfe9ff";
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;
  // Low neon moon.
  const moon = ctx.createRadialGradient(1080, 120, 8, 1080, 120, 90);
  moon.addColorStop(0, "rgba(255,240,200,0.95)");
  moon.addColorStop(0.25, "rgba(255,220,160,0.55)");
  moon.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = moon;
  ctx.fillRect(970, 10, 220, 220);
  ctx.fillStyle = "#ffeec4";
  ctx.beginPath();
  ctx.arc(1080, 120, 34, 0, Math.PI * 2);
  ctx.fill();
  // Skyline.
  for (const b of BUILDINGS) {
    const base = FLOOR_Y + 40;
    ctx.fillStyle = "#150e2e";
    ctx.fillRect(b.x, base - b.h, b.w, b.h + 40);
    // Lit windows.
    ctx.fillStyle = "rgba(255,214,120,0.75)";
    const cols = Math.floor(b.w / 18);
    const rows = Math.floor(b.h / 24);
    for (let cx = 0; cx < cols; cx++) {
      for (let cy = 0; cy < rows; cy++) {
        if (((cx * 7 + cy * 13 + Math.floor(b.lit * 100)) % 5) < 2) {
          ctx.fillRect(b.x + 6 + cx * 18, base - b.h + 8 + cy * 24, 8, 10);
        }
      }
    }
  }
  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, H);
  floor.addColorStop(0, "#2c2144");
  floor.addColorStop(1, "#17102a");
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR_Y, W, H - FLOOR_Y);
  // Neon edge line + centre mark.
  ctx.fillStyle = "#ff2fb3";
  ctx.shadowColor = "#ff2fb3";
  ctx.shadowBlur = 14;
  ctx.fillRect(0, FLOOR_Y, W, 3);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(W / 2 - 1, FLOOR_Y + 10, 2, H - FLOOR_Y - 20);
  // Arena bounds: glowing posts.
  for (const x of [ARENA_LEFT, ARENA_RIGHT]) {
    ctx.fillStyle = "#37e6ff";
    ctx.shadowColor = "#37e6ff";
    ctx.shadowBlur = 12;
    ctx.fillRect(x - 3, FLOOR_Y - 120, 6, 120);
    ctx.shadowBlur = 0;
  }
}

// Draw one fighter as an original neon vector character. The pose comes
// from state/stateT: idle bob, walk cycle, jump tuck, punch/kick
// extension, block guard, hit recoil, KO fall, win raise.
export function drawFighter(ctx, f, t) {
  const x = f.x;
  const feet = f.y;
  const dir = f.facing;
  const c = f.color;
  const dark = f.dark;
  const accent = f.accent;
  ctx.save();
  ctx.translate(x, feet);
  ctx.scale(dir, 1); // draw facing right, mirror for left
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.45)";
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  let bob = 0;
  let lean = 0;
  let armF = 0; // front arm extension 0..1
  let armB = 0;
  let legF = 0; // front leg extension (kick)
  let crouch = 0;
  let fall = 0; // KO: 0 upright .. 1 flat
  let armUp = 0; // win pose
  const wt = f.stateT;
  if (f.state === "idle") bob = Math.sin(t * 0.004 + f.index * 2) * 2;
  if (f.state === "walk") {
    bob = Math.abs(Math.sin(wt * 0.28)) * -3;
    lean = 0.06;
  }
  if (f.state === "jump") {
    bob = 0;
    legF = 0.4;
    armF = 0.5;
  }
  if (f.state === "attack" && f.attack) {
    const m = f.attack.move;
    const p = wt < m.startup ? wt / Math.max(1, m.startup) : 1;
    if (m.name === "jab") armF = p;
    if (m.name === "kick") legF = p;
    if (m.name === "bolt") {
      armF = p;
      armB = p * 0.6;
    }
    lean = 0.12 * p;
  }
  if (f.state === "block" || f.state === "blockstun") {
    crouch = 10;
    armF = 0.85;
    armB = 0.7;
    lean = -0.08;
  }
  if (f.state === "hit") {
    lean = -0.22;
    armF = -0.3;
  }
  if (f.state === "ko") {
    fall = Math.min(1, wt / 14);
  }
  if (f.state === "win") {
    armUp = 1;
    bob = Math.sin(t * 0.006) * 3;
  }

  ctx.translate(0, -bob);
  ctx.rotate(lean * (1 - fall));
  if (fall > 0) {
    // Fall backwards, flat on the floor.
    ctx.rotate(-fall * 1.45);
    ctx.translate(0, fall * 66);
  }
  ctx.translate(0, crouch);

  ctx.shadowColor = f.glow;
  ctx.shadowBlur = 16;

  const hipY = -88;
  const shoulderY = -132;
  const headY = -152;

  // Back leg.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-4, hipY);
  ctx.lineTo(-22 - legF * 4, -44);
  ctx.lineTo(-30 - legF * 6, 0);
  ctx.stroke();
  // Front leg (extends on kick).
  ctx.strokeStyle = c;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(4, hipY);
  if (legF > 0.05) {
    ctx.lineTo(26 + legF * 62, -96 - legF * 8);
    ctx.lineTo(34 + legF * 78, -96 - legF * 6);
  } else {
    const sw = f.state === "walk" ? Math.sin(wt * 0.28) * 12 : 6;
    ctx.lineTo(16 + sw, -44);
    ctx.lineTo(24 + sw, 0);
  }
  ctx.stroke();
  // Torso.
  ctx.fillStyle = dark;
  rr(ctx, -24, shoulderY + 4, 48, 52, 12);
  ctx.fill();
  ctx.fillStyle = c;
  rr(ctx, -24, shoulderY + 4, 48, 20, 10);
  ctx.fill();
  // Chest emblem.
  ctx.fillStyle = accent;
  ctx.beginPath();
  if (f.index === 0) {
    // Lightning bolt.
    ctx.moveTo(6, shoulderY + 8);
    ctx.lineTo(-4, shoulderY + 22);
    ctx.lineTo(2, shoulderY + 22);
    ctx.lineTo(-6, shoulderY + 36);
    ctx.lineTo(10, shoulderY + 18);
    ctx.lineTo(3, shoulderY + 18);
  } else {
    // Flame.
    ctx.moveTo(2, shoulderY + 10);
    ctx.quadraticCurveTo(14, shoulderY + 22, 8, shoulderY + 34);
    ctx.quadraticCurveTo(2, shoulderY + 38, -4, shoulderY + 32);
    ctx.quadraticCurveTo(-10, shoulderY + 20, 2, shoulderY + 10);
  }
  ctx.closePath();
  ctx.fill();
  // Back arm.
  ctx.strokeStyle = dark;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-12, shoulderY + 10);
  if (armUp > 0) ctx.lineTo(-26, shoulderY - 34);
  else ctx.lineTo(-26 - armB * 10, shoulderY + 34 - armB * 18);
  ctx.stroke();
  // Head with visor / headband.
  ctx.fillStyle = "#1c1430";
  ctx.beginPath();
  ctx.arc(2, headY, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = c;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = c;
  if (f.index === 0) {
    // Volt: mohawk fin.
    ctx.beginPath();
    ctx.moveTo(-8, headY - 16);
    ctx.lineTo(2, headY - 34);
    ctx.lineTo(12, headY - 14);
    ctx.closePath();
    ctx.fill();
  } else {
    // Ember: headband tails.
    ctx.fillRect(-18, headY - 8, 36, 5);
    ctx.beginPath();
    ctx.moveTo(-18, headY - 4);
    ctx.lineTo(-34, headY + 6 + Math.sin(t * 0.005) * 3);
    ctx.lineTo(-30, headY + 12);
    ctx.closePath();
    ctx.fill();
  }
  // Visor eye.
  ctx.fillStyle = accent;
  ctx.fillRect(6, headY - 5, 12, 4);
  // Front arm (extends on jab / bolt).
  ctx.strokeStyle = c;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(12, shoulderY + 10);
  if (armUp > 0) {
    ctx.lineTo(26, shoulderY - 36);
  } else if (armF > 0.05) {
    ctx.lineTo(20 + armF * 52, shoulderY + 8 - armF * 4);
  } else {
    ctx.lineTo(26, shoulderY + 32);
  }
  ctx.stroke();
  // Fist glow when extended.
  if (armF > 0.6 && f.state === "attack") {
    ctx.fillStyle = accent;
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.arc(20 + armF * 52 + 6, shoulderY + 6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 16;
  }
  ctx.restore();
}

export function drawBolt(ctx, b, t) {
  ctx.save();
  ctx.shadowColor = b.color;
  ctx.shadowBlur = 20;
  ctx.fillStyle = b.color;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(b.x, b.y, 6, 0, Math.PI * 2);
  ctx.fill();
  // Trail.
  ctx.globalAlpha = 0.5;
  const dir = Math.sign(b.vx);
  ctx.fillStyle = b.color;
  ctx.fillRect(b.x - dir * 46, b.y - 4, 40, 8);
  ctx.restore();
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const life = p.life / p.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, life);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    if (p.shape === "line") {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
      ctx.stroke();
    } else {
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.restore();
  }
}

export function drawFloats(ctx, floats) {
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "900 26px 'Segoe UI', system-ui, sans-serif";
  for (const fl of floats) {
    const life = fl.life / fl.maxLife;
    ctx.globalAlpha = Math.max(0, Math.min(1, life * 2));
    ctx.fillStyle = fl.color;
    ctx.shadowColor = fl.color;
    ctx.shadowBlur = 10;
    ctx.fillText(fl.text, fl.x, fl.y - (1 - life) * 46);
  }
  ctx.restore();
}
