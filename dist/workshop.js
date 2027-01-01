"use strict";
const costs = [0, 60, 95, 150, 235, 275, 360, 480];
Object.assign(runes, {
  alchemist: [runes.cannon[1], runes.storm[1]],
  necromancer: [runes.storm[0], runes.arrow[1]],
  druid: [runes.frost[0], runes.arrow[0]],
  shrine: [runes.ballista[0], runes.storm[1]],
});
const paths = {
  alchemist: [
    ["Miasma", "Gas radius 56, then 69 at L5."],
    ["Venom", "Gas ticks for 55% damage, then 72% at L5."],
  ],
  necromancer: [
    ["Soul Reap", "On death, strike a nearby foe for 150%. 200% at L5."],
    ["Doom", "Deal 1.85× below half health. 2.4× at L5."],
  ],
  druid: [
    ["Briarwood", "Root a group within 42 range. 58 at L5."],
    ["Entangle", "Root one foe for 0.55s. 0.75s at L5."],
  ],
  shrine: [
    ["Judgment", "Mark for +24% damage. +32% at L5."],
    ["Halo", "Mark foes within 48 range. 68 at L5."],
  ],
  arrow: [
    ["Rapid Fire", "40% faster volleys. 70% faster at L5."],
    ["Sniper", "Double damage, +60 range, slower shots. Triple damage at L5."],
  ],
  cannon: [
    ["Mortar", "Larger blasts and +35 range. Even wider at L5."],
    ["Inferno", "Blast hits burn twice for 30% each. 50% at L5."],
  ],
  frost: [
    ["Blizzard", "Chill a wide area. Wider and longer at L5."],
    ["Ice Prison", "Root one foe for 0.45s. 0.65s at L5. Bosses resist."],
  ],
  ballista: [
    ["Dragon Slayer", "3× air damage. 4× at L5."],
    ["Piercing Bolts", "Hit up to 2 more foes behind the target. 4 at L5."],
  ],
  storm: [
    ["Chain Lightning", "Jump to 5 targets. 7 at L5."],
    ["Thunderstrike", "One heavy strike for 2.5× damage. 3.5× at L5."],
  ],
};
// Rank is shared by the whole family, including the second weapon in a fusion.
const awakenings = {
  arrow: ["Quickdraw", "15% faster shots"],
  cannon: ["Siegebreaker", "Blasts ignite gas"],
  frost: ["Glacier", "Chill radius +25"],
  ballista: ["Skewer", "Pierce one more foe"],
  storm: ["Tempest", "Extra +30% vs chilled"],
  alchemist: ["Miasma", "Gas radius +18"],
  necromancer: ["Reaper", "Double curse damage"],
  druid: ["Briar", "Root lasts 0.2s longer"],
  shrine: ["Eclipse", "Expose +8 percentage points"],
};
function awakened(type) {
  return ranks[type] >= 3;
}

