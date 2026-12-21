"use strict";

// Every legendary tower keeps its chosen rune and gains a second, fixed one.
const legends = {
  arrow: ["Dawnwatch", runes.ballista[0]],
  cannon: ["Ash Citadel", runes.storm[1]],
  frost: ["Winterkeep", runes.arrow[0]],
  ballista: ["Wyrmspire", runes.arrow[1]],
  storm: ["Tempest", runes.ballista[1]],
  alchemist: ["Plagueforge", runes.cannon[0]],
  necromancer: ["Soul Gate", runes.storm[1]],
  druid: ["Elder Grove", runes.arrow[1]],
  shrine: ["Sun Temple", runes.ballista[1]],
};
const treasures = {
  lens: ["Hawk Eye", "All towers gain 14 range."],
  hourglass: ["Sandglass", "Meteor recharges 3 seconds sooner."],
  hammer: ["Giantbane", "Towers deal 25% more damage to elites and bosses."],
  seed: ["Heartwood", "Repair 6 extra HP after each wave."],
  crest: ["War Crest", "All towers attack 9% faster."],
  purse: ["Royal Mint", "Gain 40 extra gold after each wave."],
};
let loot = new Set(),
  drop = null;
function lootBoss() {
  const remaining = Object.keys(treasures).filter((id) => !loot.has(id));
  if (!remaining.length) {
    gold += 100;
    drop = "gold";
    return;
  }
  drop = remaining[Math.floor(Math.random() * remaining.length)];
  loot.add(drop);
}
function showDrop() {
  const b = $("drop");
  b.hidden = !drop;
  if (!drop) return;
  b.textContent =
    drop === "gold"
      ? "Treasury complete · +100 gold"
      : "✦ " + treasures[drop].join(" · ");
}
const elites = {
  swift: ["Swift", "30% faster", "#74f1e0"],
  armored: ["Armored", "Double health", "#ffca60"],
  warded: ["Warded", "Ignores slows and roots", "#de9aff"],
};
function eliteAt(level, i) {
  if (level < 3 || !(i === 14 || (level >= 7 && i === 33))) return null;
  return Object.keys(elites)[
    (level + maps.indexOf(field) + (i === 33 ? 1 : 0)) % 3
  ];
}
function eliteIntel(list) {
  for (const i of [14, 33]) {
    const key = eliteAt(wave, i);
    if (!key) continue;
    const [name, detail, color] = elites[key],
      row = document.createElement("div");
    row.style.color = color;
    row.textContent = "◆ " + name + " elite · " + detail + " · +8 gold";
    list.append(row);
  }
}
function clearSite(s) {
  if (pendingLevel?.site === s) pendingLevel = null;
  Object.assign(s, {
    type: null,
    path: 0,
    rune: 0,
    charge: 0,
    level: 0,
    spent: 0,
    log: null,
    cd: 0,
    kick: 0,
    angle: 0,
    echo: null,
    aim: "auto",
  });
}
const fusionCost = 90;
function eligible(host, donor) {
  return (
    !active &&
    !ended &&
    host.level >= 3 &&
    !host.echo &&
    donor.level >= 2 &&
    !donor.echo &&
    host.type !== donor.type
  );
}
function fuse(host, donor) {
  if (!eligible(host, donor) || gold < fusionCost) return false;
  gold -= fusionCost;
  host.spent += donor.spent + fusionCost;
  host.echo = {
    ...donor,
    aim: host.aim,
    x: host.x,
    y: host.y,
    log: host.log,
    cd: 0,
  };
  host.log.partner = donor.type;
  if (host.level === 8 || donor.level === 8) award("arsenal");
  clearSite(donor);
  cue("evolve");
  effect("upgrade", host.x, host.y, 40, brass, 0.84);
  updateHUD();
  return true;
}
function fusionPanel(s) {
  const button = $("fusion");
  button.hidden = active || s.level < 3 || !!s.echo;
  button.onclick = () => {
    const list = $("partners");
    list.replaceChildren();
    const choices = slots.filter((d) => eligible(s, d));
    if (!choices.length)
      list.textContent =
        "Build a different tower and upgrade it to level 2 first.";
    let selected = null;
    const confirm = $("confirmFusion");
    confirm.disabled = true;
    confirm.textContent =
      gold < fusionCost
        ? "Need " + (fusionCost - gold) + " more gold"
        : "Choose a partner";
    for (const d of choices) {
      const b = document.createElement("button");
      b.append(
        portrait(d.type, d.level, d.path, d.rune),
        label(d.log) +
          " · L" +
          d.level +
          (d.path ? " · " + types[d.type].name : ""),
      );
      b.onclick = () => {
        selected = d;
        for (const item of list.children)
          item.setAttribute("aria-pressed", item === b);
        if (gold >= fusionCost) {
          confirm.disabled = false;
          confirm.textContent =
            "Merge #" + d.log.site + " into #" + s.log.site + " · 90 gold";
        }
      };
      list.append(b);
    }
    confirm.onclick = () => {
      if (!selected || !$("forge").open || !fuse(s, selected)) return;
      $("forge").close();
      $("workshop").close();
      toast("Fusion · " + types[s.type].name + " + " + types[s.echo.type].name);
    };
    $("forge").showModal();
  };
}
$("cancelFusion").onclick = () => $("forge").close();

