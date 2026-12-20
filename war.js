"use strict";

// Persistent choices live in the kingdom save. Orders and soldiers belong to a run.
const frontierRows = ["knight", "troll", "demon", "dragon", "soldier"];
const disciplines = [
  [
    "Guard",
    ["Bucklers", "+30% guard HP"],
    ["Drill", "Return 2s faster"],
    ["Vanguard", "+1 soldier"],
  ],
  [
    "Siege",
    ["Fletching", "+6 range"],
    ["Tempering", "+5% tower damage"],
    ["Volley", "+6% attack speed"],
  ],
  [
    "Arcane",
    ["Embers", "+12% Meteor damage"],
    ["Focus", "Meteor −2s"],
    ["Eclipse", "+20% vs bosses"],
  ],
];
const trophies = {
  wall: ["Hold the Line", "Block 5 enemies in one wave", 6, 2],
  flawless: ["Untouched", "Clear wave 4+ without taking damage", 9, 3],
  dragon: ["Dragonslayer", "Defeat a dragon", 14, 4],
  storm: ["Weather the Storm", "Survive wave 8", 18, 6],
  arsenal: ["Master Smith", "Field a legendary hybrid", 24, 8],
  crown: ["Crown Defender", "Clear a Nightmare boss wave", 30, 10],
};
const thresholds = [0, 1, 3, 6, 10, 18];
function capacity(stars = kingdom.stars) {
  return thresholds.filter((n) => stars >= n).length;
}
function unspent() {
  return capacity() - kingdom.talents.reduce((a, b) => a + b, 0);
}
function trained(branch, tier) {
  return kingdom.talents[branch] >= tier;
}
function award(key) {
  if (kingdom.awards[key]) return;
  kingdom.awards[key] = 1;
  saveKingdom();
}
function claim(key) {
  if (active || kingdom.awards[key] !== 1) return;
  const [, , stone, iron] = trophies[key];
  kingdom.awards[key] = 2;
  kingdom.stone += stone;
  kingdom.iron += iron;
  saveKingdom();
  updateTreasury();
  cue("coin");
}
function badgesReady() {
  return Object.values(kingdom.awards).filter((v) => v === 1).length;
}
const weatherTypes = [
  ["Rain", "Thunderhead", "Lightning hits every enemy for 12% of current HP."],
  ["Snow", "Cold snap", "All current enemies are chilled for 2s."],
  ["Dusk", "Signal fires", "All towers attack twice as fast for 1.5s."],
  ["Night", "Moonrise", "Meteor cooldown drops by 5s."],
];
function climate() {
  if (wave === 1) return null;
  const map = maps.indexOf(field);
  return weatherTypes[(map + wave - 2 + Math.floor(wave / 4)) % 4];
}
function weatherEvent() {
  const [sky, name] = climate();
  if (sky === "Dusk") rally = Math.max(rally, 1.5);
  if (sky === "Night") cooldown = Math.max(0, cooldown - 5);
  for (const e of enemies) {
    if (e.dead) continue;
    if (sky === "Rain") damage(e, e.hp * 0.12, "#9ddfff");
    if (sky === "Snow" && e.elite !== "warded") e.slow = Math.max(e.slow, 2);
  }
  cue(sky === "Rain" ? "storm" : sky === "Snow" ? "frost" : "hero");
  toast(
    name +
      " · " +
      (sky === "Dusk"
        ? "Double speed"
        : sky === "Night"
          ? "Meteor −5s"
          : sky === "Rain"
            ? "Lightning"
            : "Chill"),
  );
}
let guardLane = -1,
  formation = 0,
  soldiers = [],
  blocks = 0,
  breached = false;
