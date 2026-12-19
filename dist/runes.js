"use strict";
// Trigger on the primary impact only. Splash, pierce, burn and chains never retrigger a rune.
const runes = {
  arrow: [
    [
      "Elven Volley",
      "Hit two other nearby foes for 55% each.",
      "#94ffb1",
      "elf",
    ],
    [
      "Moon Hunt",
      "Deal +90% to the target, doubled below half HP.",
      "#c3caff",
      "moon",
    ],
  ],
  cannon: [
    [
      "Toxic Gas",
      "Poison ground foes in a wide area for 3 × 22%.",
      "#bcf465",
      "gas",
    ],
    [
      "Sunfire",
      "Deal +140% to ground foes near the blast center.",
      "#ffac4f",
      "sun",
    ],
  ],
  frost: [
    [
      "Thorns",
      "Root nearby non-bosses for 0.55s and hit for 50%.",
      "#57edaf",
      "thorn",
    ],
    [
      "Winter Moon",
      "Hit up to 5 chilled foes nearby for 110%.",
      "#80eaff",
      "winter",
    ],
  ],
  ballista: [
    [
      "Sun Lance",
      "Deal +110% to one foe, doubled against bosses.",
      "#ffda6b",
      "lance",
    ],
    [
      "Skyfire",
      "Hit nearby flyers for 125% and ground foes for 45%.",
      "#ff885c",
      "skyfire",
    ],
  ],
  storm: [
    [
      "Dark Magic",
      "Drain 8% of current HP, capped at 3× hit damage.",
      "#d4a1ff",
      "dark",
    ],
    ["Starfall", "Hit up to 4 nearby foes for 75% each.", "#ffabcd", "star"],
  ],
};
function chargeRune(s) {
  if (!s.rune) return null;
  s.charge++;
  if (s.charge < (s.level >= 7 ? 2 : 3)) return null;
  s.charge = 0;
  const selected = runes[s.type][s.rune - 1];
  return s.level === 8 ? { pair: [selected, legends[s.type][1]] } : selected;
}
function triggerRune(rune, center, base, log) {
  if (!rune) return;
  if (rune.pair) {
    for (const r of rune.pair) triggerRune(r, center, base, log);
    return;
  }
  const [, , color, key] = rune;
  const radius =
    {
      gas: 88,
      sun: 36,
      thorn: 54,
      winter: 95,
      skyfire: 70,
      star: 102,
      elf: 105,
    }[key] || 26;
  const { x, y } = center;
  ring(x, y, color, radius);
  burst(x, y, color, 10, 85);
  const hit = (e, mul) => damage(e, base * mul, color, log);
  if (key === "dark")
    return damage(center, Math.min(center.hp * 0.08, base * 3), color, log);
  if (key === "moon")
    return hit(center, center.hp < center.max * 0.5 ? 1.8 : 0.9);
  if (key === "lance") return hit(center, center.kind === "boss" ? 2.2 : 1.1);
  let left = { elf: 2, winter: 5, star: 4 }[key] ?? Infinity;
  for (const e of enemies) {
    if (e.dead || Math.hypot(e.x - x, e.y - y) > radius) continue;
    if ((key === "gas" || key === "sun") && e.air) continue;
    if ((key === "winter" && !e.slow) || (key === "elf" && e === center))
      continue;
    if (key === "gas") {
      applyGas(e, base * 0.22, log);
    } else if (key === "thorn") {
      if (e.kind !== "boss") e.root = Math.max(e.root || 0, 0.55);
      hit(e, 0.5);
    } else if (key === "sun") {
      ignite(e);
      hit(e, 1.4);
    } else if (key === "skyfire") {
      ignite(e);
      hit(e, e.air ? 1.25 : 0.45);
    } else {
      bullets.push({
        type: "beam",
        x,
        y: y - 10,
        tx: e.x,
        ty: e.y - 10,
        life: 0.17,
        max: 0.17,
        color,
      });
      hit(e, key === "elf" ? 0.55 : key === "star" ? 0.75 : 1.1);
    }
    left--;
    if (left === 0) break;
  }
}
