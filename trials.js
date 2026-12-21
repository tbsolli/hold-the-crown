"use strict";

// Each trial replaces the center of wave four, never its opening or boss waves.
const trials = [
  [
    "Red Sashes",
    ["knight", "runner", "sapper", "runner"],
    "Chill sappers before the bend. Archers break knight armor.",
  ],
  [
    "Iron Pass",
    ["ironclad", "guard", "runner", "healer"],
    "Aim at support first. Cannons bypass ironclad armor.",
  ],
  [
    "Ash March",
    ["brute", "sapper", "sapper", "healer"],
    "Use Frost to keep the sappers inside your blast radius.",
  ],
  [
    "Gold Watch",
    ["knight", "healer", "guard", "knight"],
    "Pick off healers and let soldiers expose the knights.",
  ],
  [
    "Stonehide",
    ["troll", "brute", "swarm", "swarm"],
    "Chill or burn trolls to stop their healing.",
  ],
  [
    "Black Powder",
    ["siege", "sapper", "runner", "runner"],
    "Aim heavy shots at high HP targets. Rams pass soldiers.",
  ],
  [
    "Wild Roots",
    ["troll", "raider", "healer", "runner"],
    "Focus one Archer on healers and aim Frost at the trolls.",
  ],
  [
    "Grave Tide",
    ["raider", "brute", "necro", "swarm"],
    "Target support to stop the dead returning.",
  ],
  [
    "Cold Steel",
    ["ironclad", "knight", "troll", "swarm"],
    "Combine a Frost tower and archers near the guard post.",
  ],
  [
    "Last Siege",
    ["siege", "knight", "healer", "sapper"],
    "Mark the rams for heavy fire and keep Meteor for the column.",
  ],
  ...conquestTrials,
].map(([name, kinds, tip]) => ({
  name,
  kinds,
  tip,
  color: "#ffd067",
  key: "trial",
}));
let trialOn = false,
  trialKills = 0;
const trialSize = 12;
const trialWave = 4;
const trialGold = 60;
const trialKey = (map = field, mode = difficulty) => map.name + "/" + mode;
const trialFor = (map) => trials[maps.indexOf(map)];
function trialWon(map = field, mode = difficulty) {
  return kingdom.crowns.includes(trialKey(map, mode));
}
function trialOffer(list) {
  if (wave !== trialWave) return;
  const trial = trialFor(field);
  const card = document.createElement("section");
  card.id = "trialCard";
  const label = document.createElement("strong");
  label.textContent =
    (trialWon() ? "♛ Cleared" : "♛ Crown Trial") + " · " + trial.name;
  const text = document.createElement("small");
  text.textContent =
    "Defeat all 12 gold-marked troops (+25% HP) and clear the wave. " +
    trial.tip;
  const bonus = document.createElement("small");
  bonus.textContent =
    "Win +60 gold" + (trialWon() ? "" : " · First clear +12 stone, +4 iron");
  const button = document.createElement("button");
  button.id = "trialToggle";
  button.setAttribute("aria-pressed", trialOn);
  button.textContent = trialOn ? "✓ Trial active · Cancel" : "Accept trial";
  button.onclick = () => {
    if (active || ended || wave !== trialWave) return;
    trialOn = !trialOn;
    delete $("planning").dataset.level;
    updateHUD();
    renderIntel();
    $("trialToggle").focus({ preventScroll: true });
  };
  card.append(label, text, bonus, button);
  list.append(card);
}
function settleTrial() {
  if (!trialOn || wave !== trialWave) return;
  trialOn = false;
  if (trialKills !== trialSize) {
    $("victory").textContent =
      "Trial missed · " +
      trialKills +
      "/" +
      trialSize +
      " marked enemies defeated";
    return;
  }
  gold += trialGold;
  const first = !trialWon();
  if (first) {
    kingdom.crowns.push(trialKey());
    kingdom.stone += 12;
    kingdom.iron += 4;
    saveKingdom();
    updateTreasury();
  }
  $("victory").textContent =
    "♛ " +
    trialFor(field).name +
    " · +" +
    trialGold +
    " gold" +
    (first ? " · +12 stone · +4 iron" : "");
}
