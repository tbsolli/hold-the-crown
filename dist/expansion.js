"use strict";

// The outer wards have independent construction costs and do not change
// the six building slots on the original capital map.
const wards = {
  smith: [
    "Blacksmith",
    [
      [12, 4],
      [36, 12],
    ],
  ],
  guild: [
    "Guildhall",
    [
      [9, 3],
      [30, 10],
    ],
  ],
};

// Two existing properties per pattern. Rares still occupy one equipment
// slot and reserve crowns per hero, like the eight standard designs.
const patterns = {
  firebow: [1, "Ember bow", "blade", "bow"],
  dawn: [1, "Daybreak", "boots", "lens"],
  wolf: [2, "Wolf claws", "fang", "axe"],
  grove: [2, "Grove seal", "heart", "moon"],
};
for (const [key, [rank, name, first, second]] of Object.entries(patterns)) {
  equipment[key] = [
    rank + 1,
    name,
    equipment[first][2] + " · " + equipment[second][2],
    equipment[first][3],
  ];
}
const doctrines = [
  [
    ["mason", "Stonecutters", "+2 stone per clear"],
    ["ore", "Prospectors", "+5 iron per boss clear"],
  ],
  [
    ["mentor", "Mentors", "+1 hero XP per clear"],
    ["trade", "Jewellers", "Rare gear costs 1 fewer crown per item"],
  ],
];
const contracts = {
  patrol: [1, "Road patrol", "Clear waves", 5, 12, 4, () => true],
  champion: [
    1,
    "Field command",
    "Clear waves with a hero",
    4,
    15,
    5,
    (fighter) => !!fighter,
  ],
  hunt: [2, "Kingslayer", "Clear boss waves", 3, 30, 10, () => wave % 5 === 0],
  siege: [
    2,
    "Against the odds",
    "Clear Hard or Nightmare waves",
    8,
    36,
    12,
    () => difficulty > 0,
  ],
};

function newWards() {
  return {
    smith: 0,
    guild: 0,
    patterns: [],
    doctrines: [null, null],
    quests: {},
  };
}
function restoreWards(data, saved) {
  const old = saved.wards;
  if (!old) return;
  const w = data.wards;
  for (const key of Object.keys(wards)) {
    if (
      Number.isInteger(old[key]) &&
      old[key] >= 0 &&
      old[key] <= wards[key][1].length
    )
      w[key] = old[key];
  }
  if (Array.isArray(old.patterns)) {
    w.patterns = Object.keys(patterns).filter(
      (key) => patterns[key][0] <= w.smith && old.patterns.includes(key),
    );
  }
  for (let i = 0; i < w.guild; i++) {
    const id = old.doctrines?.[i];
    if (doctrines[i].some(([key]) => key === id)) w.doctrines[i] = id;
  }
  for (const [key, [rank, , , goal]] of Object.entries(contracts)) {
    const n = old.quests?.[key];
    if (w.guild >= rank && Number.isInteger(n) && n >= -1 && n <= goal)
      w.quests[key] = n;
  }
}

const specialized = (id, data = kingdom) => data.wards.doctrines.includes(id);
function advanceContracts(fighter) {
  const w = kingdom.wards;
  for (const [key, [rank, , , goal, , , eligible]] of Object.entries(
    contracts,
  )) {
    const n = w.quests[key] || 0;
    if (w.guild >= rank && n >= 0 && n < goal && eligible(fighter))
      w.quests[key] = n + 1;
  }
}
function contractReady(key) {
  return kingdom.wards.quests[key] === contracts[key][3];
}
function claimContract(key) {
  if (active || !Object.hasOwn(contracts, key) || !contractReady(key))
    return false;
  const [rank, , , , stone, iron] = contracts[key];
  if (kingdom.wards.guild < rank) return false;
  kingdom.wards.quests[key] = -1;
  kingdom.stone += stone;
  kingdom.iron += iron;
  return true;
}
function canSpend(cost) {
  return (
    !active && !!cost && kingdom.stone >= cost[0] && kingdom.iron >= cost[1]
  );
}
function spendWard(cost) {
  if (!canSpend(cost)) return false;
  kingdom.stone -= cost[0];
  kingdom.iron -= cost[1];
  return true;
}
function buildWard(key) {
  if (
    !Object.hasOwn(wards, key) ||
    !spendWard(wards[key][1][kingdom.wards[key]])
  )
    return false;
  kingdom.wards[key]++;
  return true;
}
function craftRare(key) {
  const w = kingdom.wards;
  if (!Object.hasOwn(patterns, key) || w.patterns.includes(key)) return false;
  const rank = patterns[key][0];
  if (w.smith < rank || !spendWard(tuition[rank + 1])) return false;
  w.patterns.push(key);
  return true;
}
function learnDoctrine(index, key) {
  const w = kingdom.wards;
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= w.guild ||
    w.doctrines[index] ||
    !doctrines[index].some(([id]) => id === key) ||
    !spendWard(tuition[index + 1])
  )
    return false;
  w.doctrines[index] = key;
  return true;
}