function stats(type, level, path = 0) {
  const t = types[type],
    max = level >= 5;
  const a = path === 1,
    b = path === 2;
  const sniper = type === "arrow" && b,
    mortar = type === "cannon" && a;
  const multiplier = sniper
    ? max
      ? 3
      : 2
    : type === "storm" && b
      ? max
        ? 3.5
        : 2.5
      : 1;
  const speed = sniper ? 0.7 : type === "arrow" && a ? (max ? 1.7 : 1.4) : 1;
  return {
    dmg:
      t.dmg *
      (1 + 0.04 * kingdom.levels.forge) *
      (trained(1, 2) ? 1.05 : 1) *
      multiplier *
      (1 +
        0.18 * (ranks[type] || 0) +
        (type === "frost" ? 0 : 0.25 * (perks[type] || 0))) *
      [0, 1, 1.65, 2.25, 3.05, 4.1, 5.15, 6.25, 7.45][level],
    delay:
      t.rate /
      (type === "arrow" && awakened(type) ? 1.15 : 1) /
      (trained(1, 3) ? 1.06 : 1) /
      (loot.has("crest") ? 1.09 : 1) /
      speed /
      (type === "arrow" ? banner.speed || 1 : 1) /
      (1 + 0.12 * (perks.haste || 0)) /
      Math.pow(1.08, level - 1),
    range:
      t.range +
      8 * Math.floor((ranks[type] || 0) / 3) +
      (trained(1, 1) ? 6 : 0) +
      (loot.has("lens") ? 14 : 0) +
      level * 6 +
      (type === "arrow" && relic(6) ? 8 : 0) +
      (sniper ? 60 : mortar ? 35 : 0),
    radius: (banner.splash || 47) + (mortar ? (max ? 34 : 20) : 0),
    burn: type === "cannon" && b ? (max ? 0.5 : 0.3) : 0,
    chill:
      (type === "frost" && awakened(type) ? 25 : 0) +
      (banner.radius || 0) +
      (a ? (max ? 70 : 48) : 0),
    slow: 2.3 + (perks.frost || 0) + (max && a ? 1 : 0),
    root: b ? (max ? 0.65 : 0.45) : 0,
    air: a ? (max ? 4 : 3) : 2,
    pierce:
      type === "ballista"
        ? (b ? (max ? 4 : 2) : 0) + Number(awakened(type))
        : 0,
    chain: b ? 1 : a ? (max ? 7 : 5) : 3,
  };
}
let waveTowers = [],
  lastReport = [],
  reportWave = 0;
function registerTower(s, spent) {
  s.echo = null;
  s.rune = s.charge = 0;
  s.spent = spent;
  s.path = 0;
  s.log = {
    type: s.type,
    site: slots.indexOf(s) + 1,
    level: s.level,
    dmg: 0,
    kills: 0,
    total: 0,
    previous: 0,
  };
  if (active) waveTowers.push(s.log);
}
let waveStart = 0,
  reportDuration = 0;
