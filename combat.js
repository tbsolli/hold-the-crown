"use strict";
let g;
const C = document.getElementById("game"),
  W = 420,
  H = 530;
const $ = (id) => document.getElementById(id),
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const types = {
  ...orders,
  ballista: {
    name: "Ballista",
    cost: 100,
    range: 190,
    rate: 1.12,
    dmg: 36,
    color: "#9affcd",
    hint: "Air first · 2× vs air",
  },
  storm: {
    name: "Storm",
    cost: 115,
    range: 126,
    rate: 1.1,
    dmg: 21,
    color: "#ebb1ff",
    hint: "Chain · 3 targets",
  },
  arrow: {
    name: "Archer",
    hint: "Air + land · +25% vs blocked",
    cost: 50,
    range: 150,
    rate: 0.45,
    dmg: 15,
    color: "#f4ce70",
  },
  cannon: {
    name: "Cannon",
    hint: "Ground splash only",
    cost: 85,
    range: 155,
    rate: 1.37,
    dmg: 33,
    color: "#ff9958",
  },
  frost: {
    name: "Frost",
    hint: "Slow · Air + land",
    cost: 65,
    range: 130,
    rate: 0.83,
    dmg: 8,
    color: "#9eeaff",
  },
};
let slots,
  enemies,
  bullets,
  particles,
  rings,
  floats,
  gold,
  hp,
  wave,
  kills,
  waveKills,
  spawned,
  total,
  spawnTimer,
  active,
  paused,
  ended,
  speed,
  buildSite,
  cooldown,
  meteorDelay = 20,
  combo,
  comboT,
  shake,
  clock,
  last,
  best = 0,
  toastTimer;
try {
  best = +(localStorage.getItem("htc-best") || 0);
} catch (e) {}