function enemyIcon(kind, realm) {
  const img = document.createElement("canvas");
  img.width = img.height = 108;
  const boss = realm !== undefined;
  const ctx = img.getContext("2d");
  const row = boss ? realm : unitRow(kind);
  ctx.drawImage(
    boss ? dusk.rulers : unitSheet(kind),
    24,
    row * 128 + 8,
    80,
    80,
    0,
    0,
    108,
    108,
  );
  return img;
}
function openBook(tab) {
  const list = $("entries");
  list.replaceChildren();
  for (const b of $("topics").children)
    b.setAttribute("aria-pressed", b.dataset.topic === tab);
  function entry(title, detail, img) {
    const row = document.createElement("article"),
      name = document.createElement("b"),
      body = document.createElement("span");
    name.textContent = title;
    body.textContent = detail;
    if (img) row.append(img);
    row.append(name, body);
    list.append(row);
  }
  if (tab === "towers") {
    for (const type of [...towerRows, ...orderRows]) {
      const t = types[type],
        [name, rune] = legends[type];
      entry(
        t.name + " · " + t.cost + "g",
        t.hint +
          " · " +
          paths[type].map((p) => p[0]).join(" / ") +
          " · L8 " +
          name +
          " adds " +
          rune[0] +
          ". " +
          rune[1],
        portrait(type, 8),
      );
    }
  } else if (tab === "foes") {
    for (const [name, detail] of Object.values(elites))
      entry("◆ " + name + " elite", detail + ". Kill for +8 gold.");
    for (const [key, line] of Object.entries(intel)) {
      const [title, detail] = line.split(" · ");
      entry(
        title,
        detail + " Gate hit " + units[key].hit + ".",
        enemyIcon(key),
      );
    }
    for (const [i, [name, ability]] of kings.entries())
      entry(
        name + " · " + maps[i].name,
        ability +
          " Interrupt with Meteor. Phase II · " +
          surgeFor(i).join(" · ") +
          " Tap Break seal to counter.",
        enemyIcon("boss", rulerRow(i)),
      );
  } else if (tab === "artifacts") {
    entry(
      "Boss spoils",
      "Defeat a boss for a random new artifact. Bonuses last until the run ends. Collect all six for 100 gold per further boss.",
    );
    for (const [id, [name, detail]] of Object.entries(treasures))
      entry((loot.has(id) ? "✦ Equipped · " : "◇ ") + name, detail);
  } else {
    entry(
      "Fusion · 90 gold",
      "Between waves, tap a level 3+ tower and fuse a different level 2+ tower into it. Both attack from one site. The second tower keeps its upgrades but can no longer level up.",
    );
    entry(
      "Legendary · 480 gold",
      "Upgrade a level 7 tower once more. Every second shot triggers both the chosen rune and a legendary rune.",
    );
    entry(
      "Ignite",
      "Combine Alchemist or Toxic Gas with Inferno, Meteor, Wildfire, Sunfire or Skyfire to ignite gas for splash damage.",
    );
    entry("Shock", "Storm deals 20% extra damage to chilled targets.");
    entry(
      "Shatter",
      "Each Shatter card adds 50% damage to arrows and cannonballs against chilled targets.",
    );
    entry(
      "Expose",
      "Holy Shrine marks enemies for increased damage. Focus other towers on the same lane.",
    );
  }
  list.scrollTop = 0;
}
for (const b of $("topics").children)
  b.onclick = () => openBook(b.dataset.topic);
$("bookButton").onclick = () => {
  openBook("foes");
  $("book").showModal();
};
$("closeBook").onclick = () => $("book").close();