function beginTally() {
  waveStart = clock;
  waveTowers = slots
    .filter((s) => s.type)
    .map((s) => {
      s.log.kills = 0;
      s.log.dmg = 0;
      return s.log;
    });
}
let lastDefense;
function finishTally() {
  lastDefense = {
    ...defense,
    blocked: blocks,
    roadWards: roadWards.map((w) => ({ ...w })),
  };
  reportDuration = Math.max(0.01, clock - waveStart);
  reportWave = wave;
  for (const t of waveTowers) t.previous = t.dmg;
  lastReport = waveTowers.map((t) => ({ ...t })).sort((a, b) => b.dmg - a.dmg);
  $("history").hidden = false;
  const top = lastReport[0];
  $("summary").textContent = top?.dmg
    ? "Top DMG · " + Math.round(top.dmg).toLocaleString("en")
    : "Tower damage";
  const leader = document.createElement("small");
  leader.textContent = top?.dmg ? label(top) + " ›" : "View report ›";
  $("summary").append(leader);
}
function label(t) {
  return (
    "#" +
    t.site +
    " " +
    (t.level === 8
      ? legends[t.type][0]
      : t.rune
        ? runes[t.type][t.rune - 1][0]
        : t.path
          ? paths[t.type][t.path - 1][0]
          : types[t.type].name)
  );
}
function showReport() {
  renderReport(false);
  $("report").showModal();
}
$("towerTab").onclick = () => renderReport(false);
$("defenseTab").onclick = () => renderReport(true);
function renderReport(isDefense) {
  $("reportTitle").textContent = "Wave " + reportWave + " · Battle report";
  $("towerTab").setAttribute("aria-pressed", !isDefense);
  $("defenseTab").setAttribute("aria-pressed", isDefense);
  $("ranking").replaceChildren();
  $("ranking").scrollTop = 0;
  if (isDefense) return showDefense(lastDefense);
  $("reportTip").textContent = "Tower damage only. Overkill excluded.";
  const sum = lastReport.reduce((n, t) => n + t.dmg, 0);
  $("reportTime").textContent =
    reportDuration.toFixed(1) +
    "s · " +
    Math.round(sum).toLocaleString("en") +
    " total DMG · " +
    lastReport.reduce((n, t) => n + t.kills, 0) +
    " tower kills";
  for (const t of lastReport) {
    const row = document.createElement("div"),
      amount = document.createElement("b");
    row.textContent = label(t) + " · L" + t.level + (t.sold ? " · Sold" : "");
    amount.textContent = Math.round(t.dmg).toLocaleString("en");
    const share = (t.dmg / (sum || 1)) * 100;
    if (t === lastReport[0] && t.dmg) {
      row.className = "mvp";
      row.prepend("MVP · ");
    }
    const detail = document.createElement("small");
    detail.textContent =
      types[t.type].name +
      (t.partner ? " + " + types[t.partner].name : "") +
      " · " +
      (t.dmg / reportDuration).toFixed(1) +
      " DPS · " +
      t.kills +
      " kills · " +
      share.toFixed(1) +
      "%";
    row.append(amount, detail);
    row.style.setProperty(
      "--fill",
      (100 * t.dmg) / (lastReport[0].dmg || 1) + "%",
    );
    row.style.setProperty("--ink", types[t.type].color);
    $("ranking").append(row);
  }
  if (!lastReport.length) $("ranking").textContent = "No towers this wave.";
}
function showDefense(d) {
  const loss = d.lanes.reduce((sum, l) => sum + l.lost, d.spells);
  $("reportTime").textContent = loss
    ? loss + "% fortress HP lost before repairs"
    : "Flawless · No fortress damage";
  function lineItem(title, value, description, color, width) {
    const row = document.createElement("div");
    const amount = document.createElement("b");
    const detail = document.createElement("small");
    row.textContent = title;
    amount.textContent = value;
    detail.textContent = description;
    row.style.setProperty("--ink", color);
    row.style.setProperty("--fill", width + "%");
    row.append(amount, detail);
    $("ranking").append(row);
  }
  lineItem(
    "Soldiers · Lane " + (d.lane + 1),
    Math.round(d.damage).toLocaleString("en") + " DMG",
    d.blocked + " blocked · " + d.kills + " kills · " + d.falls + " fallen",
    "#81efca",
    100,
  );
  if (d.fighter)
    lineItem(
      d.fighter.name,
      Math.round(d.fighter.damage).toLocaleString("en") + " DMG",
      d.fighter.kills + " kills · Hero attacks and skills",
      d.fighter.color,
      100,
    );
  for (const w of d.roadWards) {
    const kind = wardKinds[w.kind];
    lineItem(
      kind.glyph + " " + kind.name + " · Road " + (w.lane + 1),
      w.hits + " hits",
      ["Upper", "Mid", "Lower"][w.bend - 2] +
        " · " +
        w.triggers +
        " activations · " +
        kind.power,
      kind.color,
      w.hits ? 100 : 0,
    );
  }
  if (d.surge) lineItem("Phase II", "", d.surge, "#d89dfc", 0);
  const threats = {};
  d.lanes.forEach((lane, i) => {
    const kinds = Object.keys(lane.threats).sort(
      (a, b) => lane.threats[b] - lane.threats[a],
    );
    for (const k of kinds) threats[k] = (threats[k] || 0) + lane.threats[k];
    const main = kinds[0];
    const name =
      main === "boss" ? ruler()[0] : main && intel[main].split(" · ")[0];
    lineItem(
      "Lane " + (i + 1),
      lane.lost ? "−" + lane.lost + "%" : "Held",
      main ? lane.hits + " through · Top threat · " + name : "No breaches",
      lane.lost ? "#ff9985" : "#81efca",
      (100 * lane.lost) / (loss || 1),
    );
  });
  if (d.spells)
    lineItem(
      "Boss ability",
      "−" + d.spells + "%",
      "Damage dealt away from the gate",
      "#e1b2ff",
      (100 * d.spells) / loss,
    );
  const worst = Object.keys(threats).sort((a, b) => threats[b] - threats[a])[0];
  $("reportTip").textContent =
    d.spells || worst === "boss"
      ? "Use Meteor during the boss countdown to interrupt it."
      : worst
        ? intel[worst]
        : "Archers deal 25% extra damage to enemies held by soldiers.";
}
for (const id of ["summary", "history", "finalStats"])
  $(id).onclick = showReport;