const deck = [
  ["ballista", "Dragonbane", "Ballistas deal 25% more damage."],
  ["storm", "Thunderhead", "Storm strikes deal 25% more damage."],
  ["arrow", "Steel Tips", "Archers deal 25% more damage."],
  ["cannon", "Powder Kegs", "Cannons deal 25% more damage."],
  ["frost", "Icy Wind", "Frost slows enemies for 1 extra second."],
  [
    "shatter",
    "Shatter",
    "Arrows and cannonballs deal 50% more damage to chilled enemies.",
  ],
  ["fire", "Starfall", "Meteor deals 35% more damage."],
  ["haste", "War Drums", "All towers fire 12% faster."],
  ["bounty", "King’s Treasure", "Gain 90 gold now."],
  [
    "repair",
    "Stonemasons",
    "Restore up to 25% fortress health and gain 35 gold.",
  ],
];
let perks;
$("cards").oncancel = (e) => e.preventDefault();
function offer(unlocked) {
  showDrop();
  updateCouncil();
  $("options").replaceChildren();
  $("reward").textContent = "Wave " + wave + " cleared";
  const goldReward = document.createElement("span");
  goldReward.textContent =
    "+" + (40 + wave * 8 + (loot.has("purse") ? 40 : 0)) + " gold";
  $("reward").append(goldReward);
  if (unlocked) {
    const award = document.createElement("small");
    award.textContent = unlocked.name + " banner unlocked";
    $("reward").append(award);
  }
  const air = airForecast(wave + 1);
  $("airNotice").textContent = [
    air ? "Next · " + air : "Next · Ground only",
    wave === trialWave - 1
      ? "Crown Trial in Wave intel"
      : wave === 5
        ? "Frost breaks shields"
        : (wave + 1) % 5 === 0
          ? ruler()[0]
          : "",
  ]
    .filter(Boolean)
    .join(" · ");
  $("airNotice").classList.toggle("air", !!air);
  $("pickTitle").textContent =
    wave % 2 ? "Pick one reward + ward" : "Pick one reward";
  draftCards(wave, unlocked);
  const next = nextField();
  $("advance").hidden = wave < milestone || !next;
  $("advance").textContent = next ? "Start new run · " + next.name : "";
  $("advance").onclick = () => selectMap(next, 0);
  $("cards").showModal();
}
function perkCard([key, title, info], finish) {
  const button = document.createElement("button");
  const icon = document.createElement("span");
  icon.className = "perkIcon";
  icon.setAttribute("aria-hidden", "true");
  if (Object.hasOwn(types, key)) icon.append(portrait(key, 3));
  else
    icon.textContent = {
      repair: "✚",
      bounty: "♛",
      haste: "»",
      fire: "✦",
      shatter: "❄",
    }[key];
  icon.style.color =
    types[key]?.color ||
    { repair: "#88dabc", fire: "#ff9768", shatter: "#95ddff" }[key] ||
    "#ffda81";
  const name = document.createElement("b");
  name.textContent = title;
  button.append(icon, name);
  const detail = document.createElement("small");
  detail.textContent = info;
  button.append(detail);
  if (perks[key] && key !== "bounty" && key !== "repair") {
    const stack = document.createElement("span");
    stack.className = "stack";
    stack.textContent = "×" + (perks[key] + 1);
    stack.setAttribute("aria-label", "New stack count " + (perks[key] + 1));
    button.append(stack);
  }
  button.onclick = () => {
    if (!$("cards").open || !button.isConnected) return;
    perks[key] = (perks[key] || 0) + 1;
    if (key === "bounty") gold += 90;
    if (key === "repair") {
      hp = Math.min(100, hp + 25);
      gold += 35;
    }
    finish(title, button);
  };
  return button;
}
function reset() {
  resetRoadcraft();
  pendingLevel = null;
  resetRush();
  $("workshop").close();
  clearSeal();
  wildRune = null;
  deployHero();
  trialOn = false;
  delete $("planning").dataset.level;
  guardLane = -1;
  formation = 0;
  soldiers = [];
  blocks = 0;
  breached = false;
  loot.clear();
  drop = null;
  spent = false;
  rally = 0;
  $("toast").classList.remove("show");
  perks = {};
  $("cards").close();
  slots = field.sites.map(([x, y]) => ({
    x,
    y,
    type: null,
    level: 0,
    cd: 0,
    angle: 0,
    kick: 0,
  }));
  slots[6] = { ...slots[6], type: "arrow", level: 1 };
  waveTowers = [];
  lastReport = [];
  reportWave = 0;
  $("history").hidden = true;
  registerTower(slots[6], 0);
  fallen = [];
  enemies = [];
  bullets = [];
  particles = [];
  effects.length = 0;
  rings = [];
  floats = [];
  gold = 160 + (relic(3) ? 15 : 0) + (relic(7) ? 10 : 0) + (relic(9) ? 25 : 0);
  hp = 100;
  wave = 1;
  updateCampaign();
  kills = 0;
  waveKills = 0;
  spawned = 0;
  total = 0;
  spawnTimer = 0;
  active = false;
  paused = false;
  ended = false;
  speed = 1;
  buildSite = null;
  $("builder").close();
  cooldown = 0;
  combo = 0;
  comboT = 0;
  shake = 0;
  clock = 0;
  last = 0;
  $("overlay").classList.remove("show");
  $("speed").textContent = "1×";
  $("menu").close();

  updateHUD();
}
function toast(t) {
  $("toast").textContent = t;
  $("toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("show"), 1600);
}
const shop = $("builder");
for (const [type, t] of Object.entries(orders)) {
  const btn = document.createElement("button");
  btn.className = "tower";
  btn.dataset.type = type;
  btn.setAttribute("aria-label", t.name + ", " + t.cost + " gold. " + t.hint);
  btn.style.setProperty("--glow", t.color);
  for (const [tag, text] of [
    ["span", ""],
    ["b", t.short],
    ["i", t.role],
    ["em", t.cost + "g"],
  ]) {
    const el = document.createElement(tag);
    el.textContent = text;
    btn.append(el);
  }
  $("orders").append(btn);
}
function buildTab(magic) {
  shop.querySelector(".choices").hidden = magic;
  $("orders").hidden = !magic;
  $("magic").setAttribute("aria-pressed", magic);
  $("arsenal").setAttribute("aria-pressed", !magic);
  $("buildTip").textContent = magic
    ? "Swap families in Menu → Battle deck"
    : "Your deck · Earn ranks after each wave";
}
$("magic").onclick = () => buildTab(true);
$("arsenal").onclick = () => buildTab(false);
const towerButtons = shop.querySelectorAll("[data-type]");
function showBuilder(site) {
  buildSite = site;
  buildTab(false);
  $("buildTitle").textContent = "Build · Site " + (slots.indexOf(site) + 1);
  $("funds").textContent = gold + " gold";
  shop.classList.toggle("above", site.y > H * 0.54);
  shop.classList.toggle("left", site.x > W / 2);
  for (const b of towerButtons) {
    b.disabled = b.hidden || gold < types[b.dataset.type].cost;
  }
  shop.showModal();
}
$("dismissBuild").onclick = () => shop.close();
shop.onclick = $("workshop").onclick = (e) => {
  const dialog = e.currentTarget;
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    dialog.close();
};
$("speed").onclick = () => {
  speed = speed === 1 ? 2 : 1;
  $("speed").textContent = speed + "×";
};
function resumeGame() {
  $("menu").close();
  paused = false;
  sealHUD();
  updateSkill();
}
$("pause").onclick = () => {
  if (ended) return;
  if (paused) return resumeGame();
  selectBlueprint(null);
  paused = true;
  sealHUD();
  $("resume").textContent = active ? "Resume wave" : "Return to game";
  $("bookButton").textContent = "Bestiary · " + loot.size + "/6 artifacts";
  updateCouncil();
  $("menu").showModal();
};
$("resume").onclick = resumeGame;
$("menu").oncancel = resumeGame;

if (document.fullscreenEnabled) {
  $("fullscreen").hidden = false;
  document.addEventListener("fullscreenchange", () => {
    $("fullscreen").textContent = document.fullscreenElement
      ? "Exit full screen"
      : "Full screen";
  });
  $("fullscreen").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $("menuStatus").textContent =
        "Full screen is unavailable in this browser.";
    }
  };
}
$("start").onclick = () => {
  if (!active && !ended && !paused) {
    for (const w of roadWards) w.ready = w.hits = w.triggers = 0;
    spent = false;
    rally = 0;
    active = true;
    fallen = [];
    revivals = 0;
    drop = null;
    trialKills = 0;
    muster();
    champion.cd = 0;
    beginTally();
    waveKills = 0;
    spawned = rush.alreadySent;
    total = waveSize(wave);
    spawnTimer = 0.15;
    cue("horn");
    $("toast").classList.remove("show");
    if (wave % 5 === 0) toast("Interrupt " + ruler()[0] + " with Meteor!");
    updateHUD();
  }
};
$("restart").onclick = reset;
function siteAt(e, radius = 22) {
  const b = C.getBoundingClientRect(),
    x = ((e.clientX - b.left) * W) / b.width,
    y = ((e.clientY - b.top) * H) / b.height;
  // Choose the closest site with a touch target at least 44 CSS pixels wide.
  let s,
    distance = Infinity;
  for (const t of slots) {
    const d = Math.hypot(((t.x - x) * b.width) / W, ((t.y - y) * b.height) / H);
    if (d < distance && (d < radius || Math.hypot(t.x - x, t.y - y) < 28)) {
      s = t;
      distance = d;
    }
  }
  return s;
}
C.addEventListener("click", (e) => {
  if (ended || paused || shop.open) return;
  const s = siteAt(e);
  if (armedTower) {
    const key = armedTower;
    selectBlueprint(null);
    if (!s) return;
    if (!s.type) return placeTower(s, key);
  }
  if (!s) {
    const b = C.getBoundingClientRect();
    return moveHero(
      ((e.clientX - b.left) * W) / b.width,
      ((e.clientY - b.top) * H) / b.height,
    );
  }
  if (s.type) return inspectTower(s, undefined, true);
  showBuilder(s);
});
for (const button of towerButtons) {
  button.onclick = () => {
    if (shop.open) placeTower(buildSite, button.dataset.type);
  };
}
function placeTower(s, selected) {
  if (!s || s.type || ended || paused) return;
  const t = types[selected];
  if (gold < t.cost) {
    toast("Not enough gold");
    return;
  }
  shop.close();
  gold -= t.cost;
  s.type = selected;
  s.level = 1;
  registerTower(s, t.cost);
  s.cd = 0.1;
  burst(s.x, s.y, t.color, 20, 55);
  ring(s.x, s.y, t.color, 35);
  toast(t.name + " built!");
  cue("build");
  updateHUD();
}
$("meteor").onclick = () => {
  if (!active || cooldown > 0 || paused || !enemies.length) return;
  const radius = studied("blast") ? 120 : 110;
  const living = enemies.filter((e) => !e.dead);
  if (!living.length) return;
  const boss = living.find((e) => e.windup > 0);
  let target = boss,
    most = 0;
  if (boss) {
    boss.windup = 0;
    boss.stun = 3;
  } else
    for (const candidate of living) {
      let hits = 0;
      for (const other of living)
        if (
          (candidate.x - other.x) ** 2 + (candidate.y - other.y) ** 2 <
          radius ** 2
        )
          hits++;
      if (hits > most) {
        most = hits;
        target = candidate;
      }
    }
  let x = target.x,
    y = target.y;
  cooldown = meteorDelay =
    (relic(8) ? 18 : 20) -
    kingdom.levels.academy -
    (trained(2, 2) ? 2 : 0) -
    (loot.has("hourglass") ? 3 : 0);
  shake = 10;
  effect("meteor", x, y, radius, null, 0.72);
  if (reduced) ring(x, y, "#ffa34c", radius);

  burst(x, y, "#ff7e3c", 24, 160);
  burst(x, y, "#ffe68e", 18, 120);
  for (const e of [...enemies])
    if (Math.hypot(e.x - x, e.y - y) < radius) {
      ignite(e);
      damage(
        e,
        (110 + wave * 8) *
          (studied("embers") ? 1.1 : 1) *
          (trained(2, 1) ? 1.12 : 1) *
          (relic(5) ? 1.1 : 1) *
          (1 + 0.35 * (perks.fire || 0)),
        "#ffbc6a",
      );
    }
  cue("meteor");
  toast(boss ? "Strike interrupted!" : "METEOR!");
  updateHUD();
};
function burst(x, y, color, num = 8, power = 65) {
  if (reduced) return;
  for (let i = 0; i < num && particles.length < 150; i++) {
    let a = rand() * Math.PI * 2,
      v = power * (0.25 + rand() * 0.75);
    particles.push({
      x,
      y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: 0.18 + rand() * 0.32,
      max: 0.65,
      size: 1 + rand() * 1.7,
      color,
    });
  }
}
function ring(x, y, color, r) {
  if (rings.length >= 24) rings.shift();
  rings.push({ x, y, color, r, life: 0.43, max: 0.43 });
}
function float(x, y, t, c) {
  if (floats.length >= 18) floats.shift();
  floats.push({ x, y, t, c, life: 0.72 });
}
function damage(e, dmg, color, log, indirect = false) {
  if (e.dead) return;
  const infused = !!log?.affinity && !indirect && dmg > 0;
  if (infused) dmg = infusedHit(e, log, dmg);
  if (e.sunUntil > clock) dmg *= 1.2;
  if (e.barrier && log) dmg *= 0.65;
  dmg = mitigate(e, dmg, log);
  if (log && (e.elite || e.kind === "boss") && loot.has("hammer")) dmg *= 1.25;
  if (log && e.kind === "boss" && trained(2, 3)) dmg *= 1.2;
  if (e.expires > clock) dmg *= 1 + e.exposed;
  const actual = Math.min(e.hp, dmg);
  hitFeedback(e, log, actual, infused && log.hits === 0);
  if (log) {
    log.dmg += actual;
    log.total += actual;
  }
  e.hp -= dmg;
  e.flash = 0.12;
  burst(e.x, e.y, color, 4, 45);
  // Ignition can kill the target recursively. Only that hit may collect its bounty.
  if (e.hp > 0 && infused) return applyInfusion(e, log, actual);
  if (e.hp <= 0) {
    e.dead = true;
    waveKills++;
    if (e.marked) trialKills++;
    kills++;
    if (log) log.kills = (log.kills || 0) + 1;
    if (e === sealBoss) clearSeal();
    if (e.kind === "boss") lootBoss();
    if (e.kind === "dragon") award("dragon");
    if (e.curse) spirit(e);
    combo++;
    comboT = 1.05;
    if (
      !e.raised &&
      !e.air &&
      ["raider", "runner", "brute", "swarm", "guard"].includes(e.kind)
    )
      fallen.push(e);
    let reward = e.raised
      ? 0
      : units[e.kind].gold + (e.elite ? 8 : 0) + monsterBounty(e);
    gold += reward;
    if (reward) {
      const nearby = floats.find(
        (f) => f.coins && Math.hypot(e.x - f.x, e.y - f.y) < 46,
      );
      if (nearby) {
        nearby.coins += reward;
        nearby.t = "+" + nearby.coins + "G";
        nearby.life = 0.65;
      } else {
        float(e.x, e.y, "+" + reward + "G", "#ffe48b");
        floats[floats.length - 1].coins = reward;
      }
    }
    burst(e.x, e.y, "#e9bb67", 12, 85);
    burst(e.x, e.y, "#bd8e72", 7, 55);
    if (combo >= 5 && combo % 5 === 0) {
      gold += 3;
      float(clamp(e.x, 90, 330), e.y - 24, combo + "× COMBO +3G", "#fff0a3");
      shake = Math.max(shake, 4);
      cue("coin", e.x);
    }
  }
}