const guildButton = document.createElement("button");
guildButton.id = "guilds";
guildButton.setAttribute("aria-haspopup", "dialog");
$("royalActions").append(guildButton);
function updateGuildButton() {
  const count = Object.keys(contracts).filter(contractReady).length;
  guildButton.textContent = count ? "Guilds · " + count + " ready" : "Guilds";
}
function wardCost(cost) {
  return cost[0] + " stone · " + cost[1] + " iron";
}
function renderWards(section) {
  const w = kingdom.wards;
  const body = $("catalog");
  const shop = section === "smith";
  $("hallTitle").textContent = "Outer wards";
  $("gearHero").hidden = true;
  $("wallet").textContent = $("resources").textContent;
  $("hallHelp").textContent = active
    ? "Make changes between waves."
    : shop
      ? "Craft rare designs once. Equip them in Equipment with Armory Lv 2 or 3."
      : "Quests start at the required Guildhall level. Claim each reward once.";
  body.replaceChildren();
  function heading(text) {
    const h = document.createElement("strong");
    h.className = "wardTitle";
    h.textContent = text;
    body.append(h);
  }
  function card(key, name, info, action, enabled, apply, chosen = false) {
    const b = document.createElement("button");
    b.id = "ward-" + key;
    b.textContent = name;
    if (info) {
      const detail = document.createElement("small");
      detail.textContent = info;
      b.append(detail);
    }
    const note = document.createElement("span");
    note.textContent = action;
    b.append(note);
    b.disabled = !enabled;
    if (chosen) b.setAttribute("aria-pressed", "true");
    b.onclick = () => {
      if (!$("hall").open || !apply()) return;
      saveKingdom();
      updateTreasury();
      showTown();
      renderWards(section);
      cue("build");
    };
    body.append(b);
    return b;
  }
  for (const [key, [name]] of Object.entries(wards)) {
    const tab = card(
      key,
      name,
      "",
      "Level " + w[key],
      true,
      null,
      key === section,
    );
    tab.onclick = () => renderWards(key);
  }
  const [name, costs] = wards[section];
  const cost = costs[w[section]];
  if (cost) {
    const b = card(
      "build",
      (w[section] ? "Upgrade " : "Build ") + name,
      "",
      wardCost(cost),
      canSpend(cost),
      () => buildWard(section),
    );
    b.className = "primary";
  }
  if (shop) {
    heading("Rare weapons and charms");
    for (const [key, [rank]] of Object.entries(patterns)) {
      const [, name, info] = equipment[key],
        owned = w.patterns.includes(key),
        cost = tuition[rank + 1];
      card(
        key,
        name,
        info,
        owned
          ? "✓ Crafted"
          : w.smith < rank
            ? "Blacksmith Lv " + rank
            : wardCost(cost),
        !owned && w.smith >= rank && canSpend(cost),
        () => craftRare(key),
        owned,
      );
    }
    return;
  }
  heading("Quests");
  for (const [key, [rank, name, task, goal, stone, iron]] of Object.entries(
    contracts,
  )) {
    const n = w.quests[key] || 0,
      done = n === -1;
    const status =
      w.guild < rank
        ? "Guildhall Lv " + rank
        : done
          ? "✓ Claimed"
          : contractReady(key)
            ? "Claim reward"
            : n + " / " + goal;
    card(
      key,
      name,
      task + " · +" + stone + " stone · +" + iron + " iron",
      status,
      !active && contractReady(key),
      () => claimContract(key),
      done,
    );
  }
  doctrines.forEach((options, i) => {
    heading("Research " + (i + 1) + " · Choose one permanently");
    for (const [key, name, info] of options) {
      const current = w.doctrines[i],
        cost = tuition[i + 1];
      card(
        key,
        name,
        info,
        current === key
          ? "✓ Learned"
          : current
            ? "Other path chosen"
            : w.guild <= i
              ? "Guildhall Lv " + (i + 1)
              : wardCost(cost),
        !current && w.guild > i && canSpend(cost),
        () =>
          confirm(
            "Permanently choose " + name + " for " + wardCost(cost) + "?",
          ) && learnDoctrine(i, key),
        current === key,
      );
    }
  });
}
guildButton.onclick = () => {
  renderWards(Object.keys(contracts).some(contractReady) ? "guild" : "smith");
  $("hall").showModal();
  $("hallScroll").scrollTop = 0;
};
