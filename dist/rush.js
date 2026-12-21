"use strict";

// Borrow only the opening ground patrol. The next wave keeps its original
// spawn indices for flyers, trials, lane changes, elites and bosses.
const rushSize = 3;
const rush = { alreadySent: 0, called: 0, offer: 0 };
function resetRush() {
  rush.alreadySent = rush.called = rush.offer = 0;
}
function advanceRush() {
  rush.alreadySent = rush.called;
  rush.called = rush.offer = 0;
}
function canRush() {
  return (
    active && !ended && !rush.called && spawned >= Math.ceil((total * 2) / 3)
  );
}
function rushIntel(list) {
  const note = document.createElement("div");
  note.textContent = rush.alreadySent
    ? "You called 3 troops early. They have been removed from this wave."
    : "Call the next wave’s first 3 troops after two thirds have deployed. Call sooner to earn up to 20 gold.";
  list.append(note);
}

const rushButton = document.createElement("button");
rushButton.id = "rush";
rushButton.hidden = true;
const rushTitle = document.createElement("strong");
const rushTip = document.createElement("small");
rushButton.append(rushTitle, rushTip);
$("battleBar").after(rushButton);

function rushHUD() {
  rushButton.hidden = !canRush();
  if (rushButton.hidden) return;
  $("battleBar").hidden = true;
  // Honour the amount shown on the last HUD refresh even at double speed.
  rush.offer = 8 + Math.min(12, total - spawned);
  rushTitle.textContent = "Call W" + (wave + 1) + " · +" + rush.offer + "g";
  rushTip.textContent =
    "3 early · " + $(trialOn ? "kills" : "count").textContent;
  rushButton.setAttribute(
    "aria-label",
    "Call 3 troops from wave " +
      (wave + 1) +
      " early for " +
      rush.offer +
      " gold",
  );
}
rushButton.onclick = () => {
  if (
    rushButton.hidden ||
    !canRush() ||
    paused ||
    document.querySelector("dialog[open]")
  )
    return;
  rush.called = rushSize;
  for (let index = 0; index < rush.called; index++) spawn(wave + 1, index);
  gold += rush.offer;
  toast("Wave " + (wave + 1) + " · 3 early · +" + rush.offer + " gold");
  cue("horn");
  updateHUD();
};
