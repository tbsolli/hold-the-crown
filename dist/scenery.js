"use strict";

// Match the river projection and lantern placement in tools/radiance.py once
// per map. Rendering uses only the game clock, never the gameplay RNG.
let scenery;
function prepareScenery(index) {
  const lights = [],
    water = [];
  const gap = (x, y) =>
    Math.min(...field.lanes.map((route) => Math.abs(x - laneX(route, y))));
  for (const route of field.lanes) {
    for (const y of [104, 256, 355]) {
      const x = laneX(route, y) + (route[0] < 210 ? -26 : 26);
      if (
        gap(x, y) < 19 ||
        field.sites.some(([a, b]) => Math.hypot(a - x, b - y) < 26) ||
        lights.some(([u, v]) => u === x && v === y - 10)
      )
        continue;
      lights.push([x, y - 10]);
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = (i * 79) % W;
    const y =
      field.river +
      9 * Math.sin(0.027 * x + index) +
      6 * Math.cos(0.051 * x) +
      3 +
      9 * Math.sin(i * 1.7);
    if (gap(x, y) > 30) water.push([x, y]);
  }
  scenery = {
    lights,
    water,
    lava: [2, 5, 9, 14, 19].includes(index),
    spark: index === 19 ? "#ff9de9" : "#ffde72",
    leaf:
      index === 11
        ? "#ffd0dc"
        : [3, 10, 17].includes(index)
          ? "#ffba40c7"
          : "#e4ed77bc",
    snow: [1, 4, 8, 13, 18].includes(index),
    moon: index === 7 || index === 16,
  };
}

function millSails(x, y, t) {
  g.save();
  g.translate(x, y);
  g.scale(1, 0.66);
  g.rotate(0.62 + t * 0.47);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    poly(
      [
        [7, 0],
        [10, 6],
        [26, 7],
        [27, 0],
      ],
      "#fff0bd",
    );
    line(1, 0, 28, 0, "#542934", 2.3);
    line(11, 0, 11, 6, "#a95a30", 1.4);
    line(24, 0, 24, 7, "#c94226", 2);
  }
  ellipse(0, 0, 4, 4, "#492535");
  ellipse(0, -0.4, 2.5, 2.5, "#ffbf50");
  g.restore();
}

function drawScenery() {
  if (field.mill) millSails(...field.mill, reduced ? 0 : clock);
  if (reduced) return;
  const { water, lava, snow, moon, spark, leaf } = scenery;
  const t = clock;
  for (const [x, y] of water) {
    const light = Math.sin(2 * t + x) * 0.5 + 0.5;
    const u = x + 3 * Math.sin(x - t);
    if (lava) {
      const f = (t * 0.57 + x * 0.173) % 1;
      ellipse(u, y - 23 * f, 1.2 * (1 - f), 1.9 * (1 - f), spark);
    } else if (light > 0.67) {
      line(u - 3, y, u + 2, y, "#caffffab", 0.85);
      if (light > 0.95) star(u, y, 3, "#ffffffcd");
    }
  }
  for (let i = 0; i < 15; i++) {
    const f = (i * 0.618 + t * (lava ? 0.17 : 0.052)) % 1;
    const x = ((i * 71) % W) + Math.sin(t + i * 5) * 12;
    const y = ((i * 137) % 420) + (lava ? -1 : 1) * (f - 0.5) * 95;
    const r = Math.sin(Math.PI * f);
    if (snow || moon || lava)
      ellipse(
        x,
        y,
        1.5 * r,
        1.4 * r,
        snow ? "#eefcffce" : moon ? "#83ffe2" : spark,
      );
    else {
      const w = Math.sin(t * 3 + i) * 2.3;
      line(x, y, x + w, y + 2.6 * r, leaf, 1.6 * r);
    }
  }
}

