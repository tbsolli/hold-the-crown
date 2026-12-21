"use strict";

const studies = {
  quarry: [1, "Quarrying", "+1 stone per clear"],
  shields: [1, "Shield wall", "+10% guard health"],
  smelting: [2, "Smelting", "+1 iron per boss wave"],
  pikes: [2, "Steel pikes", "+2 guard damage"],
  masonry: [3, "Masonry", "+1 repair per clear"],
  embers: [3, "Astronomy", "+10% Meteor damage"],
  blast: [4, "Crater", "+10 Meteor radius"],
  hunt: [4, "Royal hunt", "+10% tower impact vs elites"],
};
const tuition = [
  [9, 3],
  [18, 6],
  [30, 10],
  [45, 15],
];
const equipment = {
  blade: [1, "Dawnblade", "+12% attack damage", "weapon"],
  boots: [1, "Windstep", "+35% move speed", "charm"],
  bow: [2, "Yew bow", "+20 attack range", "weapon"],
  lens: [2, "Sun lens", "+45 Shade reveal range", "charm"],
  fang: [3, "Twin fangs", "+20% attack speed", "weapon"],
  heart: [3, "Oak heart", "+4 gate HP on skill cast", "charm"],
  axe: [4, "Kingsbane", "+60% vs elites and bosses", "weapon"],
  moon: [4, "Moonstone", "+25% vs slowed or blocked foes", "charm"],
};
const studied = (key) => kingdom.research.includes(key);
function wears(key) {
  if (!hero) return false;
  const item = kingdom.gear[heroes.indexOf(hero)][equipment[key][3]];
  const pair = patterns[item];
  return item === key || (!!pair && (pair[2] === key || pair[3] === key));
}
function price(key, data = kingdom) {
  const base = equipment[key]?.[0] || 0;
  return patterns[key] && specialized("trade", data) ? base - 1 : base;
}
function gearUnlocked(key, data = kingdom) {
  return (
    Object.hasOwn(equipment, key) &&
    equipment[key][0] <= data.levels.armory &&
    (!patterns[key] || data.wards.patterns.includes(key))
  );
}
function freeCrowns(data = kingdom) {
  return data.gear.reduce(
    (n, g) => n - price(g.weapon, data) - price(g.charm, data),
    data.crowns.length,
  );
}
function restoreRealm(data, saved) {
  for (const [key, [tier]] of Object.entries(studies)) {
    if (
      tier <= data.levels.library &&
      Array.isArray(saved.research) &&
      saved.research.includes(key)
    )
      data.research.push(key);
  }
  data.gear.forEach((g, i) => {
    for (const slot of ["weapon", "charm"]) {
      const key = saved.gear?.[i]?.[slot];
      if (
        typeof key === "string" &&
        equipment[key]?.[3] === slot &&
        gearUnlocked(key, data) &&
        price(key, data) <= freeCrowns(data)
      )
        g[slot] = key;
    }
  });
}
function research(key) {
  if (active || !Object.hasOwn(studies, key) || studied(key)) return false;
  const tier = studies[key][0];
  const [stone, iron] = tuition[tier - 1];
  if (
    kingdom.levels.library < tier ||
    kingdom.stone < stone ||
    kingdom.iron < iron
  )
    return false;
  kingdom.stone -= stone;
  kingdom.iron -= iron;
  kingdom.research.push(key);
  return true;
}
function canFit(i, key) {
  if (
    active ||
    !heroes[i] ||
    !earned(heroes[i]) ||
    !Object.hasOwn(equipment, key)
  )
    return false;
  const slot = equipment[key][3];
  return (
    gearUnlocked(key) &&
    price(key) <= freeCrowns() + price(kingdom.gear[i][slot])
  );
}
function fit(i, key) {
  if (!canFit(i, key)) return false;
  const slot = equipment[key][3],
    g = kingdom.gear[i];
  g[slot] = g[slot] === key ? null : key;
  return true;
}

function renderHall() {
  const gear = $("gearHero"),
    outfitting = !gear.hidden;
  const section = outfitting ? "armory" : "library";
  const level = kingdom.levels[section];
  const i = Number(gear.value);
  const guide = outfitting
    ? "Earn crowns in wave 4 Crown Trials. Tap equipped gear to refund it."
    : "Studies apply permanently to every map.";
  $("wallet").textContent = outfitting
    ? freeCrowns() + " / " + kingdom.crowns.length + " crowns free"
    : $("resources").textContent;
  $("hallHelp").textContent = active
    ? "Make changes between waves."
    : !level
      ? "Build the " + buildings[section][0] + " in town to begin."
      : outfitting && gear.disabled
        ? "Clear wave 5 in Kingswood to unlock Rowan."
        : guide;
  const catalog = $("catalog");
  catalog.replaceChildren();
  if (outfitting) {
    for (const title of ["Weapon", "Charm"]) {
      const h = document.createElement("strong");
      h.textContent = title;
      catalog.append(h);
    }
  }
  for (const [key, [tier, name, info, slot]] of Object.entries(
    outfitting ? equipment : studies,
  )) {
    const rare = outfitting && !!patterns[key];
    if (rare && !kingdom.wards.patterns.length) continue;
    const button = document.createElement("button");
    if (rare) button.classList.add("rare");
    button.id = "item-" + key;
    const learned = outfitting ? kingdom.gear[i]?.[slot] === key : studied(key);
    const [stone, iron] = tuition[tier - 1];
    const cost = outfitting
      ? price(key) + (price(key) === 1 ? " crown" : " crowns")
      : stone + " stone · " + iron + " iron";
    button.disabled = outfitting
      ? gear.disabled || !canFit(i, key)
      : active ||
        learned ||
        tier > level ||
        stone > kingdom.stone ||
        iron > kingdom.iron;
    button.setAttribute("aria-pressed", learned);
    button.textContent = (rare ? "✦ " : "") + name;
    const detail = document.createElement("small"),
      action = document.createElement("span");
    detail.textContent = info;
    action.textContent = learned
      ? outfitting
        ? "Remove · +" + cost
        : "✓ Learned"
      : rare && !kingdom.wards.patterns.includes(key)
        ? "Craft in Guilds"
        : tier > level
          ? buildings[section][0] + " Lv " + tier
          : cost;
    button.append(detail, action);
    button.onclick = () => {
      if (!$("hall").open || !(outfitting ? fit(i, key) : research(key)))
        return;
      saveKingdom();
      updateTreasury();
      showTown();
      renderHall();
      cue("build");
    };
    catalog.append(button);
  }
}
function openHall(outfitting) {
  district = outfitting ? "armory" : "library";
  showTown();
  $("hallTitle").textContent =
    buildings[district][0] + " · Lv " + kingdom.levels[district];
  const gear = $("gearHero");
  gear.hidden = !outfitting;
  gear.replaceChildren();
  heroes.forEach((h, i) => {
    if (earned(h))
      gear.add(
        new Option(
          h.name + (h === hero ? " · Active" : ""),
          i,
          false,
          h === hero,
        ),
      );
  });
  gear.disabled = !gear.options.length;
  if (gear.disabled) gear.add(new Option("No heroes unlocked", -1));
  renderHall();
  $("hall").showModal();
  $("hallScroll").scrollTop = 0;
}
$("study").onclick = () => openHall(false);
$("outfit").onclick = () => openHall(true);
$("gearHero").onchange = renderHall;
$("exitHall").onclick = () => $("hall").close();
