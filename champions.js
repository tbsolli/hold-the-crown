"use strict";

const recruits = [
  {
    name: "Alden",
    skill: "Sanctuary",
    color: "#ffe5a1",
    detail: "Heal the soldiers and restore 12 fortress HP.",
    bonus: (n) => "Sanctuary +" + n * 4 + " HP",
    cast() {
      hp = Math.min(100, hp + 12 + mastery(this) * 4);
      for (const s of soldiers) {
        s.returning = 0;
        s.hp = s.max;
        ring(s.x, s.y, this.color, 24);
      }
    },
  },
  {
    name: "Nyx",
    skill: "Ambush",
    color: "#e3a4ff",
    detail:
      "Strike the 3 lowest-HP enemies for 80% of current HP. Bosses take 8%.",
    bonus: (n) => "Ambush +" + n + " targets",
    cast() {
      const victims = enemies
        .filter((e) => !e.dead)
        .sort((a, b) => a.hp - b.hp)
        .slice(0, 3 + mastery(this));
      for (const e of victims)
        championStrike(e, Math.ceil(e.hp * (e.kind === "boss" ? 0.08 : 0.8)));
    },
  },
  {
    name: "Vesper",
    skill: "Nightfall",
    color: "#7bfaca",
    detail:
      "Fire 8 arrows at enemies closest to the gate. Each hits for 45 + 6 per wave.",
    bonus: (n) => "Nightfall +" + 2 * n + " arrows",
    cast() {
      const victims = enemies.filter((e) => !e.dead).sort((a, b) => b.y - a.y);
      for (const e of victims.slice(0, 8 + 2 * mastery(this)))
        championStrike(e, 45 + 6 * wave);
    },
  },
];
// Paths modify basic attacks, independently of the Focus/Guardian skill choice.
const kits = [
  {
    role: "Vanguard",
    range: 70,
    power: 20,
    delay: 1.1,
    sound: "ballista",
    passive: "Ground · Favors blocked enemies",
    paths: [
      ["Anvil", "+60% vs blocked"],
      ["Cleave", "Half hit to a second foe"],
    ],
  },
  {
    role: "Frost mage",
    range: 107,
    power: 11,
    delay: 1.22,
    sound: "frost",
    passive: "Chills for 0.6s",
    paths: [
      ["Deep freeze", "Chill lasts 1.5s"],
      ["Ice shards", "+80% vs chilled"],
    ],
  },
  {
    role: "Pyromancer",
    range: 98,
    power: 14,
    delay: 1.4,
    sound: "alchemist",
    passive: "Ignites gas · Half damage within 32",
    paths: [
      ["Firestorm", "Blast radius 52"],
      ["Cinder", "+65% direct damage"],
    ],
  },
  {
    role: "Paladin",
    range: 66,
    power: 23,
    delay: 1.28,
    sound: "shrine",
    passive: "Ground · Restores 2 HP to a nearby soldier per hit",
    paths: [
      ["Mercy", "Heal 6 HP per hit"],
      ["Judgment", "+80% vs elites and bosses"],
    ],
  },
  {
    role: "Assassin",
    range: 74,
    power: 13,
    delay: 0.72,
    sound: "necromancer",
    passive: "Ground · Hunts healers and necromancers",
    paths: [
      ["Execute", "Double vs below half HP"],
      ["Silence", "Delay support spells by 0.5s per hit"],
    ],
  },
  {
    role: "Dark Ranger",
    range: 132,
    power: 16,
    delay: 1.08,
    sound: "arrow",
    passive: "Prefers flyers",
    paths: [
      ["Sky hunter", "+90% vs flyers"],
      ["Twin shot", "Half hit to a second foe"],
    ],
  },
];
const championPower = (kit) =>
  kit.power * (1 + 0.11 * (wave - 1)) * (wears("blade") ? 1.12 : 1);