function hangingBanner(x) {
  const y = 474;
  poly(
    [
      [x - 9, y],
      [x + 9, y],
      [x + 9, y + 19],
      [x, y + 25],
      [x - 9, y + 19],
    ],
    "#241d32",
  );
  poly(
    [
      [x - 8, y],
      [x + 8, y],
      [x + 8, y + 18],
      [x, y + 23],
      [x - 8, y + 18],
    ],
    banner.color,
  );
  poly(
    [
      [x - 6, y + 1],
      [x + 6, y + 1],
      [x + 6, y + 17],
      [x, y + 21],
      [x - 6, y + 17],
    ],
    fade(x - 6, y, x + 6, y, "#122139", "#294568", "#122139"),
  );
  poly(
    [
      [x - 5, y + 7],
      [x - 2, y + 10],
      [x, y + 6],
      [x + 2, y + 10],
      [x + 5, y + 7],
      [x + 3.5, y + 14],
      [x - 3.5, y + 14],
    ],
    banner.color,
  );
  line(x - 9, y, x + 9, y, "#ffdb85", 2);
}

// Paint the masonry once at 2x. Six unoccupied sites can share the same
// transparent tile instead of rebuilding paths and gradients every frame.
function createPad() {
  const pad = document.createElement("canvas");
  pad.width = 136;
  pad.height = 112;
  const c = pad.getContext("2d");
  c.setTransform(2, 0, 0, 1.48, 68, 52);
  function disc(r, dy, color) {
    c.beginPath();
    c.arc(0, dy, r, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  disc(27, 4, "#192231");
  disc(26, 2, "#67514a");
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    c.beginPath();
    c.moveTo(0, -3);
    c.arc(0, -3, 26, a + 0.018, a + tau / 12 - 0.018);
    c.closePath();
    c.fillStyle = ["#a5937e", "#d8c5a0", "#b29c87", "#c7af90"][i % 4];
    c.fill();
  }
  disc(22, -3, "#362631");
  disc(20.5, -4, "#ce8e38");
  disc(20, -5, "#ffe2a0");
  const enamel = c.createLinearGradient(-14, -18, 12, 9);
  enamel.addColorStop(0, "#236967");
  enamel.addColorStop(1, "#112534");
  disc(18, -5, enamel);
  c.lineCap = "round";
  for (const [y, col] of [
    [-3, "#09292e"],
    [-5, "#ffecb3"],
  ]) {
    c.strokeStyle = col;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-8, y);
    c.lineTo(8, y);
    c.moveTo(0, y - 10);
    c.lineTo(0, y + 10);
    c.stroke();
  }
  return pad;
}
const buildPad = createPad();

// Stamp only rerouted sections into the terrain cache. The old tracks remain
// as scenery. Moving markers identify the current attack routes.
function paveBends() {
  for (const [i, r] of field.lanes.entries()) {
    if (!travelPace.has(r)) continue;
    const base = originalRoads.lanes[i];
    for (let j = 1; j < depths.length; j++) {
      if (base[j] === r[j] && base[j - 1] === r[j - 1]) continue;
      const x = r[j - 1],
        y = depths[j - 1],
        dx = r[j] - x,
        dy = depths[j] - y;
      const len = Math.hypot(dx, dy);
      g.save();
      g.translate(x, y);
      g.rotate(Math.atan2(dy, dx));
      for (const [width, col] of [
        [33, "#171f2580"],
        [29, "#44342d"],
        [26, "#b69a73"],
        [22, "#786451"],
      ])
        line(0, 0, len, 0, col, width);
      for (let k = 0; k < len - 3; k += 10) {
        for (let m = 0; m < 3; m++) {
          tile(
            k + (m % 2) * 4,
            -10 + m * 7,
            9,
            6,
            1,
            ["#aa8e6f", "#8f765e", "#a78868", "#967a61"][(k / 10 + m + j) % 4],
          );
        }
      }
      g.restore();
    }
  }
}
function paintApproach() {
  if (ended || shop.open || $("workshop").open) return;
  for (const r of field.lanes) {
    if (active && !travelPace.has(r)) continue;
    const start = reduced ? 0 : (clock * 14) % 94;
    for (let y = 56 + start; y < 400; y += 94) {
      const x = laneX(r, y);
      g.save();
      g.translate(x, y);
      g.rotate(-Math.atan2(laneX(r, y + 4) - laneX(r, y - 4), 8));
      g.globalAlpha = active ? 0.45 : 0.8;
      for (const [c, w] of [
        ["#241d1d99", 5],
        ["#ffebad", 2],
      ]) {
        line(-5, -3, 0, 1, c, w);
        line(0, 1, 5, -3, c, w);
      }
      g.restore();
    }
  }
}
