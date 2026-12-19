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

function render() {
  if (cachedBanner !== banner) paintTerrain();
  g.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  if (!reduced && shake > 0)
    g.translate(rnd(-shake, shake) * 0.32, rnd(-shake, shake) * 0.32);
  g.drawImage(background, -20, -20, W + 40, H + 40);
  healthBar();
  for (const t of slots) miniature(t, drawSlot);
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
  for (const e of enemies) if (e.air) miniature(e, drawEnemy);
  for (const p of bullets) {
    if (p.type === "beam") {
      g.globalAlpha = p.life / p.max;
      if (p.color === types.storm.color) {
        const mx = (p.x + p.tx) / 2 + 7,
          my = (p.y + p.ty) / 2 - 6;
        for (const width of [6, 2]) {
          const c = width === 6 ? "#b159ed" : "#fff";
          line(p.x, p.y, mx, my, c, width);
          line(mx, my, p.tx, p.ty, c, width);
        }
      } else line(p.x, p.y, p.tx, p.ty, p.color, 4);
      g.globalAlpha = 1;
    } else if (p.type === "arrow" || p.type === "ballista") {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(Math.atan2(p.target.y - p.y, p.target.x - p.x));
      if (p.type === "ballista") {
        halo(-3, 0, 14, "#76ffb998");
        g.scale(1.35, 1.35);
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
    } else {
      line(
        p.x,
        p.y,
        p.x - (p.target.x - p.x) * 0.19,
        p.y - (p.target.y - p.y) * 0.19,
        "#ff9046aa",
        7,
      );
      ellipse(p.x, p.y, 5, 5, "#242622");
      ellipse(p.x - 1, p.y - 1, 2, 2, "#ffbe70");
    }
  }
  for (const r of rings) {
    g.globalAlpha = r.life / r.max;
    g.strokeStyle = r.color;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(r.x, r.y, r.r * (1 - r.life / r.max) + 5, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
  }
  for (const p of particles) {
    g.globalAlpha = Math.min(1, p.life * 3);
    ellipse(p.x, p.y, p.size, p.size, p.color);
    g.globalAlpha = 1;
  }
  for (const f of floats) {
    g.globalAlpha = Math.min(1, f.life * 2.5);
    g.font = "bold 15px system-ui";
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
  if (boss) {
    rect(65, 2, 290, 30, boss.windup > 0 ? "#812c29" : "#351d2c");
    g.font = "bold 15px system-ui";
    g.textAlign = "center";
    g.fillStyle = "#ffedbb";
    g.fillText(
      boss.windup > 0
        ? "Use Meteor to interrupt · " + Math.ceil(boss.windup) + " s"
        : boss.stun > 0
          ? ruler()[0] + " stunned"
          : ruler()[0] + " · " + Math.ceil(boss.hp) + " HP",
      210,
      22,
    );
    rect(65, 32, (290 * boss.hp) / boss.max, 4, "#ffc452");
  }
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
    !$("workshop").open &&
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