$("return").onclick = () => $("report").close();

// Quick mode shares the workshop's purchase handler and its branch selection.
// Keep range overlays in world coordinates so they match combat on any viewport.
const quickDetails = document.createElement("button");
quickDetails.id = "quickDetails";
quickDetails.textContent = "Details";
quickDetails.setAttribute("aria-label", "Details, targeting and selling");
$("sell").before(quickDetails);
const quickStats = document.createElement("div");
quickStats.id = "quickStats";
$("balance").after(quickStats);
let selectedReach;

function paintTowerReach() {
  if (!$("workshop").open || !selectedReach) return;
  const { s, now, next, second } = selectedReach;
  g.save();
  for (const [power, color] of [
    [second, "#db96ff"],
    [next, "#ffda68"],
    [now, "#97eeff"],
  ]) {
    if (!power) continue;
    g.beginPath();
    g.arc(s.x, s.y, power.range, 0, tau);
    g.fillStyle = color + "18";
    g.fill();
    g.setLineDash(power === next ? [7, 5] : []);
    g.lineWidth = 4;
    g.strokeStyle = "#061b289e";
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = color;
    g.stroke();
  }
  g.setLineDash([]);
  g.beginPath();
  g.ellipse(s.x, s.y, 31, 31 / aspect, 0, 0, tau);
  g.strokeStyle = "#fff1b2";
  g.lineWidth = 2;
  g.stroke();
  g.restore();
}

function previewQuickStats(now, next, second) {
  const dps = (power) =>
    Math.round(
      power.dmg / power.delay + (second ? second.dmg / second.delay : 0),
    );
  quickStats.replaceChildren();
  for (const [label, get] of [
    ["Range", (a) => a.range],
    [second ? "Combined DPS" : "Base DPS", dps],
  ]) {
    const current = document.createElement("span");
    current.textContent = label + " " + get(now);
    if (next) {
      const future = document.createElement("b");
      future.textContent = " → " + get(next);
      current.append(future);
    }
    quickStats.append(current);
  }
}

// One optional purchase per order. Gold remains available until it executes.
let pendingLevel = null,
  inspectedSite;
function purchaseLevel(s, choice) {
  const type = s.type,
    t = types[type],
    cost = costs[s.level];
  const attuning = s.level >= 5;
  const options = (attuning ? runes : paths)[type];
  gold -= cost;
  s.spent += cost;
  s.log.level = ++s.level;
  if (s.echo && s.level === 8) award("arsenal");
  if (attuning) s.rune = s.log.rune = choice;
  else s.path = s.log.path = choice;
  s.cd = 0;

  ring(s.x, s.y, t.color, 54);
  effect("upgrade", s.x, s.y, 34, t.color, 0.84);
  burst(s.x, s.y, t.color, 32, 105);
  float(s.x, s.y - 40, "LEVEL " + s.level, "#ffe68d");
  cue(s.level === 3 || s.level >= 5 ? "evolve" : "upgrade");
  toast(
    (s.level === 8
      ? legends[type][0]
      : choice
        ? options[choice - 1][0]
        : t.name) +
      " · Level " +
      s.level,
  );
}

function fillOrder() {
  const { site, choice, level } = pendingLevel;
  if (site.level !== level || !site.type) {
    pendingLevel = null;
    return;
  }
  if (gold < costs[level]) return;
  pendingLevel = null;
  purchaseLevel(site, choice);
  if ($("workshop").open && inspectedSite === site)
    inspectTower(site, undefined, !!selectedReach);
  updateHUD();
}

