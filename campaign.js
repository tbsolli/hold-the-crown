"use strict";

const milestone = 5;
const heroes = [
  {
    name: "Rowan",
    skill: "Rally",
    bonus: (n) => "Rally +" + n + "s",
    color: "#f8ce76",
    detail: "All towers fire twice as fast for 5 seconds.",
    cast() {
      rally = 5 + mastery(this);
      for (const tower of slots)
        if (tower.type) ring(tower.x, tower.y, this.color, 28);
    },
  },
  {
    name: "Eira",
    skill: "Blizzard",
    bonus: (n) => "Blizzard +" + n + "s",
    color: "#a9efff",
    detail: "Chill every enemy on the field for 6 seconds, disabling shields.",
    cast() {
      for (const e of enemies) {
        e.slow = Math.max(e.slow, 6 + mastery(this));
        burst(e.x, e.y, this.color, 3);
      }
    },
  },
  {
    name: "Kael",
    skill: "Wildfire",
    bonus: (n) => "Wildfire " + (30 + 5 * n) + "% of current HP",
    color: "#ff9977",
    detail: "Burn every enemy on the field for 30% of its remaining health.",
    cast() {
      for (const e of enemies) {
        ignite(e);
        championStrike(
          e,
          Math.ceil((e.hp * (30 + 5 * mastery(this))) / 100),
          false,
        );
      }
    },
  },
  ...recruits,
];
let hero,
  spent = false,
  rally = 0;
function available(map) {
  const i = maps.indexOf(map);
  return routeOpen(i);
}
// Earlier versions only stored an overall record, never a battlefield record.
for (const map of maps) {
  map.best = 0;
  if (!available(map)) continue;
  try {
    const saved = Number(localStorage.getItem("htc-wave-" + map.name));
    if (Number.isSafeInteger(saved) && saved > 0) map.best = saved;
  } catch {}
}
if (!available(field)) field = maps[0];
function recordKey(map, mode) {
  return "htc-wave-" + map.name + (mode ? "-" + mode : "");
}
for (const map of maps) {
  map.records = [map.best, 0, 0];
  for (let mode = 1; mode < 3 && map.records[mode - 1] >= milestone; mode++) {
    try {
      const best = Number(localStorage.getItem(recordKey(map, mode)));
      if (Number.isSafeInteger(best) && best > 0) map.records[mode] = best;
    } catch {}
  }
  map.stars = map.records.filter((v) => v >= milestone).length;
}
try {
  const saved = Number(localStorage.getItem("htc-mode"));
  if (modes[saved] && saved <= field.stars) difficulty = saved;
} catch {}

function earned(item) {
  return maps[heroes.indexOf(item)].best >= milestone;
}
hero = heroes.find(earned);
try {
  const saved = localStorage.getItem("htc-hero");
  hero = heroes.find((h) => h.name === saved && earned(h)) || hero;
} catch {}
function equip(item) {
  if (!earned(item) || active) return;
  hero = item;
  try {
    localStorage.setItem("htc-hero", item.name);
  } catch {}
  updateCampaign();
}
function recordClear() {
  const i = maps.indexOf(field),
    prior = difficulty ? field.records[difficulty] : field.best;
  if (wave > prior) {
    field.records[difficulty] = wave;
    if (!difficulty) field.best = wave;
    try {
      localStorage.setItem(recordKey(field, difficulty), wave);
    } catch {}
  }
  if (wave !== milestone) return "";
  const won = prior < milestone;
  field.stars = Math.max(field.stars, difficulty + 1);
  if (won && !difficulty && heroes[i]) equip(heroes[i]);
  const next = nextField();
  const award = !won
    ? ""
    : difficulty
      ? "New star! "
      : i >= 10
        ? "New star! "
        : rewards[i] + " unlocked! ";
  return (
    "★ " +
    field.name +
    " cleared! " +
    award +
    (won && !difficulty && heroes[i]
      ? "Tap open ground to move " + heroes[i].name + ". "
      : "") +
    (i === 10
      ? "Choose Rosewater or Saltmarsh in Maps."
      : next
        ? next.name + " available."
        : "Campaign complete!")
  );
}
function updateCampaign() {
  const i = maps.indexOf(field);
  const goal =
    modes[difficulty] +
    " · " +
    field.stars +
    "/3 ★ · " +
    (wave > milestone
      ? "Endless"
      : field.best < milestone
        ? field.best + "/5 → " + (i >= 10 ? "★" : maps[i + 1]?.name || "Crown")
        : "Best " + field.records[difficulty]);
  $("mapButton").textContent = "Maps · " + field.name + " ▾";
  const progress = document.createElement("small");
  progress.textContent = goal;
  $("mapButton").append(progress);
  $("heroPicker").textContent = hero
    ? "Heroes · " + hero.name + " equipped"
    : "Heroes · Clear wave 5";
}
function updateSkill() {
  const show = !!hero && active;
  $("skill").hidden = !show;
  if (!show) return;
  $("skill").textContent =
    hero.skill +
    (spent
      ? hero === heroes[0] && rally > 0
        ? " · " + Math.ceil(rally) + "s"
        : " · Used"
      : " ✦");
  $("skill").style.color = hero.color;
  $("skill").disabled = paused || spent || !enemies.some((e) => !e.dead);
}
$("skill").onclick = () => {
  if (!active || paused || spent || !hero || !enemies.some((e) => !e.dead))
    return;
  spent = true;
  hero.cast();
  if (wears("heart")) hp = Math.min(100, hp + 4);
  const talent = trainingFor(hero);
  if (talent.ward) hp = Math.min(100, hp + 6 * rankOf(talent));
  ring(champion.x, champion.y, hero.color, 90);
  cue("hero");
  toast(hero.name + " · " + hero.skill);
  updateHUD();
};
function drawRoster() {
  $("roster").replaceChildren();
  for (const [i, item] of heroes.entries()) {
    const button = document.createElement("button");
    button.disabled = !earned(item);
    button.setAttribute("aria-pressed", hero === item);
    const icon = document.createElement("canvas");
    icon.width = 96;
    icon.height = 96;
    icon
      .getContext("2d")
      .drawImage(dusk.champions, 16, i * 128 + 12, 96, 96, 0, 0, 96, 96);
    const name = document.createElement("b");
    name.textContent = item.name + (item === hero ? " ✓" : "");
    button.append(icon, name);
    const detail = document.createElement("small");
    detail.textContent = button.disabled
      ? maps[i].name + " · W5"
      : kits[i].role;
    button.append(detail);
    button.onclick = () => {
      equip(item);
      drawRoster();
    };
    $("roster").append(button);
  }
  showTraining();
}
$("heroPicker").onclick = () => {
  drawRoster();
  $("heroes").showModal();
};
$("closeHeroes").onclick = () => $("heroes").close();
