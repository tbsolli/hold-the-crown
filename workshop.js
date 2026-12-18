"use strict";
const costs = [0, 60, 95, 150, 235];
const traits = {
  arrow: ["Extra arrow at 55% damage", "Extra arrow at full damage"],
  cannon: ["Blast radius +8", "Blast radius +16"],
  frost: ["Chill nearby enemies", "Wider chill and 1s longer slow"],
  ballista: ["Air damage ×2.5", "Air damage ×3"],
  storm: ["Chain to 4 targets", "Chain to 5 targets"],
};
function stats(type, level) {
  const t = types[type],
    tier = Math.floor((level - 1) / 2);
  return {
    dmg:
      t.dmg *
      (type === "frost" ? 1 : 1 + 0.25 * (perks[type] || 0)) *
      [0, 1, 1.65, 2.35, 3.25, 4.5][level],
    delay:
      t.rate /
      (type === "arrow" ? banner.speed || 1 : 1) /
      (1 + 0.12 * (perks.haste || 0)) /
      Math.pow(1.09, level - 1),
    range: t.range + level * 6,
    radius: (banner.splash || 47) + tier * 8,
    chill: (banner.radius || 0) + [0, 26, 44][tier],
    slow: 2.3 + (perks.frost || 0) + (tier === 2 ? 1 : 0),
    air: 2 + tier * 0.5,
    chain: 3 + tier,
    second: [0, 0.55, 1][tier],
  };
}
let waveTowers = [],
  lastReport = [],
  reportWave = 0;
function registerTower(s, spent) {
  s.spent = spent;
  s.log = {
    type: s.type,
    site: slots.indexOf(s) + 1,
    level: s.level,
    dmg: 0,
    previous: 0,
  };
  if (active) waveTowers.push(s.log);
}
function beginTally() {
  waveTowers = slots
    .filter((s) => s.type)
    .map((s) => {
      s.log.dmg = 0;
      return s.log;
    });
}
function finishTally() {
  reportWave = wave;
  for (const t of waveTowers) t.previous = t.dmg;
  lastReport = waveTowers.map((t) => ({ ...t })).sort((a, b) => b.dmg - a.dmg);
  $("history").hidden = false;
  const top = lastReport[0];
  $("summary").textContent = top?.dmg
    ? "Top DMG · " + label(top) + " · " + Math.round(top.dmg) + " ›"
    : "Tower damage ›";
}
function label(t) {
  return "#" + t.site + " " + types[t.type].name;
}
function showReport() {
  $("reportTitle").textContent = "Wave " + reportWave + " · Tower damage";
  $("ranking").replaceChildren();
  for (const t of lastReport) {
    const row = document.createElement("div"),
      amount = document.createElement("b");
    row.textContent = label(t) + " · L" + t.level + (t.sold ? " · Sold" : "");
    amount.textContent = Math.round(t.dmg).toLocaleString("en");
    row.append(amount);
    row.style.setProperty(
      "--fill",
      (100 * t.dmg) / (lastReport[0].dmg || 1) + "%",
    );
    row.style.setProperty("--ink", types[t.type].color);
    $("ranking").append(row);
  }
  if (!lastReport.length) $("ranking").textContent = "No towers this wave.";
  $("report").showModal();
}
for (const id of ["summary", "history", "finalStats"])
  $(id).onclick = showReport;
$("return").onclick = () => $("report").close();

function inspectTower(s) {
  const type = s.type,
    t = types[type],
    level = s.level;
  const now = stats(type, level),
    cost = costs[level],
    next = cost ? stats(type, level + 1) : null;
  const refund = Math.floor(s.spent * 0.75);
  $("towerTitle").textContent =
    label(s.log) +
    " · Level " +
    level +
    (next ? " → " + (level + 1) : " · MAX");
  $("balance").textContent =
    gold +
    " gold · " +
    (active ? "This" : "Last") +
    " wave: " +
    Math.round(active ? s.log.dmg : s.log.previous) +
    " DMG";
  $("models").replaceChildren(portrait(type, level));
  if (next) $("models").append("→", portrait(type, level + 1));
  $("attributes").replaceChildren();
  const attributes = [
    ["Hit damage", (a) => a.dmg],
    ["Shots / sec", (a) => 1 / a.delay],
    ["Range", (a) => a.range],
  ];
  for (const [name, get] of attributes) {
    const row = document.createElement("div"),
      val = document.createElement("b");
    const format = (a) => Number(get(a).toFixed(2));
    row.textContent = name;
    val.textContent = format(now) + (next ? " → " + format(next) : "");
    row.append(val);
    $("attributes").append(row);
  }
  $("milestones").replaceChildren();
  traits[type].forEach((text, i) => {
    const rank = 3 + i * 2;
    const line = document.createElement("small");
    line.textContent =
      (level >= rank ? "✓ " : "") + "Lv " + rank + " · " + text;
    if (level + 1 >= rank) line.style.color = t.color;
    $("milestones").append(line);
  });
  const buy = $("upgrade"),
    sell = $("sell");
  buy.disabled = !cost || gold < cost;
  buy.textContent = !cost
    ? "Max level"
    : gold < cost
      ? "Need " + (cost - gold) + " more gold"
      : "Upgrade · " + cost + " gold";
  buy.onclick = () => {
    if (!cost || gold < cost || !$("workshop").open) return;
    gold -= cost;
    s.spent += cost;
    s.log.level = ++s.level;
    s.cd = 0;
    $("workshop").close();
    ring(s.x, s.y, t.color, 54);
    ring(s.x, s.y, "#ffe6a0", 35);
    burst(s.x, s.y, t.color, 32, 105);
    float(s.x, s.y - 40, "LEVEL " + s.level, "#ffe68d");
    tone(520, 0.22, 0.05);
    tone(780, 0.34, 0.04);
    toast(
      s.level % 2
        ? traits[type][(s.level - 3) / 2]
        : t.name + " · Level " + s.level,
    );
    updateHUD();
  };
  sell.textContent = "Sell · +" + refund + " gold";
  let armed = false;
  sell.onclick = () => {
    if (!$("workshop").open) return;
    if (!armed) {
      armed = true;
      sell.textContent = "Confirm sale · +" + refund + " gold";
      return;
    }
    s.log.sold = true;
    gold += refund;
    Object.assign(s, {
      type: null,
      level: 0,
      spent: 0,
      log: null,
      cd: 0,
      kick: 0,
      angle: 0,
    });
    $("workshop").close();
    burst(s.x, s.y, "#ffd177", 12, 56);
    toast("Sold · +" + refund + " gold");
    updateHUD();
  };
  $("workshop").showModal();
}
$("cancelTower").onclick = () => $("workshop").close();