// Update only the changing fields so targeting, branch and sale choices stay intact.
let refreshWorkshop;
function inspectTower(
  s,
  choice = s.level >= 5 ? s.rune : s.path || 0,
  quick = false,
) {
  const workshop = $("workshop");
  inspectedSite = s;
  const queued = pendingLevel?.site === s;
  if (queued) choice = pendingLevel.choice;
  const attuning = s.level >= 5;
  const picking = s.level === 2 || s.level === 5;
  const options = (attuning ? runes : paths)[s.type];
  const path = attuning ? s.path : choice;
  const needsChoice = picking && !choice;
  $("branches").replaceChildren();
  if (picking)
    options.forEach(([name], i) => {
      const btn = document.createElement("button");
      btn.textContent = name;
      if (attuning) btn.style.color = options[i][2];
      btn.setAttribute("aria-pressed", choice === i + 1);
      btn.disabled = queued;
      btn.onclick = () => inspectTower(s, i + 1, quick);
      $("branches").append(btn);
    });
  $("milestones").textContent = attuning
    ? choice
      ? (s.level === 5 ? "Every 3rd shot · " : "Every 2nd at L7 · ") +
        options[choice - 1][1]
      : "Choose a rune to add to " + paths[s.type][s.path - 1][0] + "."
    : choice
      ? options[choice - 1][1]
      : picking
        ? "Choose a permanent path to see its stats."
        : (orders[s.type] ? orders[s.type].hint + " · " : "Level 3 · ") +
          options.map((o) => o[0]).join(" or ");

  const type = s.type,
    t = types[type],
    level = s.level;
  const aim = $("aim");
  aim.value = s.aim || "auto";
  aim.querySelector('[value="air"]').disabled = [s, s.echo].every(
    (t) => !t || t.type === "cannon" || t.type === "alchemist",
  );
  aim.onchange = () => {
    s.aim = aim.value;
    if (s.echo) s.echo.aim = s.aim;
  };
  fusionPanel(s);
  if (level >= 7) {
    const [legend, rune] = legends[type];
    $("milestones").textContent =
      legend + " · Adds " + rune[0] + " every second shot. " + rune[1];
  }
  if (s.echo)
    $("milestones").textContent +=
      " · Fused with " +
      types[s.echo.type].name +
      " L" +
      s.echo.level +
      " · Purple range";
  const now = stats(type, level, s.path),
    cost = costs[level],
    next = cost && !needsChoice ? stats(type, level + 1, path) : null;
  const second = s.echo && stats(s.echo.type, s.echo.level, s.echo.path);
  workshop.classList.toggle("quick", quick);
  workshop.classList.toggle("north", s.y > H / 2);
  workshop.classList.toggle("west", s.x > W / 2);
  selectedReach = quick ? { s, now, next, second } : null;
  if (quick) previewQuickStats(now, next, second);
  quickDetails.onclick = () => {
    inspectTower(s, choice);
    $("cancelTower").focus({ preventScroll: true });
  };
  const rank = ranks[type] || 0;
  $("awakened").hidden = !rank;
  $("awakened").textContent =
    "Rank " +
    rank +
    " · " +
    (rank < 3 ? "At 3 · " : "") +
    awakenings[type].join(" · ");
  const preview = $("coverage");
  const refund = Math.floor(s.spent * 0.75);
  $("towerTitle").textContent =
    label(s.log) + " · L" + level + (cost ? " → " + (level + 1) : " · MAX");
  // Avoid drawing portraits and encoding data URLs for a hidden comparison.
  if (!quick) {
    $("models").replaceChildren(portrait(type, level, s.path, s.rune));
    if (next)
      $("models").append(
        "→",
        portrait(type, level + 1, path, attuning ? choice : 0),
      );
    $("attributes").replaceChildren();
    const attributes = [
      [
        second ? "Combined DPS" : "Base DPS",
        (a) => a.dmg / a.delay + (second ? second.dmg / second.delay : 0),
      ],
      ["Hit damage", (a) => a.dmg],
      ["Shots / sec", (a) => 1 / a.delay],
      [second ? "Host range" : "Range", (a) => a.range],
    ];
    for (const [name, get] of attributes) {
      const row = document.createElement("div"),
        val = document.createElement("b");
      const format = (a) => Number(get(a).toFixed(2));
      row.textContent = name;
      val.textContent = format(now);
      if (next) {
        const future = document.createElement("span");
        future.textContent = " → " + format(next);
        future.style.color = get(next) < get(now) ? "#ffb197" : "#9be2c1";
        val.append(future);
      }
      row.append(val);
      $("attributes").append(row);
    }
  }
  const buy = $("upgrade"),
    sell = $("sell");
  const queue = $("queueLevel");
  queue.onclick = () => {
    if (!active || !workshop.open) return;
    if (pendingLevel) {
      pendingLevel = null;
      toast("Order cancelled");
    } else {
      if (needsChoice || !cost || gold >= cost) return;
      pendingLevel = { site: s, level, choice };
      toast("Upgrade queued for this wave");
    }
    inspectTower(s, choice, quick);
  };
  refreshWorkshop = () => {
    queue.hidden =
      !active || (!pendingLevel && (needsChoice || !cost || gold >= cost));
    if (!queue.hidden) {
      const order = pendingLevel;
      queue.textContent = order
        ? "Cancel order · " +
          types[order.site.type].name +
          " #" +
          (slots.indexOf(order.site) + 1) +
          " · " +
          costs[order.level] +
          "g"
        : "Queue upgrade this wave · " + cost + "g";
    }
    if (!quick) {
      const ctx = preview.getContext("2d");
      ctx.drawImage(C, 0, 0, W, H);
      for (const [power, color] of [
        [second, "#db96ff"],
        [next, "#ffda68"],
        [now, "#b8f7ff"],
      ]) {
        if (!power) continue;
        ctx.beginPath();
        ctx.arc(s.x, s.y, power.range, 0, Math.PI * 2);
        ctx.fillStyle = color + "30";
        ctx.fill();
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    $("balance").textContent =
      gold +
      " gold · " +
      (active ? "Live · " : "Last wave ") +
      Math.round(active ? s.log.dmg : s.log.previous) +
      " DMG · Total " +
      Math.round(s.log.total);
    buy.disabled = queued || needsChoice || !cost || gold < cost;
    buy.textContent = needsChoice
      ? attuning
        ? "Choose rune · 275 gold"
        : "Choose path · 95 gold"
      : !cost
        ? "Max level"
        : gold < cost
          ? "Need " + (cost - gold) + " more gold"
          : (level === 7 ? "Ascend · " : "Upgrade · ") + cost + " gold";
  };
  refreshWorkshop();
  buy.onclick = () => {
    if (queued || needsChoice || !cost || gold < cost || !$("workshop").open)
      return;
    purchaseLevel(s, choice);
    inspectTower(s, undefined, quick);
    updateHUD();
  };
  sell.textContent = "Sell · +" + refund + "g";
  let armed = false;
  sell.onclick = () => {
    if (!$("workshop").open) return;
    if (!armed) {
      armed = true;
      sell.textContent = "Confirm sale";
      return;
    }
    s.log.sold = true;
    gold += refund;
    clearSite(s);
    $("workshop").close();
    burst(s.x, s.y, "#ffd177", 12, 56);
    toast("Sold · +" + refund + " gold");
    updateHUD();
  };
  showAffinity(s);
  workshop.classList.toggle("live", active);
  if (!workshop.open) workshop.showModal();
}
$("cancelTower").onclick = () => $("workshop").close();
