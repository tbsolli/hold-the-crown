"use strict";

// Both promotions use existing ground spawns before the assault. They do not
// alter flight forecasts, boss cadence, the opening vanguard or trial quotas.
const captainWave = (level) => level % 5 === 3;
const gildedWave = (level) => level >= 6 && level % 4 === 2;
const siegeCast = 2;
const repairTime = 2.5;

function promoteMonster(e, level, index) {
  if (index === 6 && captainWave(level) && e.kind === "knight") {
    e.captain = true;
    e.sabotage = level >= 8;
    e.max = e.hp *= 3;
    e.v *= 0.88;
  }
  if (index === 8 && gildedWave(level) && e.kind === "guard") {
    e.gilded = true;
    e.elite = "armored";
    e.max = e.hp *= 2;
  }
}

// Gilded guards also get the standard elite bounty. Revived troops never pay.
function monsterBounty(e) {
  return !e.raised && (e.captain || e.gilded) ? 16 : 0;
}

function monsterIntel(list) {
  if (!captainWave(wave) && !gildedWave(wave)) return;
  const notice = document.createElement("div");
  notice.className = "monsterBrief";
  if (captainWave(wave)) {
    notice.textContent =
      "Red Captain · Lane " +
      ((6 % field.lanes.length) + 1) +
      " · Triple-health knight · +16 gold. " +
      (wave >= 8
        ? "Chill, root or block during its 2s siege cast to prevent a 2.5s tower outage."
        : "Chill or block to expose its armor.");
  } else {
    notice.textContent =
      "Gilded Guard · Lane " +
      ((8 % field.lanes.length) + 1) +
      " · Double health and +24 gold. Use Frost to bypass its shield.";
  }
  list.append(notice);
}

// A tower's log survives upgrades, but changes after a sale and rebuild.
// The wave check prevents a late disable carrying over to the next round.
function repairing(s) {
  return active && s.log?.repairWave === wave && s.log.repairUntil > clock;
}

function monsterStep(e, dt) {
  if (!e.sabotage || e.y < 205 || e.dead) return;
  if (!e.siegeTarget) {
    let nearest = Infinity;
    for (const s of slots) {
      if (!s.type || repairing(s)) continue;
      const d = Math.hypot(s.x - e.x, s.y - e.y);
      if (d < nearest) {
        nearest = d;
        e.siegeTarget = s;
      }
    }
    if (!e.siegeTarget) return;
    e.siegeLog = e.siegeTarget.log;
    e.siegeTimer = siegeCast;
    float(e.x, e.y - 36, "Siege!", "#ffba76");
    cue("horn", e.x);
  }
  const s = e.siegeTarget;
  if (
    e.blocker ||
    e.slow > 0 ||
    e.root > 0 ||
    e.stun > 0 ||
    s.log !== e.siegeLog
  ) {
    float(e.x, e.y - 36, "Interrupted", "#8cefff");
  } else {
    e.siegeTimer -= dt;
    if (e.siegeTimer > 0) return;
    s.log.repairWave = wave;
    s.log.repairUntil = clock + repairTime;
    ring(s.x, s.y, "#ff743a", 30);
    burst(s.x, s.y, "#ffb472", 12, 80);
    cue("gate", s.x);
  }
  e.sabotage = false;
  e.siegeTarget = null;
  e.siegeLog = null;
}

function monsterScale(e, normal) {
  if (e.kind === "boss") return 2.15;
  if (e.raised) return normal;
  return e.captain ? 1.66 : e.gilded ? 1.28 : normal;
}

function paintRepairs(s) {
  if (!repairing(s)) return;
  const left = s.log.repairUntil - clock;
  tile(s.x - 23, s.y - 37, 46, 24, 5, "#27131bf5");
  g.font = "bold 13px Barlow,system-ui";
  g.textAlign = "center";
  g.fillStyle = "#ffd192";
  g.fillText("Fix " + left.toFixed(1), s.x, s.y - 23);
  rect(s.x - 19, s.y - 20, 38 * (1 - left / repairTime), 3, "#96ffc1");
}

function paintMonster(e, y, s) {
  if (e.raised) return;
  const x = e.x;
  if (e.kind === "boss") {
    // Each realm has its own sigil. The golden arc drains during the attack.
    const realm = maps.indexOf(field);
    const n = 4 + (realm % 5);
    const r = realm >= 10 ? 34 : 30;
    g.save();
    g.translate(x, y - 3);
    g.scale(1, 0.41);
    if (!reduced) g.rotate(clock * (realm % 2 ? -0.5 : 0.5));
    const c = e.second ? "#da96ff" : "#ffe496";
    arc(r, "#211533ad", 5);
    arc(r, c, 1.7);
    for (let i = 0; i < n; i++) {
      g.rotate(tau / n);
      if (realm % 10 >= 5) line(-7, -r - 7, 7, -r - 7, c, 2);
      poly(
        [
          [-5, -r],
          [0, -r - 12],
          [5, -r],
          [0, -r + 5],
        ],
        c,
      );
      if (realm >= 10) ellipse(0, -r - 16, 3, 3, "#fc7545");
    }
    if (e.windup > 0) {
      g.beginPath();
      g.arc(0, 0, r + 5, 0, (tau * e.windup) / 4);
      g.strokeStyle = "#ff6635";
      g.lineWidth = 5;
      g.stroke();
    }
    g.restore();
    return;
  }
  if (!(e.captain || e.gilded)) return;
  const tint = e.captain ? "#ff5947" : "#ffce45";
  const top = y - 29 * s;
  if (e.siegeTarget) {
    const target = e.siegeTarget;
    g.save();
    g.setLineDash([4, 5]);
    line(x, y - 7, target.x, target.y - 19, "#ff411c", 3);
    g.restore();
    tile(target.x - 20, target.y - 42, 40, 7, 3, ink);
    rect(
      target.x - 18,
      target.y - 40,
      (36 * e.siegeTimer) / siegeCast,
      3,
      tint,
    );
  }
  halo(x, top, 20, tint + "88");
  poly(
    [
      [x - 12, top - 9],
      [x - 5, top - 4],
      [x, top - 11],
      [x + 5, top - 4],
      [x + 12, top - 9],
      [x + 9, top + 4],
      [x - 9, top + 4],
    ],
    ink,
  );
  poly(
    [
      [x - 10, top - 6],
      [x - 4, top - 1],
      [x, top - 8],
      [x + 4, top - 1],
      [x + 10, top - 6],
      [x + 7, top + 2],
      [x - 7, top + 2],
    ],
    tint,
  );
}
