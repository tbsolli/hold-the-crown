"use strict";

// One schedule drives the telegraph, wave intel and actual spawns.
const assaults = {
  breach: {
    name: "Powder rush",
    color: "#ffac64",
    kinds: ["sapper", "runner", "sapper", "raider"],
    tip: "Sappers sprint halfway to the gate. Frost stops the sprint.",
  },
  iron: {
    name: "Iron column",
    color: "#c9deef",
    kinds: ["ironclad", "brute", "raider", "ironclad"],
    tip: "Ironclads block 60% of Archer damage until three arrows break their armor. Use Cannons or Storm.",
  },
  sky: {
    name: "Wing raid",
    color: "#dac2ff",
    kinds: ["bat", "bat", "wyvern", "bat"],
    tip: "Ballistas prioritize the air raid. Cannons cannot hit it.",
  },
  ram: {
    name: "Ram escort",
    color: "#ffd478",
    kinds: ["siege", "raider", "healer", "runner", "guard", "raider", "runner"],
    tip: "Rams travel with healers and guards. Chill the column and hit it with splash damage.",
  },
};
const fronts = ["breach", "iron", "sky", "ram"];
function assaultFor(level) {
  if (level < 2) return null;
  const map = maps.indexOf(field);
  const key =
    level === 2
      ? map % 2
        ? "iron"
        : "breach"
      : level % 5 === 0
        ? "ram"
        : fronts[(map + level - 2 + Math.floor(level / 5)) % 4];
  const count = waveSize(level);
  const start = Math.floor(count * 0.48);
  const length = Math.min(18, 4 + level);
  const lane = (map + level + Math.floor(level / 3)) % field.lanes.length;
  if (trialOn && level === trialWave)
    return { ...trialFor(field), lane, start, end: start + trialSize };
  return { ...assaults[key], key, lane, start, end: start + length };
}
function inAssault(plan, index) {
  return plan && index >= plan.start && index < plan.end;
}
function assaultKind(plan, index) {
  return plan.kinds[(index - plan.start) % plan.kinds.length];
}
function laneName(plan) {
  return "Lane " + (plan.lane + 1);
}
function wavePressure(level) {
  const late = Math.max(0, level - 5);
  return (
    field.strength *
    (1 + (factors[difficulty] - 1) * Math.min(1, 0.48 + 0.17 * level)) *
    (1 + 0.115 * clamp(level - 2, 0, 3)) *
    (1 + 0.12 * level + 0.025 * level ** 2 + 0.135 * late ** 2) *
    (1 + 0.04 * clamp(level - 1, 0, 4)) *
    (1 + (difficulty === 2 ? 0.01 : 0.02) * Math.min(late, 5))
  );
}
function interval(level, index, plan) {
  const normal = Math.max(0.145, 0.37 - level * 0.019);
  if (inAssault(plan, index)) return normal * 0.58;
  return normal * (1 - 0.012 * clamp(level - 1, 0, 4));
}
