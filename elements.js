"use strict";

const orders = {
  alchemist: {
    name: "Alchemist",
    short: "Alchemist",
    role: "Gas",
    hint: "Gas + fire explodes",
    cost: 90,
    range: 138,
    rate: 1.18,
    dmg: 17,
    color: "#bcf465",
  },
  necromancer: {
    name: "Necromancer",
    short: "Necro",
    role: "Soul echo",
    hint: "Cursed kills unleash a spirit",
    cost: 105,
    range: 159,
    rate: 1.08,
    dmg: 36,
    color: "#d69aff",
  },
  druid: {
    name: "Druid",
    short: "Druid",
    role: "Root",
    hint: "Roots non-bosses",
    cost: 75,
    range: 138,
    rate: 1.12,
    dmg: 20,
    color: "#75e7aa",
  },
  shrine: {
    name: "Holy Shrine",
    short: "Shrine",
    role: "Expose",
    hint: "Marks a foe for +15% damage",
    cost: 95,
    range: 165,
    rate: 0.95,
    dmg: 21,
    color: "#ffda7a",
  },
};
const orderRows = Object.keys(orders);
function applyGas(e, dmg, log) {
  if (e.dead) return;
  if (e.poison && e.poison.dmg > dmg) return;
  e.poison = {
    timer: e.poison?.timer ?? 0.35,
    ticks: 3,
    dmg,
    log,
    color: "#bcf465",
  };
  if (e.fire) ignite(e);
}
function ignite(e) {
  if (!e.poison || e.dead) return;
  const { dmg, log } = e.poison;
  e.poison = null;
  const color = "#ff963a";
  effect("cannon", e.x, e.y, 51, color, 0.42);
  if (reduced) ring(e.x, e.y, color, 51);
  float(e.x, e.y - 26, "IGNITE", color);
  cue("cannon", e.x);
  for (const target of enemies)
    if (
      !target.dead &&
      !target.air &&
      Math.hypot(e.x - target.x, e.y - target.y) < 51
    )
      damage(target, dmg * (target === e ? 4 : 1.25), color, log, true);
}
function spirit(e) {
  const curse = e.curse;
  e.curse = null;
  let reach = 130,
    other;
  for (const foe of enemies) {
    if (foe.dead) continue;
    const d = Math.hypot(e.x - foe.x, e.y - foe.y);
    if (d < reach) {
      reach = d;
      other = foe;
    }
  }
  if (!other) return;
  magicBeam(e, other, orders.necromancer.color);
  damage(other, curse.dmg, orders.necromancer.color, curse.log);
}
function magicBeam(s, target, color) {
  bullets.push({
    type: "beam",
    x: s.x,
    y: s.y - 18,
    tx: target.x,
    ty: target.y - 10,
    life: 0.22,
    max: 0.22,
    color,
  });
}
function orderAttack(s, target, dmg) {
  const { color } = orders[s.type],
    a = s.path === 1,
    b = s.path === 2,
    elite = s.level >= 5;
  magicBeam(s, target, color);
  cue(s.type, target.x);
  effect(s.type, target.x, target.y - 8, 24, color, 0.42);
  if (s.type === "alchemist") {
    const radius = (a ? (elite ? 69 : 56) : 39) + (awakened(s.type) ? 18 : 0);
    ring(target.x, target.y, color, radius);
    for (const foe of enemies)
      if (
        !foe.air &&
        !foe.dead &&
        Math.hypot(foe.x - target.x, foe.y - target.y) < radius
      )
        applyGas(foe, dmg * (b ? (elite ? 0.72 : 0.55) : 0.35), s.log);
  } else if (s.type === "necromancer") {
    target.curse = {
      log: s.log,
      dmg: dmg * (awakened(s.type) ? 2 : 1) * (a ? (elite ? 2 : 1.5) : 0.85),
    };
    if (b && target.hp < target.max * 0.5) dmg *= elite ? 2.4 : 1.85;
  } else if (s.type === "druid") {
    const radius = a ? (elite ? 58 : 42) : 0;
    ring(target.x, target.y, color, radius || 18);
    for (const foe of enemies)
      if (
        !foe.dead &&
        foe.kind !== "boss" &&
        (foe === target ||
          Math.hypot(foe.x - target.x, foe.y - target.y) < radius)
      )
        foe.root = Math.max(
          foe.root || 0,
          (b ? (elite ? 0.75 : 0.55) : 0.29) + (awakened(s.type) ? 0.2 : 0),
        );
  } else {
    const amount =
      (a ? (elite ? 0.32 : 0.24) : 0.15) + (awakened(s.type) ? 0.08 : 0);
    for (const foe of enemies)
      if (
        foe === target ||
        (b &&
          Math.hypot(foe.x - target.x, foe.y - target.y) < (elite ? 68 : 48))
      ) {
        if (foe.expires > clock && foe.exposed > amount) continue;
        foe.exposed = amount;
        foe.expires = clock + 2;
      }
  }
  damage(target, dmg, color, s.log);
}