function soldierCount(n = kingdom.levels.barracks) {
  return 1 + Number(n >= 1) + Number(n >= 3) + Number(trained(0, 3));
}
function assignedLane() {
  return guardLane < 0
    ? (assaultFor(wave)?.lane ?? Math.floor(field.lanes.length / 2))
    : guardLane;
}
function postFor(i) {
  const lane = assignedLane(),
    y = (formation ? 379 : 281) + Math.floor(i / 2) * 27;
  const x = laneX(field.lanes[lane], y) + (i % 2 ? 11 : -11);
  return { lane, x, y };
}
let defense;
function muster() {
  defense = {
    fighter: hero
      ? { name: hero.name, damage: 0, kills: 0, color: hero.color }
      : null,
    lane: assignedLane(),
    lanes: field.lanes.map(() => ({ lost: 0, hits: 0, threats: {} })),
    spells: 0,
    falls: 0,
    damage: 0,
    kills: 0,
    blocked: 0,
  };
  blocks = 0;
  breached = false;
  soldiers = Array.from({ length: soldierCount() }, (_, i) => {
    const max = Math.round(
      (33 + 5 * kingdom.levels.barracks) *
        (trained(0, 1) ? 1.3 : 1) *
        (studied("shields") ? 1.1 : 1),
    );
    return { ...postFor(i), max, hp: max, cool: 0, returning: 0, target: null };
  });
}
function defend(dt) {
  for (const s of soldiers) {
    if (s.returning > 0) {
      s.returning -= dt;
      if (s.returning > 0) continue;
      s.hp = s.max;
      ring(s.x, s.y, "#78efcc", 16);
    }
    if (s.target?.dead) s.target = null;
    if (!s.target) {
      let nearest = 31;
      for (const e of enemies) {
        if (
          e.air ||
          e.dead ||
          e.kind === "boss" ||
          e.kind === "siege" ||
          e.lane !== s.lane ||
          e.blocker ||
          e.y > s.y + 4
        )
          continue;
        const d = Math.hypot(s.x - e.x, s.y - 10 - e.y);
        if (d < nearest) {
          s.target = e;
          nearest = d;
        }
      }
      if (s.target) {
        s.target.blocker = s;
        if (!s.target.intercepted) {
          blocks++;
          s.target.intercepted = true;
          if (blocks === 5) award("wall");
        }
        s.cool = 0.12;
      }
    }
    const e = s.target;
    if (!e) continue;
    s.cool -= dt;
    if (s.cool <= 0) {
      s.cool += 0.76;
      const before = e.hp;
      damage(
        e,
        6 +
          wave * 1.4 +
          kingdom.levels.barracks * 2 +
          (studied("pikes") ? 2 : 0),
        "#81efca",
      );
      defense.damage += before - Math.max(0, e.hp);
      if (e.dead) defense.kills++;
      cue("druid", s.x);
      if (e.dead) {
        s.target = null;
        continue;
      }
    }
    s.hp -=
      (9 + units[e.kind].hit * 0.9 + wave * 0.7) *
      (e.kind === "demon" ? 1.8 : 1) *
      dt;
    if (s.hp <= 0) {
      defense.falls++;
      s.returning = trained(0, 2) ? 4 : 6;
      e.blocker = null;
      s.target = null;
      burst(s.x, s.y, "#8bebe2", 7, 50);
    }
  }
}
function settleWar() {
  if (wave >= 4 && !breached) award("flawless");
  if (wave >= 8) award("storm");
  if (wave % 5 === 0 && difficulty === 2) award("crown");
  soldiers = [];
}
function recordWound(amount, enemy) {
  const lost = Math.min(hp, amount);
  if (active && defense) {
    if (enemy) {
      const lane = defense.lanes[enemy.lane];
      lane.lost += lost;
      lane.hits++;
      lane.threats[enemy.kind] = (lane.threats[enemy.kind] || 0) + lost;
    } else defense.spells += lost;
  }
  if (amount > 0) breached = true;
  hp = Math.max(0, hp - amount);
}
function foeTrait(e, dt) {
  if (e.kind === "troll" && e.slow <= 0 && !e.fire)
    e.hp = Math.min(e.max, e.hp + e.max * 0.025 * dt);
  if (e.kind === "dragon" && e.y > 260 && !e.scorched) {
    e.scorched = true;
    const site = slots
      .filter((s) => s.type)
      .sort(
        (a, b) =>
          Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y),
      )[0];
    if (site) {
      site.cd = Math.max(site.cd, 1.4);
      if (site.echo) site.echo.cd = Math.max(site.echo.cd, 1.4);
      magicBeam(e, site, "#ff8a47");
      effect("cannon", site.x, site.y, 33, "#ff8a47", 0.32);
      cue("cannon", site.x);
    }
  }
}
