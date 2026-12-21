"use strict";

// Campaign stars earned before this release also count toward the treasury.
const kingdomKey = "htc-kingdom-v1";
const buildings = {
  mine: ["Mine", (n) => "+" + n + " stone per wave"],
  forge: ["Forge", (n) => "+" + 4 * n + "% tower damage"],
  academy: ["Academy", (n) => "Meteor cooldown −" + n + "s"],
  barracks: [
    "Barracks",
    (n) =>
      "+" +
      2 * n +
      " repair · " +
      soldierCount(n) +
      " guards · +" +
      5 * n +
      " HP each",
  ],
  library: ["Library", (n) => 2 * n + " studies available"],
  armory: ["Armory", (n) => 2 * n + " gear designs available"],
};
const construction = [
  [6, 2],
  [20, 7],
  [42, 14],
  [78, 26],
];
const starCount = () => maps.reduce((sum, m) => sum + m.stars, 0);
function newKingdom() {
  return {
    talents: [0, 0, 0],
    awards: {},
    crowns: [],
    stone: 6,
    iron: 2,
    stars: 0,
    levels: {
      mine: 0,
      forge: 0,
      academy: 0,
      barracks: 0,
      library: 0,
      armory: 0,
    },
    wards: newWards(),
    research: [],
    gear: heroes.map(() => ({ weapon: null, charm: null })),
    training: heroes.map(() => ({ xp: 0, ward: false, path: 1 })),
  };
}
let persistent = true;
function readKingdom() {
  const data = newKingdom();
  try {
    const saved = JSON.parse(localStorage.getItem(kingdomKey));
    if (!saved) return data;
    const valid = (n, max = 1000000) =>
      Number.isSafeInteger(n) && n >= 0 && n <= max;
    for (const key of ["stone", "iron", "stars"])
      if (valid(saved[key])) data[key] = saved[key];
    if (Array.isArray(saved.crowns)) {
      for (const map of maps)
        for (let i = 0; i < modes.length; i++)
          if (saved.crowns.includes(trialKey(map, i)))
            data.crowns.push(trialKey(map, i));
    }
    let budget = capacity(data.stars);
    for (let i = 0; i < 3; i++) {
      const rank = saved.talents?.[i];
      if (valid(rank, Math.min(budget, 3))) {
        data.talents[i] = rank;
        budget -= rank;
      }
    }
    for (const key in trophies)
      if ([1, 2].includes(saved.awards?.[key]))
        data.awards[key] = saved.awards[key];
    for (const key in buildings) {
      const level = saved.levels?.[key];
      if (valid(level, construction.length)) data.levels[key] = level;
    }
    restoreWards(data, saved);
    restoreRealm(data, saved);
    data.training.forEach((entry, i) => {
      const skill = saved.training?.[i];
      if (valid(skill?.xp, 8)) entry.xp = skill.xp;
      entry.ward = skill?.ward === true;
      entry.path = skill?.path === 2 ? 2 : 1;
    });
  } catch {
    persistent = false;
  }
  return data;
}
let kingdom = readKingdom();
function saveKingdom() {
  try {
    localStorage.setItem(kingdomKey, JSON.stringify(kingdom));
    persistent = true;
  } catch {
    persistent = false;
  }
  $("storageWarning").hidden = persistent;
}
function creditStars() {
  const count = starCount(),
    newStars = Math.max(0, count - kingdom.stars);
  kingdom.stars += newStars;
  kingdom.stone += newStars * 3;
  kingdom.iron += newStars;
  return newStars;
}
creditStars();
saveKingdom();