let fallen = [],
  revivals = 0;
const kings = [
  ["Storm King", "Deals 20 fortress damage."],
  ["Frost Queen", "Freezes every tower for 3 seconds."],
  ["Ash Lord", "Restores 35% of his health and deals 10 fortress damage."],
  ["Amber Regent", "Hastens all current escorts by 45%."],
  ["Gorge Titan", "Gains 22% extra health as armor."],
  ["Cinder Warden", "Adds 7 seconds to Meteor recharge and deals 12 damage."],
  ["Briar Queen", "Heals nearby escorts by 60% and cleanses them."],
  ["Moon Oracle", "Warps 85 steps toward the gate."],
  ["Glacier Knight", "Freezes rear towers for 5 seconds."],
  ["Crown Usurper", "Deals 15 damage and hastens the entire army by 25%."],
];
kings.push(...sovereigns.map((name, i) => [name, kings[rulerOrder[i]][1]]));
function ruler() {
  return kings[maps.indexOf(field)];
}
const units = {
  shade: { hp: 29, v: 35, gold: 4, hit: 7 },
  aegis: { hp: 52, v: 23, gold: 5, hit: 10 },
  rift: { hp: 41, v: 28, gold: 5, hit: 9 },
  knight: { hp: 48, v: 29, gold: 4, hit: 9 },
  troll: { hp: 75, v: 20, gold: 5, hit: 13 },
  demon: { hp: 50, v: 38, gold: 5, hit: 11 },
  dragon: { hp: 97, v: 30, gold: 9, hit: 17, air: true },
  sapper: { hp: 32, v: 36, gold: 2, hit: 13 },
  ironclad: { hp: 76, v: 24, gold: 3, hit: 12 },
  healer: { hp: 32, v: 26, gold: 5, hit: 5 },
  necro: { hp: 48, v: 22, gold: 7, hit: 8 },
  siege: { hp: 116, v: 17, gold: 9, hit: 22 },
  bat: { air: true, hp: 15, v: 48, gold: 3, hit: 4 },
  wyvern: { air: true, hp: 54, v: 34, gold: 6, hit: 10 },
  guard: { hp: 42, v: 26, gold: 4, hit: 9 },
  raider: { hp: 26, v: 31, gold: 2, hit: 5 },
  runner: { hp: 16, v: 53, gold: 2, hit: 4 },
  brute: { hp: 68, v: 22, gold: 4, hit: 12 },
  swarm: { hp: 12, v: 39, gold: 1, hit: 3 },
  boss: { hp: 600, v: 19, gold: 40, hit: 45 },
};
const waveSize = (level) => Math.min(150, 26 + level * 8);
function enemyKind(wave, spawned, total, plan = assaultFor(wave)) {
  const boss = wave % 5 === 0 && spawned === Math.floor(total / 3);
  if (boss) return "boss";
  if (inAssault(plan, spawned)) return assaultKind(plan, spawned);
  if (wave >= 3 && spawned === 9) return "shade";
  if (wave >= 4 && spawned === 13) return "aegis";
  if (wave >= 6 && spawned === 18) return "rift";
  if (wave >= 3 && spawned % 39 === 6) return "knight";
  if (wave >= 4 && spawned % 41 === 10) return "troll";
  if (wave >= 6 && spawned % 47 === 20) return "demon";
  if (wave >= 7 && spawned === 17) return "dragon";
  if (wave >= 3 && spawned % 23 === 12) return "healer";
  if (wave >= 4 && spawned % 29 === 16) return "necro";
  if (wave >= 5 && spawned % 31 === 22) return "siege";
  return wave >= 7 && spawned % 17 === 5
    ? "wyvern"
    : wave >= 3 && spawned % 8 === 3
      ? "bat"
      : wave >= 6 && spawned % 7 === 1
        ? "guard"
        : wave > 1 && spawned % 9 === 0
          ? "brute"
          : spawned % 10 >= 7
            ? "swarm"
            : spawned % 5 === 2
              ? "runner"
              : "raider";
}
const intel = {
  get shade() {
    return (
      "Shade · Cloaks mid-road. Heroes within " +
      (wears("lens") ? 140 : 95) +
      " range, blocks, chill and hits reveal it."
    );
  },
  aegis:
    "Aegis · Reduces its first three tower hits by 60%. Heroes and soldiers bypass the shield.",
  rift: "Riftwalker · Blinks forward once. Chill, root or block during its orange warning.",
  knight:
    "Knight · Blocks 35% of projectile damage. Chill, block or hit with 3 arrows.",
  troll: "Troll · Regenerates until chilled or burning.",
  demon: "Demon · Deals 80% more damage to soldiers.",
  dragon: "Dragon · Flying. Scorches the nearest tower once at mid-field.",
  sapper: "Sapper · Sprints unless chilled. Deals 13 gate damage.",
  ironclad:
    "Ironclad · Resists 60% of Archer damage until 3 arrows break armor.",
  healer: "Healer · Restores nearby allies every 3s.",
  necro: "Necromancer · Revives up to two fallen troops.",
  siege: "Siege ram · Deals 22 damage at the gate.",
  bat: "Bats · Flying. Use Ballistas.",
  wyvern: "Wyverns · Tough flying targets.",
  guard: "Shield guards · Chill to break armor.",
  runner: "Runners · Fast ground troops.",
  brute: "Brutes · Heavy ground troops.",
  swarm: "Swarm · Weak against splash damage.",
  raider: "Raiders · Ground troops.",
};
$("planning").onclick = () => {
  renderIntel();
  $("intel").showModal();
};
function renderIntel() {
  const list = $("scouts");
  list.replaceChildren();
  list.scrollTop = 0;
  trialOffer(list);
  frontIntel(list);
  rushIntel(list);
  corruptionIntel(list);
  eliteIntel(list);
  monsterIntel(list);
  omenIntel(list);
  const plan = assaultFor(wave);
  if (plan) {
    const row = document.createElement("div");
    row.style.color = plan.color;
    row.textContent =
      plan.name + " · " + laneName(plan) + " · Mid-wave. " + plan.tip;
    list.append(row);
  }
  $("intelTitle").textContent =
    field.name + " · " + modes[difficulty] + " · Wave " + wave;
  const count = waveSize(wave),
    kinds = {};
  for (let i = rush.alreadySent; i < count; i++) {
    const kind = enemyKind(wave, i, count);
    kinds[kind] = (kinds[kind] || 0) + 1;
  }
  for (const kind of [
    "boss",
    ...corruptedRows,
    "dragon",
    "troll",
    "knight",
    "demon",
    "sapper",
    "ironclad",
    "bat",
    "wyvern",
    "healer",
    "necro",
    "siege",
    "guard",
    "brute",
    "runner",
    "swarm",
    "raider",
  ]) {
    if (!kinds[kind]) continue;
    const row = document.createElement("div");
    row.textContent =
      kinds[kind] +
      " × " +
      (kind === "boss"
        ? ruler().join(" · ") + " Interrupt with Meteor."
        : intel[kind]);
    list.append(row);
  }
}
$("closeIntel").onclick = () => $("intel").close();
function support(e, dt) {
  e.timer = (e.timer ?? 2) - dt;
  if (e.timer > 0) return;
  if (e.kind === "healer") {
    e.timer = 3;
    for (const ally of enemies) {
      if (
        ally === e ||
        ally.dead ||
        ally.hp >= ally.max ||
        Math.hypot(ally.x - e.x, ally.y - e.y) > 75
      )
        continue;
      ally.hp = Math.min(
        ally.max,
        ally.hp + Math.min(ally.max * 0.18, e.max * 0.5),
      );
      ring(ally.x, ally.y, "#68ffa1", 17);
    }
    ring(e.x, e.y, "#75f6a3", 75);
  } else if (fallen.length && (e.summons || 0) < 2) {
    e.timer = 4;
    e.summons = (e.summons || 0) + 1;
    const body = fallen.pop();
    const life = Math.ceil(body.max * 0.45);
    enemies.push({
      ...body,
      x: e.x,
      y: e.y,
      lane: e.lane,
      off: e.off,
      hp: life,
      max: life,
      raised: true,
      crossed: true,
      sunUntil: 0,
      marked: false,
      blocker: null,
      intercepted: false,
      elite: null,
      dead: false,
      root: 0,
      slow: 0,
      fire: null,
      poison: null,
      curse: null,
      expires: 0,
      flash: 0,
    });
    revivals++;
    ring(e.x, e.y, "#ce77ff", 38);
  }
}
function airForecast(level) {
  let dragons = 0,
    bats = 0,
    wyverns = 0;
  const count = waveSize(level);
  for (let i = 0; i < count; i++) {
    const kind = enemyKind(level, i, count);
    if (kind === "dragon") dragons++;
    if (kind === "bat") bats++;
    if (kind === "wyvern") wyverns++;
  }
  return [
    bats && bats + " bats",
    wyverns && wyverns + " wyverns",
    dragons && dragons + " dragon",
  ]
    .filter(Boolean)
    .join(" + ");
}
function spawn(level = wave, index = spawned) {
  const plan = assaultFor(level);
  const kind = enemyKind(
    level,
    index,
    level === wave ? total : waveSize(level),
    plan,
  );
  const lane = inAssault(plan, index)
    ? plan.lane
    : kind === "boss"
      ? 1
      : index % field.lanes.length;
  if (plan && index === plan.start) cue("horn", laneX(field.lanes[lane], 48));
  const marked = plan?.key === "trial" && inAssault(plan, index);
  const elite = eliteAt(level, index);
  const unit = units[kind],
    health = Math.round(
      unit.hp *
        (elite === "armored" ? 2 : elite ? 1.35 : 1) *
        wavePressure(level) *
        (marked ? 1.25 : 1) *
        (kind === "boss" ? 1.1 : 1),
    ),
    off = rnd(-17, 17);
  enemies.push({
    kind,
    marked,
    layers: kind === "aegis" ? 3 : 0,
    elite,
    air: !!unit.air,
    x: laneX(field.lanes[lane], 48) + off,
    y: 48,
    hp: health,
    max: health,
    v:
      (elite === "swift" ? 1.3 : 1) *
      (unit.v + level) *
      (1 + 0.014 * clamp(level - 1, 0, 5)),
    slow: 0,
    flash: 0,
    lane,
    off,
    phase: rnd(0, 6),
    dead: false,
  });
  promoteMonster(enemies[enemies.length - 1], level, index);
  if (level === wave) {
    if (active && index === plan?.start) triggerOmen();
    if (active && wave % 4 === 0 && index === plan?.start) weatherEvent();
    spawned++;
  }
}
function charging(e, dt) {
  if (e.stun > 0) {
    e.stun -= dt;
    return true;
  }
  if (!e.attacked && e.y >= 200) {
    e.attacked = true;
    e.windup = 4;
    cue("boss");
  }
  if (e.windup > 0) {
    e.windup -= dt;
    if (e.windup <= 0) {
      const boss = kings[rulerRow()];
      if (boss === kings[1]) {
        for (const s of slots)
          if (s.type) {
            s.cd = Math.max(3, s.cd);
            if (s.echo) s.echo.cd = Math.max(3, s.echo.cd);
            ring(s.x, s.y, "#91eeff", 30);
          }
        toast("Towers frozen!");
      } else if (boss === kings[2]) {
        e.hp = Math.min(e.max, e.hp + e.max * 0.35);
        recordWound(10);
        toast(ruler()[0] + " healed! −10% HP");
      } else if (boss !== kings[0]) {
        const id = kings.indexOf(boss);
        if (id === 3 || id === 9) {
          for (const ally of enemies)
            if (id === 9 || ally !== e) ally.v *= id === 3 ? 1.45 : 1.25;
          if (id === 9) recordWound(15);
        }
        if (id === 4) {
          const shield = Math.round(e.max * 0.22);
          e.max += shield;
          e.hp += shield;
        }
        if (id === 5) {
          cooldown += 7;
          meteorDelay = Math.max(meteorDelay, cooldown);
          recordWound(12);
        }
        if (id === 6)
          for (const ally of enemies) {
            if (
              ally === e ||
              ally.dead ||
              Math.hypot(ally.x - e.x, ally.y - e.y) > 155
            )
              continue;
            ally.hp = Math.min(ally.max, ally.hp + ally.max * 0.6);
            ally.slow = ally.root = ally.expires = 0;
            ally.fire = ally.poison = ally.curse = null;
            ring(ally.x, ally.y, "#7cfd90", 18);
          }
        if (id === 7) {
          e.y += 85;
          e.x = laneX(field.lanes[e.lane], e.y);
        }
        if (id === 8)
          for (const s of slots)
            if (s.type && s.y > 300) {
              s.cd = Math.max(s.cd, 5);
              if (s.echo) s.echo.cd = Math.max(s.echo.cd, 5);
              ring(s.x, s.y, "#9edefe", 36);
            }
        toast(boss[1]);
      } else {
        recordWound(20);
        toast("Fortress hit! −20% HP");
      }
      shake = 12;
      ring(210, 465, "#ff6453", 90);
      if (!hp) end();
    }
    return true;
  }
  return false;
}
function updateHUD() {
  handHUD();
  if (active && $("workshop").open) refreshWorkshop();
  sealHUD();
  $("hp").textContent = Math.ceil(hp) + "%";
  $("gold").textContent = gold;
  $("wave").textContent = wave;
  $("kills").textContent =
    active && trialOn
      ? "♛ " + trialKills + "/" + trialSize
      : kills + " defeated";
  $("record").textContent = "Banners · " + banner.name + " · Best " + best;
  $("record").style.color = banner.color;
  $("record").disabled =
    $("roadMode").disabled =
    $("mapButton").disabled =
    $("heroPicker").disabled =
      active || ended;
  $("locked").hidden = !active;
  $("start").hidden = active || ended;
  $("meteor").hidden = !active;
  updateSkill();
  $("record").setAttribute(
    "aria-label",
    "Banners. " + banner.name + " equipped. Best wave " + best,
  );
  $("planning").hidden = active || ended;
  $("battleBar").hidden = !active && !ended;
  if (!active && !ended && $("planning").dataset.level !== String(wave)) {
    $("planning").dataset.level = wave;
    $("intelLabel").textContent =
      wave === trialWave
        ? trialOn
          ? "♛ Trial active ›"
          : "♛ Crown Trial ›"
        : "Wave intel ›";
    const air = airForecast(wave);
    $("forecast").classList.toggle("air", !!air);
    $("forecast").textContent = air
      ? air.includes("dragon")
        ? "⚠ " + air.replace(" + 1 dragon", "") + "\n1 dragon"
        : "⚠ AIR INCOMING\n" + air
      : "Ground only";
  }
  const waveBudget = total + revivals - rush.alreadySent + rush.called;
  $("count").textContent = active
    ? Math.max(0, waveBudget - waveKills) + " left"
    : ended
      ? "GAME OVER"
      : "READY";
  $("progress").style.width =
    (active ? (waveKills / waveBudget) * 100 : 0) + "%";
  rushHUD();
  $("start").textContent = active
    ? "WAVE " + wave + " IN PROGRESS"
    : "START WAVE " + wave;
  $("start").disabled = active || ended;
  $("meteor").disabled = !active || cooldown > 0 || ended || !enemies.length;
  $("meteor").style.setProperty(
    "--charge",
    cooldown > 0 ? 100 * (1 - cooldown / meteorDelay) + "%" : "0%",
  );
  $("meteorLabel").textContent =
    cooldown > 0 ? Math.ceil(cooldown) + " s" : "Meteor";
}
function end() {
  pendingLevel = null;
  $("workshop").close();
  finishTally();
  ended = true;
  active = false;
  if (wave - 1 > best) {
    best = wave - 1;
    try {
      localStorage.setItem("htc-best", best);
    } catch (e) {}
  }
  $("endTitle").textContent = "The fortress fell";
  $("endText").textContent =
    "You reached wave " +
    wave +
    " and defeated " +
    kills +
    (kills === 1 ? " enemy." : " enemies.");
  $("overlay").classList.add("show");
  updateHUD();
}
function impact(e, p) {
  const plated = e.kind === "knight" || e.kind === "ironclad";
  const broken = e.arrowHits >= 3;
  if (plated && !broken && p.type === "arrow") {
    e.arrowHits = (e.arrowHits || 0) + 1;
  }
  const armor = broken
    ? 1
    : e.kind === "knight" && !e.blocker && e.slow <= 0
      ? 0.65
      : e.kind === "ironclad" && p.type === "arrow"
        ? 0.4
        : e.kind === "guard" && e.slow <= 0
          ? 0.5
          : 1;
  damage(
    e,
    (p.type === "arrow" && e.blocker ? 1.25 : 1) *
      (e.elite && studied("hunt") ? 1.1 : 1) *
      armor *
      p.dmg *
      (e.slow > 0 && p.type !== "ballista"
        ? 1 + 0.5 * (perks.shatter || 0)
        : 1),
    p.color,
    p.log,
  );
  if (plated && !broken && e.arrowHits === 3 && !e.dead)
    float(e.x, e.y - 18, "Break", "#ffcf83");
}
function pierce(p) {
  const { x, y } = p.target,
    dx = x - p.originX,
    dy = y - p.originY,
    len = Math.hypot(dx, dy) || 1;
  const along = (e) => ((e.x - x) * dx + (e.y - y) * dy) / len;
  const hits = enemies
    .filter(
      (e) =>
        !e.dead &&
        e !== p.target &&
        along(e) > 0 &&
        along(e) < 155 &&
        Math.abs((e.x - x) * dy - (e.y - y) * dx) / len < 24,
    )
    .sort((a, b) => along(a) - along(b))
    .slice(0, p.pierce);
  for (const e of hits) impact(e, { ...p, dmg: p.base * (e.air ? 2 : 1) });
  bullets.push({
    type: "beam",
    x,
    y,
    tx: x + (dx * 155) / len,
    ty: y + (dy * 155) / len,
    life: 0.14,
    max: 0.14,
    color: p.color,
  });
}
function chainLightning(tower, first, dmg, color, limit) {
  const hit = [];
  let from = tower,
    target = first;
  while (target && hit.length < limit) {
    hit.push(target);
    bullets.push({
      type: "beam",
      x: from.x,
      y: from.y - 9,
      tx: target.x,
      ty: target.y - 9,
      life: 0.2,
      max: 0.2,
      color,
    });
    if (limit === 1) {
      ring(target.x, target.y, "#ffe5ff", 37);
      burst(target.x, target.y, color, 14, 95);
    }
    if (target.slow > 0) {
      ring(target.x, target.y, "#91faff", 20);
      if (hit.length === 1) float(target.x, target.y - 24, "SHOCK", "#92edff");
    }
    damage(
      target,
      dmg * (target.slow > 0 ? (awakened("storm") ? 1.5 : 1.2) : 1),
      color,
      tower.log,
    );
    dmg *= 0.8;
    from = target;
    target = null;
    let reach = 82;
    for (const e of enemies) {
      if (e.dead || hit.includes(e)) continue;
      const d = Math.hypot(from.x - e.x, from.y - e.y);
      if (d < reach) {
        reach = d;
        target = e;
      }
    }
  }
  cue("storm", first.x);
}
function step(dt) {
  clock += dt;
  expireEffects();
  cooldown = Math.max(0, cooldown - dt);
  comboT -= dt;
  if (comboT <= 0) combo = 0;
  shake = Math.max(0, shake - 35 * dt);
  if (active) {
    spawnTimer -= dt;
    if (spawned < total && spawnTimer <= 0) {
      spawn();
      spawnTimer = interval(wave, spawned, assaultFor(wave));
    }
  }
  if (active && wildRune?.lit) wildRune.time -= dt;
  if (active) defend(dt);
  stepChampion(dt);
  for (const e of enemies) {
    if (e.dead) continue;
    if (e.poison) {
      const f = e.poison;
      f.timer -= dt;
      if (f.timer <= 0) {
        damage(e, f.dmg, f.color, f.log, true);
        f.timer += 0.35;
        if (!--f.ticks) e.poison = null;
        if (e.dead) continue;
      }
    }
    if (e.fire) {
      const f = e.fire;
      f.timer -= dt;
      if (f.timer <= 0) {
        impact(e, f);
        if (--f.ticks === 0) e.fire = null;
        else f.timer += 0.42;
        if (e.dead) continue;
      }
    }
    if (e.elite === "warded") e.root = e.slow = 0;
    e.root = Math.max(0, (e.root || 0) - dt);
    e.slow = Math.max(0, e.slow - dt);
    e.flash = Math.max(0, e.flash - dt);
    if (e.kind === "boss" && charging(e, dt)) {
      if (ended) return;
      continue;
    }
    if (e.kind === "boss") phaseTwo(e, dt);
    if (active) pulseRune(e);
    corruptionStep(e, dt);
    monsterStep(e, dt);
    foeTrait(e, dt);
    if (e.blocker || e.root > 0) continue;
    if (e.kind === "healer" || e.kind === "necro") support(e, dt);
    const sprint = e.kind === "sapper" && e.y >= 255 && e.slow <= 0 ? 1.7 : 1;
    const route = field.lanes[e.lane];
    const from = e.y;
    const pace = !e.air ? roadPace(route, e.y) : 1;
    e.y += e.v * dt * sprint * (e.slow > 0 ? 0.48 : 1) * pace;
    const progress = clamp((e.y - 48) / 397, 0, 1);
    const center = e.air
      ? laneX(route, 48) * (1 - progress) + 210 * progress
      : laneX(route, e.y);
    const desired =
      center + e.off * (1 - progress) + Math.sin(e.y / 33 + e.phase) * 5;
    const stride = e.v * dt * sprint * 2.5;
    e.x += clamp(desired - e.x, -stride, stride);
    if (roadWards.length) triggerWards(e, from);
    if (e.dead) continue;
    if (e.y > 475) {
      e.dead = true;
      waveKills++;
      if (e === sealBoss) clearSeal();
      recordWound(units[e.kind].hit, e);
      shake = 8;
      burst(e.x, 490, "#f26f53", 16, 85);
      float(e.x, 480, "−" + units[e.kind].hit, "#ff8872");
      cue("gate", e.x);
      if (hp <= 0) {
        end();
        return;
      }
    }
  }
  for (const s of slots) {
    if (!s.type) continue;
    if (repairing(s)) continue;
    fireTower(s, dt);
    if (s.echo) fireTower(s.echo, dt);
  }
  rally = Math.max(0, rally - dt);
  for (const p of bullets) {
    if (p.type === "beam") {
      p.life -= dt;
      continue;
    }
    if (p.target.dead && p.type !== "cannon") {
      p.dead = true;
      continue;
    }
    const dx = p.target.x - p.x,
      dy = p.target.y - p.y,
      d = Math.hypot(dx, dy);
    if (d < p.v * dt + 6) {
      p.dead = true;
      if (p.type === "cannon") {
        let x = p.target.x,
          y = p.target.y;
        const radius = p.radius || banner.splash || 47;
        effect("cannon", x, y, radius, p.color, 0.46);
        if (reduced) ring(x, y, "#ffad5c", radius);
        burst(x, y, "#ffae65", 22, 105);
        shake = Math.max(shake, 3);
        for (const e of enemies)
          if (!e.dead && !e.air && Math.hypot(e.x - x, e.y - y) < radius) {
            if (p.burn || awakened("cannon")) ignite(e);
            impact(e, p);
            if (!e.dead && p.burn)
              e.fire = {
                timer: 0.42,
                ticks: 2,
                log: p.log,
                type: p.type,
                color: "#ff7132",
                dmg: p.dmg * p.burn,
              };
          }
        cue("cannon", p.x);
      } else {
        impact(p.target, p);
        if (p.pierce) pierce(p);
        cue(p.type, p.x);
      }
      triggerRune(p.rune, p.target, p.base, p.log);
    } else {
      p.x += (dx / d) * p.v * dt;
      p.y += (dy / d) * p.v * dt;
    }
  }
  enemies = enemies.filter((e) => !e.dead);
  bullets = bullets.filter((p) => !p.dead && (p.type !== "beam" || p.life > 0));
  for (const p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt;
    p.vx *= Math.pow(0.23, dt);
  }
  particles = particles.filter((p) => p.life > 0);
  for (const r of rings) r.life -= dt;
  rings = rings.filter((r) => r.life > 0);
  for (const f of floats) {
    f.life -= dt;
    if (!reduced) f.y -= dt * 33;
  }
  floats = floats.filter((f) => f.life > 0);
  if (active && pendingLevel) fillOrder();
  if (active && spawned >= total && enemies.length === 0) {
    pendingLevel = null;
    $("workshop").close();
    active = false;
    const unlocked = wave > best && banners.find((b) => b.unlock === wave);
    best = Math.max(best, wave);
    try {
      localStorage.setItem("htc-best", best);
    } catch (e) {}
    gold += 40 + wave * 8 + (loot.has("purse") ? 40 : 0);
    hp = Math.min(
      100,
      hp +
        5 +
        (loot.has("seed") ? 6 : 0) +
        Number(studied("masonry")) +
        2 * kingdom.levels.barracks +
        (banner.repair || 0) +
        (relic(4) ? 2 : 0),
    );
    // A newly unlocked hero did not fight in the wave just completed.
    const fighter = hero;
    $("victory").textContent = recordClear();
    settleWar();
    collectResources(fighter);
    settleTrial();
    finishTally();
    offer(unlocked);
    wave++;
    advanceRush();
    clearSeal();
    prepareRune();
    updateCampaign();
    combo = 0;
    bullets = [];
    updateHUD();
    ring(210, 480, "#ffda83", 90);
    burst(210, 480, "#ffe3a2", 42, 120);
    cue("win");
  }
}

