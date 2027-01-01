"use strict";

let seed = 56;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function ellipse(x, y, rx, ry, color) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fill();
}
function rect(x, y, w, h, c) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}
function poly(ps, c) {
  g.fillStyle = c;
  g.beginPath();
  ps.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.closePath();
  g.fill();
}
function line(x1, y1, x2, y2, c, w) {
  g.strokeStyle = c;
  g.lineWidth = w;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}
const background = document.createElement("canvas");
background.width = (W + 40) * 2;
background.height = (H + 40) * 2;
const context = background.getContext("2d");
context.setTransform(2, 0, 0, 2, 40, 40);
function paintTerrain() {
  g = context;
  landscape();
  document.body.style.backgroundImage =
    "url(" + dusk["map" + maps.indexOf(field)].src + ")";

  cachedBanner = banner;
  g = C.getContext("2d");
}
let cachedBanner;

function markAssault(plan) {
  const route = field.lanes[plan.lane],
    x = laneX(route, 48);
  g.save();
  g.beginPath();
  g.moveTo(x, 52);
  for (let y = 56; y <= 445; y += 4) {
    const flight = x + ((210 - x) * (y - 48)) / 397;
    g.lineTo(plan.key === "sky" ? flight : laneX(route, y), y);
  }
  g.strokeStyle = plan.color;
  g.globalAlpha = inAssault(plan, spawned) ? 0.92 : 0.55;
  g.lineWidth = 3;
  g.setLineDash([6, 10]);
  g.stroke();
  g.restore();
  poly(
    [
      [x - 12, 38],
      [x + 12, 38],
      [x, 53],
    ],
    ink,
  );
  poly(
    [
      [x - 8, 40],
      [x + 8, 40],
      [x, 50],
    ],
    plan.color,
  );
}
function render() {
  if (cachedBanner !== banner) paintTerrain();
  g.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  if (!reduced && shake > 0)
    g.translate((rand() - 0.5) * shake * 0.48, (rand() - 0.5) * shake * 0.48);
  g.drawImage(background, -20, -20, W + 40, H + 40);
  drawScenery();
  paintWeather();
  const plan = ended ? null : assaultFor(wave);
  const warning = plan && (!active || spawned < plan.end);
  if (warning) markAssault(plan);
  paintRune();
  paintApproach();
  paintWards();
  healthBar();
  paintTowerReach();
  for (const t of slots) miniature(t, drawSlot);
  paintBlueprint();
  if (shop.open && buildSite) {
    const { x, y } = buildSite;
    ellipse(x, y, 31, 31 / aspect, "#ffdc7538");
    g.beginPath();
    g.ellipse(x, y, 31, 31 / aspect, 0, 0, Math.PI * 2);
    g.lineWidth = 2;
    g.strokeStyle = "#ffe094";
    g.stroke();
  }
  let boss;
  for (const e of enemies)
    if (e.kind === "boss") boss = e;
    else if (!e.air) miniature(e, drawEnemy);
  if (boss) miniature(boss, drawEnemy);
  drawGuards();
  paintChampion();
  for (const e of enemies) if (e.air) miniature(e, drawEnemy);
  for (const p of bullets) {
    if (p.type === "beam") {
      g.globalAlpha = p.life / p.max;
      if (!reduced && p.color === types.storm.color) bolt(p);
      else {
        line(p.x, p.y, p.tx, p.ty, p.color, 4);
        if (!reduced) {
          line(p.x, p.y, p.tx, p.ty, "#fffdec", 1.3);
          star(p.tx, p.ty, (8 * p.life) / p.max, "#fff9df");
        }
      }
      g.globalAlpha = 1;
    } else if (p.type === "arrow" || p.type === "ballista") {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.atan2(p.target.y - p.y, p.target.x - p.x));
      if (p.type === "ballista") {
        halo(-3, 0, 14, "#76ffb998");
        g.scale(1.35, 1.35);
      }
      if (!reduced) {
        line(-28, 0, -13, 0, p.color + "6e", 2);
        line(-21, 0, -14, 0, p.color, 1.4);
      }
      line(-16, 0, 0, 0, ink, 4);
      line(-16, 0, 0, 0, p.color, 2);
      poly(
        [
          [5, 0],
          [-3, -4],
          [-2, 0],
          [-3, 4],
        ],
        "#fff3bc",
      );
      poly(
        [
          [-10, 0],
          [-17, -3],
          [-15, 0],
          [-17, 3],
        ],
        p.color,
      );
      g.restore();
    } else shell(p);
  }
  drawEffects();
  for (const r of rings) {
    g.globalAlpha = r.life / r.max;
    g.strokeStyle = r.color;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(r.x, r.y, reduced ? r.r : r.r * (1 - r.life / r.max) + 5, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
  }
  if (!reduced)
    for (const p of particles) {
      g.globalAlpha = Math.min(1, p.life * 3);
      line(p.x, p.y, p.x - p.vx * 0.036, p.y - p.vy * 0.036, p.color, p.size);
      g.globalAlpha = 1;
    }
  for (const f of floats) {
    g.globalAlpha = Math.min(1, f.life * 2.5);
    g.font = f.coins
      ? "bold 13px Barlow,system-ui"
      : "bold 16px Barlow,system-ui";
    g.textAlign = "center";
    g.lineWidth = 3;
    g.strokeStyle = "#253322";
    g.strokeText(f.t, f.x, f.y);
    g.fillStyle = f.c;
    g.fillText(f.t, f.x, f.y);
    g.globalAlpha = 1;
  }
  g.restore();
  let v = g.createLinearGradient(0, 0, 0, H);
  v.addColorStop(0, "#0f231d9a");
  v.addColorStop(0.13, "#0f231d00");
  v.addColorStop(0.92, "#10221a00");
  v.addColorStop(1, "#10221a99");
  rect(0, 0, W, H, v);
  if (boss || warning || (!active && !ended && !shop.open)) {
    // Keep type and heraldry proportional on tall phones and short tablets.
    g.save();
    g.translate(W / 2, 2);
    const scale = Math.min(1.18, Math.sqrt(aspect));
    g.scale(scale, scale / aspect);
    if (boss) bossPanel(boss);
    else if (warning) {
      const text =
        plan.name +
        " · " +
        laneName(plan) +
        (active && spawned >= plan.start ? " · NOW" : " · Mid-wave");
      plaque(text, plan.color, 16, 144);
    } else
      plaque(
        armedTower ? "Tap a site · " + types[armedTower].name : field.name,
        "#ffe7a1",
        armedTower ? 14 : 18,
      );
    g.restore();
  }
}
function plaque(text, color, size, half = 0, boss = false, urgent = false) {
  g.font =
    "700 " +
    size +
    "px " +
    (boss || half ? "Barlow,system-ui" : "Cinzel,serif");
  const r = half || Math.ceil(g.measureText(text).width / 2) + 32;
  function rim(w, y, fill) {
    poly(
      [
        [-w, 17],
        [13 - w, y],
        [w - 13, y],
        [w, 17],
        [w - 13, 34 - y],
        [13 - w, 34 - y],
      ],
      fill,
    );
  }
  rim(r + 1, 0, "#091722");
  rim(r, 1, fade(0, 1, 0, 33, "#fff0ad", "#a97338", "#e7bf6d"));
  rim(
    r - 2,
    3,
    urgent
      ? "#8a2526"
      : boss
        ? "#3b1d36"
        : fade(0, 2, 0, 32, "#183e44", "#0b1e29"),
  );
  for (const side of [-1, 1]) star(side * (r - 15), 17, 5, brass);
  g.textAlign = "center";
  g.fillStyle = color;
  g.fillText(text, 0, 23, 2 * r - 44);
}
function bossPanel(boss) {
  const urgent = boss.windup > 0;
  const name = ruler()[0];
  const text = urgent
    ? "Use Meteor to interrupt · " + Math.ceil(boss.windup) + " s"
    : boss.stun > 0
      ? name + " stunned"
      : (boss.second ? "II · " : "") +
        name +
        " · " +
        Math.ceil(boss.hp) +
        " HP";
  plaque(text, "#fff3cd", 17, 153, true, urgent);
  const ratio = clamp(boss.hp / boss.max, 0, 1);
  tile(-134, 30, 268, 9, 4, "#0e1522");
  tile(
    -132,
    32,
    264 * ratio,
    5,
    2,
    fade(-132, 32, 132, 32, "#f94d47", "#ffb546", "#fff39e"),
  );
  for (let i = -4; i <= 4; i++) rect(i * 26.4, 32, 1.3, 5, "#271228a8");
}
// Terrain follows the viewport. Keep units and towers proportional around
// their feet even when the road is longer on a tall phone.
let aspect = 1;
new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (width && height) aspect = height / H / (width / W);
}).observe(C);
function miniature(entity, draw) {
  g.save();
  g.translate(entity.x, entity.y);
  g.scale(Math.sqrt(aspect), 1 / Math.sqrt(aspect));
  g.translate(-entity.x, -entity.y);
  draw(entity);
  g.restore();
}
let hudClock = 0;
function frame(now) {
  let dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (
    !paused &&
    !ended &&
    !shop.open &&
    (active || !$("workshop").open) &&
    !$("report").open
  )
    step(dt * speed);
  render();
  hudClock += dt;
  if (hudClock > 0.12) {
    updateHUD();
    hudClock = 0;
  }
  requestAnimationFrame(frame);
}
loadDusk()
  .then(() => {
    paintTerrain();
    towerIcons();
    reset();
    $("loading").remove();
    $("start").disabled = false;
    requestAnimationFrame(frame);
    window.dispatchEvent(new Event("game-ready"));
  })
  .catch((error) => {
    console.error(error);
    $("loading").textContent =
      "Could not load the battlefield. Reload to retry.";
  });
