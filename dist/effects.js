"use strict";

// Visuals use simulation time, but never draw from the gameplay random stream.
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
let lightEffects = false;
try {
  lightEffects = localStorage.getItem("htc-light") === "1";
} catch {}
let reduced;
const effects = [];
function applyMotion() {
  reduced = lightEffects || motionPreference.matches;
  $("effects").textContent = reduced ? "FX low" : "FX full";
  $("effects").setAttribute("aria-pressed", reduced);
  $("effects").disabled = motionPreference.matches;
  $("effects").title = motionPreference.matches
    ? "Reduced motion enabled on device"
    : "Toggle reduced effects";
  if (reduced) effects.length = 0;
}
$("effects").onclick = () => {
  lightEffects = !lightEffects;
  try {
    localStorage.setItem("htc-light", lightEffects ? "1" : "0");
  } catch {}
  applyMotion();
};
motionPreference.addEventListener("change", applyMotion);
applyMotion();

function effect(kind, x, y, r, color, duration) {
  if (reduced) return;
  if (effects.length >= 18) effects.shift();
  effects.push({ kind, x, y, r, color, start: clock, duration });
}
function expireEffects() {
  for (let i = effects.length - 1; i >= 0; i--) {
    const f = effects[i];
    if (clock - f.start >= f.duration) effects.splice(i, 1);
  }
}
const tau = Math.PI * 2;
function star(x, y, r, c) {
  poly(
    [
      [x, y - r],
      [x + r * 0.2, y - r * 0.2],
      [x + r * 0.72, y],
      [x + r * 0.2, y + r * 0.2],
      [x, y + r],
      [x - r * 0.2, y + r * 0.2],
      [x - r * 0.72, y],
      [x - r * 0.2, y - r * 0.2],
    ],
    c,
  );
}
function arc(r, color, width) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.arc(0, 0, r, 0, tau);
  g.stroke();
}
function explosion(f, t) {
  const meteor = f.kind === "meteor";
  const r = f.r;
  // A trailing streak ends at the impact point on the same tick as damage.
  if (meteor && t < 0.3) {
    const tail = 1 - t / 0.3;
    g.globalAlpha = tail;
    for (const [w, c] of [
      [17, "#f6491166"],
      [9, "#ff962dcc"],
      [3, "#fff3a0"],
    ]) {
      line(0, 0, 110 * tail, -230 * tail, c, w * tail);
    }
  }
  const front = Math.min(1, 1 - (1 - Math.min(1, t * 1.8)) ** 3);
  g.globalAlpha = (1 - t) ** 2;
  halo(0, 0, r * 1.2, "#ff6916ca");
  arc(r * front, "#ffc16b", 1 + 3 * (1 - t));
  const hot = Math.max(0, 1 - t * 1.8);
  if (hot) {
    g.globalAlpha = hot;
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8,
        dist = r * (0.08 + t * 0.58);
      const x = Math.cos(a) * dist,
        y = Math.sin(a) * dist;
      halo(x, y, r * (0.14 + 0.08 * (i % 2)), "#ff7d22ef");
    }
    ellipse(0, 0, r * 0.21 * hot, r * 0.21 * hot, "#fff5be");
  }
  for (let i = 0; i < (meteor ? 24 : 12); i++) {
    const a = i * 2.4 + f.x;
    const d = r * (0.22 + (0.8 * (i % 5)) / 5) * (1 - (1 - t) ** 3);
    const x = Math.cos(a) * d,
      y = Math.sin(a) * d + r * t * (t - 0.6);
    g.globalAlpha = 1 - t;
    line(x, y, x - 5 * Math.cos(a), y - 5 * Math.sin(a), "#ff9439", 2);
    ellipse(x, y, 1.35, 1.35, "#ffe69a");
  }
}
function upgradeLight(f, t) {
  const r = f.r;
  g.globalAlpha = Math.sin(Math.PI * t);
  halo(0, -24, 54, f.color + "85");
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12 + t * 0.55;
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r * 0.54;
    line(x, y, x, y - (i % 2 ? 19 : 32) * (1 - t), f.color + "99", 1.6);
    star(x, y - 50 * t, 3 + (i % 4), i % 2 ? "#fff9c6" : f.color);
  }
  const y = -52 - 10 * t;
  poly(
    [
      [-12, y - 7],
      [-6, y - 2],
      [0, y - 11],
      [6, y - 2],
      [12, y - 7],
      [9, y + 3],
      [-9, y + 3],
    ],
    "#ffda71",
  );
  line(-8, y + 6, 8, y + 6, "#ffedac", 2);
}
function drawEffects() {
  for (const f of effects) {
    const t = clamp((clock - f.start) / f.duration, 0, 1);
    g.save();
    g.translate(f.x, f.y);
    if (f.kind === "upgrade") {
      g.scale(Math.sqrt(aspect), 1 / Math.sqrt(aspect));
      upgradeLight(f, t);
    } else if (f.kind === "frost") {
      g.globalAlpha = (1 - t) * 0.9;
      const d = f.r * (0.45 + 0.55 * Math.sin((t * Math.PI) / 2));
      for (let i = 0; i < 6; i++) {
        g.rotate(tau / 6);
        poly(
          [
            [-3, -d * 0.68],
            [0, -d],
            [3, -d * 0.68],
            [0, -d * 0.43],
          ],
          i % 2 ? "#acebff" : "#ebfcff",
        );
      }
    } else if (orders[f.kind]) {
      g.globalAlpha = 1 - t;
      for (let i = 0; i < 6; i++) {
        const angle = (i * tau) / 6 + t;
        const x = Math.cos(angle) * f.r,
          y = Math.sin(angle) * f.r * 0.55;
        if (f.kind === "alchemist") {
          halo(x * t, y * t - t * 19, 13, f.color + "a0");
          ellipse(x * t, y * t - t * 19, 3, 3, f.color);
        } else if (f.kind === "druid") {
          poly(
            [
              [x - 5, y],
              [x + 5, y],
              [x * 0.62, y - 27 * Math.sin(t * Math.PI)],
            ],
            f.color,
          );
        } else if (f.kind === "shrine") {
          star(x, y - t * 26, 7, f.color);
        } else {
          halo(x * (1 - t), y * (1 - t), 11, f.color + "de");
          ellipse(x * (1 - t), y * (1 - t), 2, 2, "#ffeaff");
        }
      }
    } else explosion(f, t);
    g.restore();
  }
}
function bolt(p) {
  const dx = p.tx - p.x,
    dy = p.ty - p.y;
  const distance = Math.hypot(dx, dy) || 1;
  const count = Math.min(10, Math.max(2, Math.ceil(distance / 14)));
  g.beginPath();
  g.moveTo(p.x, p.y);
  for (let i = 1; i < count; i++) {
    const offset =
      Math.min(7, distance * 0.12) *
      Math.sin(15.7 * i + i * 1.43 + p.tx + Math.floor(p.life * 18));
    g.lineTo(
      p.x + (dx * i) / count - (dy * offset) / distance,
      p.y + (dy * i) / count + (dx * offset) / distance,
    );
  }
  g.lineTo(p.tx, p.ty);
  for (const [w, c] of [
    [8, "#953ee459"],
    [4, "#be77ff"],
    [1.5, "#fff6ff"],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.stroke();
  }
  halo(p.tx, p.ty, 13, "#efb8ffb3");
}
function shell(p) {
  const gone = Math.hypot(p.x - p.originX, p.y - p.originY);
  const left = Math.hypot(p.target.x - p.x, p.target.y - p.y);
  const t = gone / (gone + left || 1);
  const lift = reduced
    ? 0
    : Math.min(45, (gone + left) * 0.27) * 4 * t * (1 - t);
  const y = p.y - lift;
  if (lift > 1) {
    ellipse(p.x, p.y, 5, 3, "#10101688");
    const angle = Math.atan2(p.target.y - p.y, p.target.x - p.x);
    line(
      p.x,
      y,
      p.x - Math.cos(angle) * 12,
      y - Math.sin(angle) * 12 + (1 - 2 * t) * 9,
      "#ff8d2aab",
      4,
    );
    halo(p.x, y, 13, p.burn ? "#ff4422ee" : "#ffb35c88");
  }
  ellipse(p.x, y, 5, 5, "#242622");
  ellipse(p.x - 1, y - 1, 2.6, 2.6, p.burn ? "#ff7132" : "#ffbe70");
}
