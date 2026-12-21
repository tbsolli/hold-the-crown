"use strict";

const corruptedRows = ["shade", "aegis", "rift"];
// A cloak prevents target acquisition only. Splash, chains and shots already in
// flight still connect. Heroes can see through the cloak.
function cloaked(e) {
  return (
    e.kind === "shade" &&
    e.y >= 135 &&
    e.y < 320 &&
    !e.blocker &&
    !(e.slow > 0 || e.root > 0 || e.reveal > 0) &&
    (!hero ||
      Math.hypot(e.x - champion.x, e.y - champion.y) >
        (wears("lens") ? 140 : 95))
  );
}
function corruptionStep(e, dt) {
  if (e.kind === "shade") {
    if (e.reveal > 0) e.reveal -= dt;
  } else if (e.kind === "rift" && !e.shifted && e.y >= 195) {
    if (e.slow > 0 || e.root > 0 || e.blocker) {
      e.shifted = true;
      e.portal = 0;
      float(e.x, e.y - 15, "Sealed", "#a2f7ff");
    } else {
      e.portal = (e.portal ?? 1.6) - dt;
      if (e.portal <= 0) {
        e.shifted = true;
        ring(e.x, e.y, "#ff986a", 25);
        e.y = Math.min(430, e.y + 74);
        e.x = laneX(field.lanes[e.lane], e.y);
        ring(e.x, e.y, "#ff986a", 25);
        cue("necromancer", e.x);
      }
    }
  }
}
function mitigate(e, amount, tower) {
  if (e.kind === "shade" && amount > 0) e.reveal = 1.5;
  if (e.kind === "aegis" && e.layers > 0 && tower && amount > 0) {
    e.layers--;
    if (!e.layers) float(e.x, e.y - 20, "Shattered", "#91e7ff");
    return amount * 0.4;
  }
  return amount;
}

// One phase per ruler. A seal can never overlap the initial Meteor prompt.
const surges = [
  ["Overrun", "Moves 40% faster."],
  ["Barrier", "Blocks 35% of tower damage."],
  ["Renewal", "Restores 12% of max HP."],
];
const surgeFor = (i = maps.indexOf(field)) => surges[i % surges.length];
let sealBoss = null;
function phaseTwo(e, dt) {
  if (!e.attacked || e.windup > 0) return;
  if (!e.second && (e.hp <= e.max * 0.5 || e.y >= 330)) {
    e.second = true;
    e.seal = 4;
    sealBoss = e;
    cue("boss");
    ring(e.x, e.y, "#df8bff", 46);
  }
  if (!(e.seal > 0)) return;
  e.seal -= dt;
  if (e.seal > 0) return;
  clearSeal();
  const surge = surgeFor();
  if (surge === surges[0]) e.v *= 1.4;
  if (surge === surges[1]) e.barrier = true;
  if (surge === surges[2])
    e.hp = Math.min(e.max, e.hp + Math.round(e.max * 0.12));
  defense.surge = surge.join(" · ");
  toast(surge.join(" · "));
  ring(e.x, e.y, "#ed7aff", 42);
}
function clearSeal() {
  sealBoss = null;
  $("seal").hidden = true;
}
function sealReady() {
  return (
    active &&
    !paused &&
    !ended &&
    sealBoss &&
    !sealBoss.dead &&
    sealBoss.seal > 0 &&
    sealBoss.seal <= 2.6
  );
}
function sealHUD() {
  const b = $("seal");
  b.hidden = !(
    active &&
    !paused &&
    sealBoss &&
    !sealBoss.dead &&
    sealBoss.seal > 0
  );
  if (b.hidden) return;
  b.disabled = !sealReady();
  b.textContent = b.disabled
    ? surgeFor()[0] + " · Get ready"
    : "Break seal · " + Math.ceil(sealBoss.seal) + "s";
}
$("seal").onclick = () => {
  if (!sealReady()) return;
  const e = sealBoss;
  e.seal = 0;
  e.stun = 1;
  defense.surge = surgeFor()[0] + " stopped · Boss stunned for 1s";
  clearSeal();
  cue("upgrade", e.x);
  ring(e.x, e.y, "#87ffd5", 48);
  toast("Seal broken · Stunned");
};

// The map fixes the terrain effect. Roll its lane once, before scouting.
const terrainPowers = [
  ["Briars", "#85eaa6", "Root for 1s"],
  ["Ice", "#91dfff", "Chill for 2s"],
  ["Embers", "#ff986a", "Burn 15% of current HP"],
  ["Sunlight", "#ffda83", "Take 20% more damage for 3s"],
  ["Shock", "#ccadff", "Lose 10% of current HP and reveal Shades"],
];
const mapPowers = [0, 1, 2, 3, 4, 2, 0, 4, 1, 3, 3, 0, 4, 1, 2, 0, 4, 2, 1, 3];
let wildRune = null;
let runeRandom = () => Math.random();
function prepareRune() {
  wildRune = null;
  if (wave < 3 || wave % 5 === 0) return;
  const lane = Math.floor(runeRandom() * field.lanes.length);
  const y = 205;
  wildRune = {
    lane,
    y,
    x: laneX(field.lanes[lane], y),
    power: terrainPowers[mapPowers[maps.indexOf(field)]],
    time: 4,
    lit: false,
  };
}
function pulseRune(e) {
  const r = wildRune;
  if (!r || e.air || e.crossed || r.lane !== e.lane || e.y < r.y || r.time <= 0)
    return;
  e.crossed = true;
  const [name, color] = r.power;
  if (!r.lit) {
    r.lit = true;
    cue("shrine", r.x);
    ring(r.x, r.y, color, 40);
    float(r.x, r.y - 22, name, color);
  }
  if (r.power === terrainPowers[0] && e.elite !== "warded")
    e.root = Math.max(e.root || 0, 1);
  if (r.power === terrainPowers[1] && e.elite !== "warded")
    e.slow = Math.max(e.slow, 2);
  if (r.power === terrainPowers[2]) damage(e, e.hp * 0.15, color);
  if (r.power === terrainPowers[3]) e.sunUntil = clock + 3;
  if (r.power === terrainPowers[4]) damage(e, e.hp * 0.1, color);
  ring(e.x, e.y, color, 13);
}
function corruptionIntel(list) {
  if (!wildRune && wave % 5) return;
  const row = document.createElement("div");
  if (wildRune) {
    const { power, lane } = wildRune;
    row.style.color = power[1];
    row.textContent =
      power[0] +
      " · Lane " +
      (lane + 1) +
      " · " +
      power[2] +
      ". Triggers on ground crossings for 4s from the first crossing.";
  } else {
    row.style.color = "#e8b1ff";
    row.textContent =
      "Phase II at half HP or near the gate · " +
      surgeFor().join(" · ") +
      " Tap Break seal when it lights up to stop the surge.";
  }
  list.append(row);
}