const trainingFor = (item) => kingdom.training[heroes.indexOf(item)];
const rankOf = (skill) => (skill.xp >= 8 ? 2 : skill.xp >= 3 ? 1 : 0);
function mastery(item) {
  const skill = trainingFor(item);
  return skill.ward ? 0 : rankOf(skill);
}
function stoneIncome() {
  return (
    3 +
    kingdom.levels.mine +
    Number(studied("quarry")) +
    (specialized("mason") ? 2 : 0)
  );
}
function bossIncome() {
  return 2 + Number(studied("smelting")) + (specialized("ore") ? 5 : 0);
}
function collectResources(fighter) {
  advanceContracts(fighter);
  const stars = creditStars();
  const stone = stoneIncome();
  const iron = 1 + difficulty + (wave % 5 === 0 ? bossIncome() : 0);
  kingdom.stone += stone;
  kingdom.iron += iron;
  const gains = [
    "+" + (stone + 3 * stars) + " stone",
    "+" + (iron + stars) + " iron",
  ];
  if (fighter) {
    const skill = trainingFor(fighter);
    if (skill.xp < 8) {
      const rank = rankOf(skill);
      const gain = Math.min(8 - skill.xp, specialized("mentor") ? 2 : 1);
      skill.xp += gain;
      gains.push(
        fighter.name +
          (rankOf(skill) > rank ? " leveled up!" : " +" + gain + " XP"),
      );
    }
  }
  $("spoils").textContent = gains.slice(0, 2).join(" · ");
  const xp = document.createElement("small");
  xp.textContent = (gains[2] || "Kingdom") + " ›";
  $("spoils").append(xp);
  saveKingdom();
  updateTreasury();
}
function updateTreasury() {
  $("kingdomButton").textContent =
    "Kingdom · " + kingdom.stone + " stone · " + kingdom.iron + " iron";
}
let district = "mine";
function showTown() {
  updateGuildButton();
  const level = kingdom.levels[district];
  const [name, effect] = buildings[district];
  const cost = construction[level];
  $("study").textContent = "Research · " + kingdom.research.length + "/8";
  $("outfit").textContent = "Equipment · ♛ " + freeCrowns();
  $("resources").textContent =
    kingdom.stone + " stone   ·   " + kingdom.iron + " iron";
  for (const button of $("districts").children) {
    const key = button.dataset.key;
    const tier = kingdom.levels[key];
    button.setAttribute("aria-pressed", key === district);
    button.querySelector("span").textContent =
      buildings[key][0] + " · " + (tier ? "★".repeat(tier) : "Build");
  }
  $("districtName").textContent =
    name + " · " + (level ? "Level " + level : "Unbuilt");
  $("districtDetail").textContent = level ? effect(level) : "No bonus yet";
  $("districtNext").textContent = cost
    ? "Next · " + effect(level + 1)
    : "Fully upgraded";
  const buy = $("construct");
  buy.disabled =
    active || !cost || kingdom.stone < cost[0] || kingdom.iron < cost[1];
  buy.textContent = active
    ? "Build between waves"
    : !cost
      ? "Max level"
      : (level ? "Upgrade" : "Build") +
        " · " +
        cost[0] +
        " stone · " +
        cost[1] +
        " iron";
  $("income").textContent =
    "Each clear earns " +
    stoneIncome() +
    " stone and " +
    (1 + difficulty) +
    " iron. Boss waves add " +
    bossIncome() +
    " iron. Each new star adds 3 stone and 1 iron.";
}
for (const key in buildings) {
  const b = document.createElement("button");
  b.dataset.key = key;
  b.append(document.createElement("span"));
  b.onclick = () => {
    district = key;
    showTown();
  };
  $("districts").append(b);
}
$("construct").onclick = () => {
  if (active || !$("kingdom").open) return;
  const cost = construction[kingdom.levels[district]];
  if (!cost || kingdom.stone < cost[0] || kingdom.iron < cost[1]) return;
  kingdom.stone -= cost[0];
  kingdom.iron -= cost[1];
  kingdom.levels[district]++;
  saveKingdom();
  updateTreasury();
  showTown();
  cue("build");
};
$("kingdomButton").onclick = $("spoils").onclick = () => {
  showTown();
  $("kingdom").showModal();
};
$("leaveTown").onclick = () => $("kingdom").close();
updateTreasury();

function showTraining() {
  $("training").replaceChildren();
  if (!hero) return;
  const skill = trainingFor(hero),
    rank = rankOf(skill);
  const title = document.createElement("strong");
  title.textContent =
    hero.name + " · Level " + (rank + 1) + " · " + skill.xp + "/8 XP";
  const status = document.createElement("small");
  status.textContent =
    rank === 2
      ? "Mastered. Change both talents freely between waves."
      : "Clear waves with " +
        hero.name +
        " for +" +
        (specialized("mentor") ? 2 : 1) +
        " XP. Next level at " +
        (rank ? 8 : 3) +
        " XP.";
  const kit = kits[heroes.indexOf(hero)];
  const basics = document.createElement("small");
  basics.textContent =
    kit.role +
    " · " +
    Math.round(championPower(kit) * 10) / 10 +
    " DMG every " +
    Number(championDelay(kit).toFixed(2)) +
    "s · " +
    championRange(kit) +
    " range · " +
    kit.passive;
  const cast = document.createElement("small");
  cast.textContent = hero.skill + " · Once per wave. " + hero.detail;
  $("training").append(title, basics, cast, status);
  const loadout = Object.values(kingdom.gear[heroes.indexOf(hero)]).filter(
    Boolean,
  );
  for (const key of loadout) {
    const note = document.createElement("small");
    note.textContent = equipment[key][1] + " · " + equipment[key][2];
    $("training").append(note);
  }
  function branch(heading, labels, ready, selected, apply) {
    const text = document.createElement("small");
    text.textContent = heading;
    const group = document.createElement("div");
    group.className = "warGroup";
    labels.forEach(([name, info], i) => {
      const b = document.createElement("button");
      b.textContent = name;
      const note = document.createElement("small");
      note.textContent = info;
      b.append(note);
      b.disabled = !ready || active;
      b.setAttribute("aria-pressed", ready && selected === i);
      b.onclick = () => {
        if (!ready || active) return;
        apply(i);
        saveKingdom();
        showTraining();
      };
      group.append(b);
    });
    $("training").append(text, group);
  }
  const n = rank || 1;
  branch(
    "Skill · 3 XP",
    [
      ["Focus", hero.bonus(n)],
      ["Guardian", "Repair " + 6 * n + " HP on cast"],
    ],
    rank > 0,
    Number(skill.ward),
    (i) => (skill.ward = !!i),
  );
  branch(
    "Attack · 8 XP",
    kit.paths,
    rank === 2,
    skill.path - 1,
    (i) => (skill.path = i + 1),
  );
}