function targetScore(s, e) {
  if (s.aim === "strong") return e.hp;
  const preferred =
    s.aim === "support"
      ? e.kind === "healer" || e.kind === "necro"
      : e.air &&
        (s.aim === "air" ||
          ((!s.aim || s.aim === "auto") && s.type === "ballista"));
  return e.y + (preferred ? H : 0);
}
function fireTower(s, dt) {
  s.kick = Math.max(0, s.kick - dt * 12);
  s.cd -= dt + Math.min(dt, rally);
  if (s.cd > 0) return;
  const t = types[s.type];
  const power = stats(s.type, s.level, s.path);
  let target = null,
    priority = -Infinity;
  for (const e of enemies) {
    if (
      e.dead ||
      cloaked(e) ||
      ((s.type === "cannon" || s.type === "alchemist") && e.air)
    )
      continue;
    const score = targetScore(s, e);
    if (score > priority && Math.hypot(e.x - s.x, e.y - s.y) < power.range) {
      target = e;
      priority = score;
    }
  }
  if (target) {
    const rune = chargeRune(s);
    s.cd = power.delay;
    s.angle = Math.atan2(target.y - s.y, target.x - s.x);
    s.kick = 1;
    const dmg =
      power.dmg * (s.type === "ballista" && target.air ? power.air : 1);
    if (orders[s.type]) {
      orderAttack(s, target, dmg);
      triggerRune(rune, target, power.dmg, s.log);
    } else if (s.type === "storm") {
      chainLightning(s, target, dmg, t.color, power.chain);
      triggerRune(rune, target, power.dmg, s.log);
    } else if (s.type === "frost") {
      if (power.root && target.kind !== "boss") target.root = power.root;
      target.slow = Math.max(target.slow, power.slow);
      if (power.chill)
        for (const e of enemies)
          if (
            !e.dead &&
            Math.hypot(e.x - target.x, e.y - target.y) <= power.chill
          )
            e.slow = Math.max(e.slow, power.slow);
      cue("frost", target.x);
      effect("frost", target.x, target.y, power.chill || 23, t.color, 0.38);
      damage(target, dmg, t.color, s.log);
      triggerRune(rune, target, power.dmg, s.log);
      ring(target.x, target.y, t.color, power.chill || 23);
      bullets.push({
        x: s.x,
        y: s.y - 9,
        tx: target.x,
        ty: target.y,
        life: 0.16,
        max: 0.16,
        type: "beam",
        color: t.color,
      });
    } else {
      bullets.push({
        log: s.log,
        rune,
        radius: power.radius,
        burn: power.burn,
        pierce: power.pierce,
        originX: s.x,
        originY: s.y,
        base: power.dmg,
        x: s.x,
        y: s.y - 10,
        target,
        dmg,
        type: s.type,
        color: t.color,
        v: s.type === "ballista" ? 600 : s.type === "arrow" ? 460 : 270,
      });
    }
  }
}
