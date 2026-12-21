"use strict";

// All prerequisites precede their destinations so legacy saves can still load
// in one forward pass. Either side of the first fork reaches Glasspeak.
const routes = [
  [9],
  [10],
  [10],
  [11, 12],
  [11, 12],
  [13],
  [13, 14],
  [15],
  [17],
  [18],
];
const hiddenPass = (i) => i === 14 || i === 16;
function routeOpen(i) {
  if (i === 0) return true;
  if (i < 10) return i > 0 && maps[i - 1].best >= milestone;
  const clear = (j) => maps[j].best >= milestone;
  return hiddenPass(i)
    ? routes[i - 10].every(clear)
    : routes[i - 10].some(clear);
}
function destinations(i) {
  if (i < 10) return [maps[i + 1]];
  return routes.flatMap((parents, j) =>
    parents.includes(i) && available(maps[j + 10]) ? [maps[j + 10]] : [],
  );
}
function nextField() {
  const i = maps.indexOf(field);
  const choices = destinations(i);
  if (i === 19) return;
  return (
    choices.find((map) => map.best < milestone) ||
    choices[0] ||
    (i === 16 ? maps[15] : i === 14 ? maps[13] : null)
  );
}
function routeTip(i) {
  if (i < 10) return "";
  if (!available(maps[i]))
    return (
      "Clear " +
      routes[i - 10]
        .map((n) => maps[n].name)
        .join(hiddenPass(i) ? " and " : " or ") +
      " on Normal to enter."
    );
  if (i === 19) return "Defeat the Eclipse Sovereign to finish Conquest.";
  if (i === 10) return "Choose Rosewater or Saltmarsh. Both lead to Glasspeak.";
  if (i <= 13 && !available(maps[14]))
    return "Clear both Rosewater and Saltmarsh to reveal a hidden vault.";
  if (i <= 15 && !available(maps[16]))
    return "Clear Glasspeak and Ember Vault to reveal a hidden hollow.";
  return hiddenPass(i) ? "Secret territory discovered." : "";
}
const conquestTrials = [
  [
    "Sun guard",
    ["guard", "shade", "brute", "runner"],
    "Block the Shades before they slip past.",
  ],
  [
    "Petal storm",
    ["healer", "runner", "knight", "swarm"],
    "Focus the healers first.",
  ],
  [
    "Tidebreak",
    ["aegis", "sapper", "troll", "raider"],
    "Strip shields with archers.",
  ],
  [
    "Glass knives",
    ["rift", "runner", "guard", "knight"],
    "Chill the Riftwalkers before they jump.",
  ],
  [
    "Vault wardens",
    ["ironclad", "aegis", "troll", "sapper"],
    "Cannons bypass Ironclad armor.",
  ],
  [
    "Emerald march",
    ["troll", "necro", "brute", "shade"],
    "Use support targeting against necromancers.",
  ],
  [
    "Starless",
    ["shade", "rift", "healer", "shade"],
    "Move your hero close to the crossing.",
  ],
  [
    "Red dust",
    ["siege", "guard", "sapper", "runner"],
    "Slow the rams near the bends.",
  ],
  [
    "Rimebound",
    ["aegis", "knight", "healer", "ironclad"],
    "Combine archers and cannons.",
  ],
  [
    "Total eclipse",
    ["rift", "necro", "siege", "aegis"],
    "Save Meteor for the marked column.",
  ],
];
const rulerOrder = [3, 6, 0, 1, 5, 4, 7, 2, 8, 9];
const rulerRow = (i = maps.indexOf(field)) => (i < 10 ? i : rulerOrder[i - 10]);
const sovereigns = [
  "Sun Marshal",
  "Rose Matriarch",
  "Tidebreaker",
  "Glass Empress",
  "Vault Keeper",
  "Jade Colossus",
  "Star Seer",
  "Copper Tyrant",
  "Winter Sentinel",
  "Eclipse Sovereign",
];
// An event fires once as the assault arrives. Its effect is visible before
// deployment so casting a skill early can make room for the recharge.
const omens = [
  [
    "Beacon",
    "All towers fire twice as fast for 2s",
    () => {
      rally = Math.max(rally, 2);
    },
  ],
  [
    "Relief convoy",
    "Repair 6 gate HP",
    () => {
      hp = Math.min(100, hp + 6);
    },
  ],
  [
    "Astral tide",
    "Meteor recharges by 8s",
    () => {
      cooldown = Math.max(0, cooldown - 8);
    },
  ],
  [
    "Royal mint",
    "Receive 18 gold",
    () => {
      gold += 18;
    },
  ],
];
function omen() {
  const i = maps.indexOf(field);
  if (i >= 10 && wave >= 2 && wave % 4 && wave % 5)
    return omens[(i + wave + Math.floor(wave / 3)) % omens.length];
}
function omenIntel(list) {
  const event = omen();
  if (!event) return;
  const row = document.createElement("div");
  row.textContent = event[0] + " · Mid-wave · " + event[1];
  row.style.color = "#ffe28d";
  list.append(row);
}
function triggerOmen() {
  const event = omen();
  if (!event) return;
  event[2]();
  toast(event[0] + " · " + event[1]);
  cue("hero");
  ring(210, 455, "#ffdd73", 62);
}
