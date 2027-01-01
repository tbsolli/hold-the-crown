"use strict";
// A ward stays at its junction for the run. Rebuilding that junction replaces it.
const wardKinds = [
  {
    name: "Ember",
    glyph: "✦",
    color: "#ff9d66",
    power: "Blast",
    hint: "Blast ground troops and ignite poison.",
    sound: "cannon",
  },
  {
    name: "Winter",
    glyph: "❄",
    color: "#8ce4ff",
    power: "Chill",
    hint: "Chill for 2.5s. Set up Storm and Shatter.",
    sound: "frost",
  },
  {
    name: "Sun",
    glyph: "☀",
    color: "#ffe28a",
    power: "Expose",
    hint: "Expose for 4s. All hits deal 20% more damage.",
    sound: "shrine",
  },
];
const roadWards = [];
const wardRadius = 65;
function inscribe(lane, bend, kind) {
  const existing = roadWards.find((w) => w.lane === lane && w.bend === bend);
  const ward = { lane, bend, kind, ready: 0, triggers: 0, hits: 0 };
  if (existing) Object.assign(existing, ward);
  else roadWards.push(ward);
}
function triggerWards(e, from) {
  if (e.air || e.dead) return;
  for (const w of roadWards) {
    const y = depths[w.bend];
    if (w.lane !== e.lane || w.ready > clock || from >= y || e.y < y) continue;
    const x = field.lanes[w.lane][w.bend],
      k = wardKinds[w.kind];
    w.ready = clock + 6;
    w.triggers++;
    ring(x, y, k.color, wardRadius);
    effect(k.sound, x, y, wardRadius, k.color, 0.42);
    cue(k.sound, x);
    float(x, y - 20, k.name, k.color);
    for (const t of enemies) {
      if (
        t.dead ||
        t.air ||
        (t !== e && Math.hypot(t.x - x, t.y - y) > wardRadius)
      )
        continue;
      if (w.kind === 1 && t.elite === "warded") continue;
      w.hits++;
      if (w.kind === 0) {
        ignite(t);
        damage(t, 24 + wave * 5, k.color, null, true);
      } else if (w.kind === 1) {
        t.slow = Math.max(t.slow || 0, 2.5);
      } else t.sunUntil = Math.max(t.sunUntil || 0, clock + 4);
    }
    if (e.dead) return;
  }
}

function paintWard(ctx, x, y, kind, ready, preview = false) {
  const k = wardKinds[kind];
  ctx.save();
  ctx.translate(x, y);
  if (!preview) ctx.scale(1, 1 / aspect);
  if (!ready) ctx.globalAlpha = 0.52;
  ctx.beginPath();
  ctx.arc(0, 0, preview ? 18 : 14, 0, tau);
  ctx.fillStyle = "#152331";
  ctx.fill();
  ctx.strokeStyle = k.color;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.setLineDash([4, 5]);
  ctx.arc(0, 0, preview ? 22 : 17, 0, tau);
  ctx.stroke();
  ctx.font = preview ? "bold 24px serif" : "bold 19px serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = k.color;
  ctx.fillText(k.glyph, 0, 1);
  ctx.restore();
}
function paintWards() {
  for (const w of roadWards)
    paintWard(
      g,
      field.lanes[w.lane][w.bend],
      depths[w.bend],
      w.kind,
      w.ready <= clock,
    );
}
