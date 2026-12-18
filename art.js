"use strict";
// Original canvas artwork. Coordinates use the 420 × 530 playfield.
const ink = "#171c2b",
  brass = "#ffcc69";
function fade(x, y, u, v, ...colors) {
  const f = g.createLinearGradient(x, y, u, v);
  colors.forEach((c, i) => f.addColorStop(i / (colors.length - 1), c));
  return f;
}
function halo(x, y, r, c) {
  const f = g.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, c);
  f.addColorStop(1, c.slice(0, 7) + "00");
  rect(x - r, y - r, r * 2, r * 2, f);
}
function tile(x, y, w, h, r, c) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = c;
  g.fill();
}
function tree(x, y, size, ice) {
  g.save();
  g.translate(x, y);
  g.scale(size, size);
  ellipse(6, 1, 18, 8, "#08172a66");
  rect(-3, -13, 6, 14, "#422938");
  for (let i = 0; i < 3; i++) {
    const w = 19 - i * 4,
      b = -5 - i * 12;
    const foliage = [
      [0, b - 26],
      [-w, b - 2],
      [-w * 0.5, b - 4],
      [-w * 0.62, b + 1],
      [0, b + 5],
      [w * 0.5, b],
      [w * 0.42, b - 3],
      [w, b - 2],
    ];
    poly(
      foliage,
      fade(
        -w,
        b,
        w,
        b,
        ice ? "#98cddb" : "#8eb34f",
        ice ? "#3c7091" : "#36704b",
        "#142e3a",
      ),
    );
    poly(
      [
        [0, b - 26],
        [-w, b - 2],
        [-5, b - 10],
        [0, b - 6],
      ],
      ice ? "#ecffff" : "#82ad56",
    );
    poly(
      [
        [0, b - 26],
        [w, b - 2],
        [w * 0.45, b - 5],
        [1, b - 10],
      ],
      ice ? "#89baca" : "#1a4a42",
    );
  }
  g.restore();
}
function rock(x, y, r, fire) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  ellipse(2, 1, 12, 5, "#0a101e66");
  poly(
    [
      [-10, 0],
      [-7, -10],
      [2, -15],
      [10, -8],
      [11, 1],
      [2, 4],
    ],
    fire ? "#322437" : "#465267",
  );
  poly(
    [
      [-10, 0],
      [-7, -10],
      [2, -15],
      [0, -4],
    ],
    fire ? "#9a4542" : "#879197",
  );
  poly(
    [
      [-7, -10],
      [2, -15],
      [10, -8],
      [0, -6],
    ],
    fire ? "#dc7041" : "#c2c3ac",
  );
  if (fire) {
    line(-6, -8, 0, -5, "#ffb13c", 1);
    line(0, -5, 3, 2, "#ef5831", 1);
  }
  g.restore();
}
function landscape() {
  seed = 173;
  const ice = field === maps[1],
    fire = field === maps[2];
  const palette = ice
    ? ["#6a94be", "#b4e0e7", "#6e99b9"]
    : fire
      ? ["#4a293d", "#964831", "#51283b"]
      : ["#24554b", "#83a655", "#386d47"];
  rect(-20, -20, 460, 570, fade(20, 0, 320, 500, ...palette));
  for (let i = 0; i < 320; i++)
    halo(
      rand() * W,
      rand() * H,
      12 + rand() * 52,
      rand() < 0.5 ? "#0e19382a" : "#ffee9226",
    );
  for (let i = 0; i < 2700; i++) {
    const x = rand() * W,
      y = rand() * H;
    ellipse(
      x,
      y,
      1 + rand() * 5,
      0.5 + rand() * 2,
      rand() < 0.5 ? "#08143019" : "#ffffbc26",
    );
    if (i % 4 === 0) {
      line(x, y, x + 2, y - 4, "#19263742", 1.5);
      line(x, y, x - 2, y - 3, fire ? "#ff9d46a0" : "#f9ffb27a", 1.5);
    }
  }
  // A continuous verge, inset shoulders and a cobbled centre.
  const colors = ice
    ? ["#304d73", "#c8f6fb", "#7496b5", "#85aec7"]
    : fire
      ? ["#361631", "#ffa239", "#71323a", "#aa5341"]
      : ["#1e433b", "#bbac69", "#936344", "#c79158"];
  g.lineJoin = "round";
  [53, 48, 44, 36].forEach((width, i) => {
    g.lineWidth = width;
    g.strokeStyle = colors[i];
    for (const route of field.lanes) {
      traceRoad(g, route);
      g.stroke();
    }
  });
  for (const route of field.lanes) {
    for (let y = 2; y < 475; y += 6) {
      const x = laneX(route, y);
      for (let k = -2; k <= 2; k++) {
        const u = x + k * 8 + rand() * 2 - 1,
          v = y + rand() * 3;
        const w = 4 + rand() * 4;
        tile(u - w / 2, v, w, 3.5, 1.6, "#391c302f");
        tile(
          u - w / 2,
          v - 1,
          w,
          3.4,
          1.6,
          rand() > 0.55 ? "#fff2c33b" : "#fffad320",
        );
      }
      for (const side of [-1, 1]) {
        const u = x + side * (26 + rand() * 6);
        if (field.lanes.some((path) => Math.abs(laneX(path, y) - u) < 24))
          continue;
        if (rand() < 0.12) rock(u, y, 0.24 + rand() * 0.35, fire);
        else ellipse(u, y, 2, 1, fire ? "#ffc33f" : "#e7e997");
      }
    }
  }
  for (let y = 4; y < 550; y += 9) {
    for (let j = 0; j < 9; j++) {
      const x = rand() * W;
      if (
        field.lanes.some((route) => Math.abs(laneX(route, y) - x) < 47) ||
        field.sites.some(
          ([sx, sy]) => Math.abs(sx - x) < 42 && y > sy - 30 && y < sy + 64,
        )
      )
        continue;
      if (fire || rand() < 0.18) rock(x, y, rand() * 0.9 + 0.5, fire);
      else if (rand() < 0.28) tree(x, y, 0.4 + rand() * 0.55, ice);
      else {
        ellipse(x, y, 9, 4, "#1016314d");
        for (let k = 0; k < 4; k++)
          ellipse(
            x - 7 + rand() * 14,
            y - rand() * 6,
            5,
            4,
            ice ? "#e1ffff" : "#528142",
          );
        for (let k = 0; k < 3; k++)
          ellipse(
            x - 6 + rand() * 12,
            y - rand() * 8,
            1.6,
            1.6,
            ice ? "white" : "#ffcb62",
          );
      }
    }
    for (const x of [rand() * 20, 400 + rand() * 20]) {
      if (fire) rock(x, y, 1 + rand() * 1.7, true);
      else if (y % 2) tree(x, y, 0.6 + rand() * 0.65, ice);
    }
  }
  const shade = g.createRadialGradient(210, 252, 110, 210, 252, 320);
  shade.addColorStop(0, "#0a182600");
  shade.addColorStop(1, "#061328b0");
  rect(-20, -20, 460, 570, shade);
}
function wall(x, y, w, h) {
  rect(x, y, w, h, ink);
  for (let i = 0; i < h / 9; i++) {
    for (let j = 0; j < w; j += 18) {
      const left = x + j + (i % 2 ? 9 : 0);
      tile(
        left,
        y + i * 9,
        Math.min(17, x + w - left),
        8,
        1,
        fade(
          left,
          y + i * 9,
          left,
          y + i * 9 + 8,
          "#c1c4bb",
          "#8892a0",
          "#626479",
        ),
      );
    }
  }
  for (let j = 0; j < w - 6; j += 17) {
    rect(x + j, y - 9, 11, 10, "#767e91");
    rect(x + j, y - 10, 11, 3, "#e1dfca");
  }
}
function castle() {
  ellipse(210, 512, 174, 21, "#0b1129aa");
  wall(84, 462, 252, 54);
  for (const x of [80, 340, 157, 263]) {
    const y = x === 80 || x === 340 ? 443 : 460;
    tile(x - 20, y, 40, 519 - y, 5, ink);
    tile(
      x - 18,
      y,
      36,
      516 - y,
      4,
      fade(x - 18, y, x + 18, y, "#777f8e", "#e1d6b7", "#98999a", "#50576d"),
    );
    for (let i = y + 5; i < 514; i += 13)
      line(x - 17, i, x + 17, i, "#35324a55", 1);
    for (const a of [-8, 5]) {
      tile(x + a, y + 11, 5, 15, 2, ink);
      rect(x + a + 1, y + 14, 2, 9, "#ffb142");
    }
    line(x, y - 29, x, y - 49, brass, 2);
    poly(
      [
        [x, y - 48],
        [x + 22, y - 44],
        [x + 13, y - 39],
        [x + 19, y - 35],
        [x, y - 36],
      ],
      banner.color,
    );
    for (let j = 0; j < 3; j++) {
      const b = y - j * 9,
        w = 25 - 6 * j;
      poly(
        [
          [x - w, b],
          [x, b - 22],
          [x + w, b],
          [x, b + 6],
        ],
        "#172c4c",
      );
      poly(
        [
          [x - w, b],
          [x, b - 22],
          [x, b + 2],
        ],
        "#4d91bd",
      );
      poly(
        [
          [x, b - 22],
          [x + w, b],
          [x, b + 2],
        ],
        "#29517b",
      );
      line(x - w, b, x, b + 3, "#9ddcf2", 1);
    }
    ellipse(x, y - 39, 3, 3, brass);
  }
  tile(183, 468, 54, 55, 22, "#dfc69c");
  tile(186, 470, 48, 54, 21, ink);
  for (let x = 191; x < 232; x += 6) line(x, 487, x, 519, "#9e6746", 4);
  for (const y of [495, 511]) line(189, y, 231, y, "#342538", 4);
  for (const x of [178, 242]) {
    line(x, 481, x, 497, ink, 4);
    halo(x, 480, 20, "#ffb226ce");
    ellipse(x, 480, 3, 6, "#fff39d");
  }
}
function healthBar() {
  tile(171, 519, 78, 8, 4, ink);
  tile(173, 521, (74 * hp) / 100, 4, 2, hp > 35 ? "#8dffae" : "#ff8566");
}
function drawSlot(s, icon = false) {
  const { x, y, level: l, type } = s;
  g.save();
  g.translate(x, y);
  ellipse(4, 8, 28, 13, "#09192f75");
  if (!type) {
    ellipse(0, 1, 24, 17, "#2b2930");
    ellipse(0, -2, 24, 16, "#d6be88");
    ellipse(0, -3, 20, 13, "#36464a");
    for (const a of [0, Math.PI / 2, Math.PI, Math.PI * 1.5])
      ellipse(Math.cos(a) * 22, -2 + Math.sin(a) * 14, 2, 2, "#fff1b1");
    line(-7, -3, 7, -3, "#fff0bc", 3);
    line(0, -10, 0, 4, "#fff0bc", 3);
    g.restore();
    return;
  }
  const c = types[type].color;
  const top = -18 - l * 2;
  const trim = l >= 5 ? brass : l >= 3 ? c : "#bbb9ad";
  ellipse(0, 1, 22, 13, ink);
  tile(
    -17,
    top,
    34,
    -top + 5,
    5,
    fade(-17, 0, 17, 0, "#54597a", "#babacc", "#757d93", "#394361"),
  );
  for (let i = 0; i < l; i++) rect(-17, 1 - i * 5, 34, 2, trim);
  for (const side of [-1, 1]) {
    rect(side * 14 - 3, top + 3, 6, -top + 2, ink);
    rect(side * 14 - 2, top + 3, 3, -top + 1, trim);
    if (l >= 3)
      poly(
        [
          [side * 14 - 5, top],
          [side * 14, top - 15],
          [side * 14 + 5, top],
        ],
        trim,
      );
  }
  ellipse(0, top + 3, 21, 11, ink);
  ellipse(0, top, 21, 10, trim);
  ellipse(0, top, 18, 8, "#273248");
  g.translate(0, top - 3);
  if (l === 5) halo(0, 0, 35, c + "af");
  g.scale(0.95 + l * 0.055, 0.95 + l * 0.055);
  if (type === "frost" || type === "storm") {
    const ice = type === "frost";
    halo(0, -5, 22, c + "cc");
    for (const side of [-1, 1]) {
      line(side * 7, 3, side * 13, -8, trim, 4);
      ellipse(side * 13, -8, 3, 3, c);
    }
    if (ice) {
      for (const x of [-8, 8, 0]) {
        const y = x ? 0 : -9;
        poly(
          [
            [x - 6, y - 5],
            [x, y - 18],
            [x + 6, y - 5],
            [x, y + 7],
          ],
          "#219ccb",
        );
        poly(
          [
            [x - 6, y - 5],
            [x, y - 18],
            [x, y + 5],
          ],
          "#e7ffff",
        );
        poly(
          [
            [x, y - 18],
            [x + 6, y - 5],
            [x, y - 3],
          ],
          c,
        );
      }
    } else {
      ellipse(0, -8, 12, 12, "#321454");
      ellipse(
        0,
        -9,
        10,
        10,
        fade(-6, -18, 6, 0, "#f2aeff", "#973adb", "#4e267e"),
      );
      poly(
        [
          [3, -21],
          [-7, -7],
          [0, -7],
          [-3, 3],
          [8, -11],
          [2, -11],
        ],
        "white",
      );
    }
  } else {
    g.rotate(s.angle);
    g.translate(-s.kick * 4, 0);
    if (type === "cannon") {
      for (const dy of l === 5 ? [-6, 6] : [0]) {
        const thick = l === 5 ? 5 : 8;
        tile(
          -11,
          dy - thick,
          34,
          thick * 2,
          4,
          fade(0, dy - thick, 0, dy + thick, ink, "#9eaab8", "#404960", ink),
        );
        for (const u of [-5, 14]) rect(u, dy - thick, 3, thick * 2, c);
        ellipse(22, dy, 4, thick + 1, "#986345");
        ellipse(23, dy, 3, thick - 1, ink);
      }
    } else {
      const heavy = type === "ballista";
      for (const k of [-1, 1]) {
        line(-11, 0, 7, k * 15, ink, heavy ? 8 : 4);
        line(-11, 0, 7, k * 15, heavy ? "#9a5736" : "#ffda75", heavy ? 5 : 2);
        line(7, k * 15, 12, k * 8, c, heavy ? 5 : 3);
        line(7, k * 15, -14, 0, "#fffad4", 1.4);
      }
      line(-12, 0, 17, 0, ink, 6);
      line(-12, 0, 17, 0, c, 3);
      poly(
        [
          [24, 0],
          [13, -6],
          [13, 6],
        ],
        c,
      );
    }
  }
  g.restore();
  if (!icon) {
    tile(x - 14, y + 2, 28, 15, 5, ink);
    g.font = "bold 12px system-ui";
    g.textAlign = "center";
    g.fillStyle = trim;
    g.fillText("L" + l, x, y + 14);
    if (!active) {
      ellipse(x - 19, y - 21, 10, 10, ink);
      g.fillStyle = "#ffdc89";
      g.fillText(slots.indexOf(s) + 1, x - 19, y - 17);
    }
  }
}
// Cache animated poses instead of rebuilding paths for every enemy each frame.
const poses = new Map();
function makePose(kind, frame, chilled) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 128;
  const original = g;
  g = sprite.getContext("2d");
  g.setTransform(2, 0, 0, 2, 64, 76);
  const beat = Math.sin((frame * Math.PI) / 4),
    king = kind === "boss",
    guard = kind === "guard",
    brute = kind === "brute";
  const color = chilled
    ? "#6edfff"
    : {
        raider: "#ee5340",
        brute: "#b94557",
        boss: "#ad2d6d",
        runner: "#ffa334",
        swarm: "#9bd353",
        guard: "#6482ac",
        bat: "#b06ae5",
        wyvern: "#f26636",
      }[kind];
  const steel = fade(-10, 0, 10, 0, "#455574", "#e2d9b8", "#798198", "#30374e");
  if (units[kind].air) {
    line(0, 3, 4, -15, color, 3);
    line(4, -15, 0, -20, ink, 2);
    for (const sign of [-1, 1]) {
      g.save();
      g.scale(sign, 1);
      const y = -10 + beat * 9;
      poly(
        [
          [0, 0],
          [12, y - 6],
          [28, y - 1],
          [21, y + 5],
          [17, y + 2],
          [11, 6],
          [6, 4],
          [2, 9],
        ],
        ink,
      );
      poly(
        [
          [2, 0],
          [12, y - 4],
          [24, y],
          [17, y + 1],
          [11, 3],
        ],
        color,
      );
      line(4, 0, 12, y - 4, "#ffd5a1", 1.4);
      line(12, y - 4, 12, 3, ink, 1);
      g.restore();
    }
    ellipse(0, -2, 6, 10, color);
    ellipse(0, 4, 7, 6, ink);
    for (const x of [-3, 3]) {
      ellipse(x, 4, 1.5, 1, "#ffdc70");
      poly(
        [
          [x, 7],
          [x + 2, 7],
          [x, 11],
        ],
        "white",
      );
    }
  } else {
    for (const k of [-1, 1]) {
      line(k * 4, -4, k * 5, 4 + k * beat * 3, ink, 5);
      line(k * 4, 4 + k * beat * 3, k * 7, 4 + k * beat * 3, "#653938", 3);
    }
    g.translate(0, Math.abs(beat) * 1.5);
    poly(
      [
        [-6, -18],
        [6, -18],
        [12, 1],
        [-12, 1],
      ],
      "#461f39",
    );
    tile(-8, -16, 16, 16, 5, color);
    rect(-8, -6, 16, 3, ink);
    rect(-2, -6, 4, 3, brass);
    for (const x of [-8, 8]) ellipse(x, -11, 4, 5, steel);
    const swing = beat * 3;
    line(9, -7, 16, -19 + swing, ink, 5);
    line(10, -9, 16, -19 + swing, "#fbedd5", 3);
    line(7, -14, 14, -10, brass, 2);
    if (king || brute)
      poly(
        [
          [10, -22],
          [20, -25],
          [23, -16],
          [15, -14],
        ],
        steel,
      );
    ellipse(0, -17, 10, 10, ink);
    ellipse(0, -18, 9, 9, king || guard || brute ? steel : color);
    tile(-7, -20, 14, 8, 4, ink);
    for (const x of [-4, 4]) line(x, -17, x * 0.55, -16, "#ffcf66", 2);
    if (king)
      poly(
        [
          [-11, -22],
          [-13, -33],
          [-5, -28],
          [0, -37],
          [5, -28],
          [13, -33],
          [11, -22],
        ],
        brass,
      );
    else if (brute || kind === "swarm")
      for (const k of [-1, 1])
        poly(
          [
            [k * 6, -23],
            [k * 14, -29],
            [k * 10, -18],
          ],
          "#ffe3bc",
        );
    else
      poly(
        [
          [-7, -23],
          [0, -32],
          [7, -23],
        ],
        color,
      );
    if (guard || king) {
      g.translate(chilled ? -13 : -7, -7);
      poly(
        [
          [-8, -5],
          [0, -9],
          [8, -5],
          [7, 5],
          [0, 11],
          [-7, 5],
        ],
        chilled ? "#85fbff" : brass,
      );
      poly(
        [
          [-6, -4],
          [0, -6],
          [6, -4],
          [5, 4],
          [0, 8],
          [-5, 4],
        ],
        "#263656",
      );
      line(0, -4, 0, 4, "#ffeeae", 2);
      line(-3, -1, 3, -1, "#ffeeae", 2);
    }
  }
  g = original;
  return sprite;
}
const sizes = {
  raider: 0.81,
  guard: 0.96,
  swarm: 0.57,
  runner: 0.69,
  brute: 1.16,
  boss: 1.94,
  bat: 0.7,
  wyvern: 1.08,
};
function drawEnemy(e) {
  const s = sizes[e.kind],
    air = units[e.kind].air;
  const frame = reduced ? 0 : Math.floor(clock * (air ? 15 : 10) + e.phase) % 8;
  const key = e.kind + frame + (e.slow > 0 ? "i" : "");
  if (!poses.has(key)) poses.set(key, makePose(e.kind, frame, e.slow > 0));
  const y = e.y - (air ? 12 : 0);
  ellipse(e.x + 2, e.y + 4, 12 * s, 5 * s, "#08132770");
  if (e.flash > 0) g.globalCompositeOperation = "lighter";
  g.drawImage(poses.get(key), e.x - 32 * s, y - 38 * s, 64 * s, 64 * s);
  g.globalCompositeOperation = "source-over";
  if (e.hp < e.max || e.kind === "boss") {
    const top = y - (air ? 28 : 38) * s;
    rect(e.x - 12 * s, top, 24 * s, 4, ink);
    rect(e.x - 12 * s, top, (24 * s * Math.max(0, e.hp)) / e.max, 3, "#ff645b");
  }
}
function portrait(type, level) {
  const original = g;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  g = canvas.getContext("2d");
  g.setTransform(2, 0, 0, 2, 0, 0);
  drawSlot({ x: 40, y: 66, level, type, kick: 0, angle: -0.65 }, true);
  g = original;
  const img = new Image();
  img.alt = "";
  img.src = canvas.toDataURL();
  return img;
}
function towerIcons() {
  for (const button of document.querySelectorAll("[data-type]"))
    button
      .querySelector("span")
      .replaceChildren(portrait(button.dataset.type, 2));
}