const championRange = (kit) => kit.range + (wears("bow") ? 20 : 0);
const championDelay = (kit) => kit.delay / (wears("fang") ? 1.2 : 1);
let champion;
function deployHero() {
  // On some maps the center of the junction is a build site.
  let x = 210,
    y = 352,
    best = -Infinity;
  for (let u = 150; u <= 270; u += 10)
    for (let v = 302; v <= 412; v += 10) {
      const clearance = Math.min(
        ...field.sites.map(([sx, sy]) => Math.hypot(sx - u, sy - v)),
      );
      const score =
        Math.min(clearance, 60) - Math.hypot(u - 210, v - 352) * 0.22;
      if (score > best) {
        best = score;
        x = u;
        y = v;
      }
    }
  champion = {
    x,
    y,
    tx: x,
    ty: y,
    cd: 0,
    swing: 0,
    moving: false,
  };
}
function moveHero(x, y) {
  if (!hero || ended || paused) return;
  champion.tx = clamp(x, 18, W - 18);
  champion.ty = clamp(y, 65, 452);
  champion.moving = true;
  ring(champion.tx, champion.ty, hero.color, 19);
}
function championStrike(e, power, beam = true) {
  if (e.dead) return;
  if (beam) magicBeam(champion, e, hero.color);
  const before = e.hp;
  if (wears("axe") && (e.elite || e.kind === "boss")) power *= 1.6;
  if (wears("moon") && (e.slow > 0 || e.blocker)) power *= 1.25;
  damage(e, power, hero.color);
  if (defense?.fighter) {
    defense.fighter.damage += before - Math.max(0, e.hp);
    if (e.dead) defense.fighter.kills++;
  }
}
function stepChampion(dt) {
  if (!hero) return;
  const c = champion;
  c.swing = Math.max(0, c.swing - dt);
  c.cd = Math.max(0, c.cd - dt);
  if (c.moving) {
    const dx = c.tx - c.x,
      dy = c.ty - c.y,
      d = Math.hypot(dx, dy);
    const stride = dt * 168 * (wears("boots") ? 1.35 : 1);
    if (d > stride) {
      c.x += (dx * stride) / d;
      c.y += (dy * stride) / d;
      return;
    }
    c.x = c.tx;
    c.y = c.ty;
    c.moving = false;
  }
  if (!active || c.cd > 0) return;
  const id = heroes.indexOf(hero),
    kit = kits[id],
    skill = trainingFor(hero);
  const ground = id === 0 || id === 3 || id === 4;
  let target,
    second,
    score = -Infinity;
  for (const e of enemies) {
    if (
      e.dead ||
      (ground && e.air) ||
      Math.hypot(c.x - e.x, c.y - e.y) > championRange(kit)
    )
      continue;
    const priority =
      (id === 0 && e.blocker) ||
      (id === 4 && ["healer", "necro"].includes(e.kind)) ||
      (id === 5 && e.air);
    const value = e.y + (priority ? H : 0);
    if (value > score) {
      second = target;
      target = e;
      score = value;
    } else if (!second || e.y > second.y) second = e;
  }
  if (!target) return;
  c.cd = championDelay(kit);
  c.swing = 0.42;
  const path = skill.xp >= 8 ? skill.path : 0;
  const power = championPower(kit);
  let hit = power;
  if (id === 0 && path === 1 && target.blocker) hit *= 1.6;
  if (id === 1) {
    if (path === 2 && target.slow > 0) hit *= 1.8;
    if (target.elite !== "warded")
      target.slow = Math.max(target.slow, path === 1 ? 1.5 : 0.6);
  }
  if (id === 2) {
    if (path === 2) hit *= 1.65;
    const radius = path === 1 ? 52 : 32;
    ring(target.x, target.y, hero.color, radius);
    ignite(target);
    for (const e of enemies)
      if (
        e !== target &&
        !e.dead &&
        Math.hypot(e.x - target.x, e.y - target.y) <= radius
      )
        championStrike(e, power * 0.5);
  }
  if (id === 3) {
    if (path === 2 && (target.elite || target.kind === "boss")) hit *= 1.8;
    const ally = soldiers.find(
      (s) => s.hp > 0 && s.hp < s.max && Math.hypot(c.x - s.x, c.y - s.y) <= 95,
    );
    if (ally) ally.hp = Math.min(ally.max, ally.hp + (path === 1 ? 6 : 2));
  }
  if (id === 4) {
    if (path === 1 && target.hp < target.max / 2) hit *= 2;
    if (path === 2 && ["healer", "necro"].includes(target.kind))
      target.timer = (target.timer ?? 2) + 0.5;
  }
  if (id === 5 && path === 1 && target.air) hit *= 1.9;
  championStrike(target, hit);
  if ((id === 0 || id === 5) && second && path === 2)
    championStrike(second, power * 0.5);
  cue(kit.sound, c.x);
}
