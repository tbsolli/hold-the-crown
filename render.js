"use strict";
const terrain = [];
let seed = 56;
function rand() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (let i = 0; i < 740; i++)
  terrain.push([rand() * W, rand() * H, rand(), rand()]);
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
function pine(x, y, s) {
  ellipse(x + 3 * s, y, 13 * s, 5 * s, "#0e251d77");
  rect(x - 2 * s, y - 12 * s, 4 * s, 13 * s, "#664f31");
  poly(
    [
      [x - 17 * s, y - 7 * s],
      [x, y - 43 * s],
      [x + 17 * s, y - 7 * s],
    ],
    "#173c2f",
  );
  poly(
    [
      [x - 14 * s, y - 18 * s],
      [x, y - 50 * s],
      [x + 14 * s, y - 18 * s],
    ],
    "#2a5940",
  );
  poly(
    [
      [x - 9 * s, y - 29 * s],
      [x, y - 57 * s],
      [x + 10 * s, y - 29 * s],
    ],
    "#3d7450",
  );
}
function castle() {
  ellipse(210, 509, 104, 22, "#101c16a0");
  rect(130, 466, 160, 48, "#747d71");
  rect(130, 463, 160, 12, "#a6aea0");
  for (let i = 0; i < 9; i++) {
    let x = 130 + i * 18;
    rect(x, 454, 11, 13, "#b6bcb0");
    rect(x, 464, 11, 3, "#747a6f");
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 8; i++) {
      let x = 133 + i * 20 + (j % 2) * 8;
      line(x, 480 + j * 11, x + 13, 480 + j * 11, "#5d695f", 1.4);
    }
  rect(187, 450, 46, 64, "#949e8f");
  rect(185, 450, 50, 8, "#bfc9b8");
  for (let i = 0; i < 4; i++) rect(185 + i * 14, 443, 9, 9, "#c0c9b8");
  g.fillStyle = "#322a1e";
  g.beginPath();
  g.moveTo(197, 514);
  g.lineTo(197, 490);
  g.arc(210, 490, 13, Math.PI, 0);
  g.lineTo(223, 514);
  g.closePath();
  g.fill();
  for (let i = 0; i < 3; i++)
    line(202 + i * 6, 488, 202 + i * 6, 514, "#745238", 2);
  for (const x of [142, 278]) {
    rect(x - 13, 444, 26, 65, "#879489");
    rect(x - 16, 439, 32, 11, "#b8c2b7");
    poly(
      [
        [x - 20, 439],
        [x, 410],
        [x + 20, 439],
      ],
      "#733d39",
    );
    poly(
      [
        [x - 20, 439],
        [x, 410],
        [x, 439],
      ],
      "#a05647",
    );
    rect(x - 4, 466, 8, 15, "#27372d");
    line(x, 411, x, 395, "#eed69b", 2);
    poly(
      [
        [x, 396],
        [x + 15, 400],
        [x, 406],
      ],
      banner.color,
    );
  }
  rect(185, 516, 50, 5, "#25392a");
  rect(185, 516, (50 * hp) / 100, 5, hp > 35 ? "#8fd17f" : "#f26b56");
}
function drawSlot(s) {
  ellipse(s.x, s.y + 8, 25, 13, "#14281d88");
  ellipse(s.x, s.y, 23, 17, s.type ? "#b3a17c" : "#729161");
  ellipse(s.x, s.y, 19, 13, s.type ? "#776c50" : "#253d2b");
  if (!s.type) {
    g.strokeStyle = "#cbd68a";
    g.lineWidth = 1.5;
    g.setLineDash([4, 4]);
    g.beginPath();
    g.ellipse(s.x, s.y, 20, 15, 0, 0, 7);
    g.stroke();
    g.setLineDash([]);
    line(s.x - 6, s.y, s.x + 6, s.y, "#ecdfa4", 2.8);
    line(s.x, s.y - 6, s.x, s.y + 6, "#ecdfa4", 2.8);
    return;
  }
  let t = types[s.type];
  rect(s.x - 13, s.y - 18, 26, 22, "#828c7c");
  rect(s.x - 13, s.y - 18, 7, 22, "#5e6d5e");
  rect(s.x - 16, s.y - 21, 32, 8, "#b0b8a0");
  for (let i = 0; i < 3; i++)
    rect(s.x - 15 + i * 12, s.y - 26, 8, 7, "#b8c2aa");
  ellipse(s.x, s.y - 19, 12, 7, "#474c40");
  g.save();
  g.translate(s.x, s.y - 19);
  g.rotate(s.angle);
  const scale = 1 + 0.09 * (s.level - 1);
  g.scale(scale, scale);
  if (s.level >= 3) ellipse(0, 0, 11, 11, s.level === 5 ? "#ffe08a" : t.color);
  if (s.type === "ballista") {
    for (const sign of [-1, 1]) {
      line(-10, 0, 6, sign * 12, "#473527", 5);
      line(6, sign * 12, 11, sign * 7, t.color, 3);
      line(6, sign * 12, -12, 0, "#fffcc9", 1);
    }
    line(-11, 0, 16 - 6 * s.kick, 0, "#eefbee", 3);
    poly(
      [
        [20, 0],
        [11, -5],
        [11, 5],
      ],
      t.color,
    );
  } else if (s.type === "storm") {
    ellipse(0, 0, 11, 11, "#412950");
    for (let i = 0; i < 3; i++) {
      g.rotate((2 * Math.PI) / 3);
      poly(
        [
          [6, 0],
          [12, -5],
          [16, 0],
          [12, 5],
        ],
        t.color,
      );
    }
    ellipse(0, 0, 6 + s.kick * 3, 6 + s.kick * 3, t.color);
    ellipse(-1, -2, 3, 3, "#fff");
  } else if (s.type === "arrow") {
    line(-7, 0, 16 - s.kick * 3, 0, "#d8b56b", 4);
    g.strokeStyle = "#e5c27b";
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(4, 0, 9, -1.5, 1.5);
    g.stroke();
    line(4, -9, 4, 9, "#fff0bc", 1);
  } else if (s.type === "cannon") {
    line(-3, 0, 18 - s.kick * 4, 0, "#292e2c", 10);
    line(0, -2, 17 - s.kick * 4, -2, "#768078", 3);
    ellipse(18 - s.kick * 4, 0, 3, 5, "#171e1c");
  } else {
    poly(
      [
        [-8, 0],
        [0, -12],
        [10, 0],
        [0, 12],
      ],
      "#75dce6",
    );
    poly(
      [
        [0, -12],
        [10, 0],
        [0, 2],
      ],
      "#d4ffff",
    );
  }
  g.restore();
  for (let i = 1; i < s.level; i++)
    rect(s.x - 12, s.y + 4 - i * 3, 24, 2, t.color);
  for (let i = 0; i < s.level; i++)
    ellipse(s.x - (s.level - 1) * 3 + i * 6, s.y + 9, 2.3, 2.3, t.color);
}
function drawFlier(e) {
  const dragon = e.kind === "wyvern";
  const wing = reduced ? 0 : Math.sin(clock * (dragon ? 7 : 13) + e.phase) * 7;
  const color =
    e.flash > 0
      ? "#fff"
      : e.slow > 0
        ? "#68dfff"
        : dragon
          ? "#e9724d"
          : "#c799f4";
  ellipse(e.x, e.y + 13, dragon ? 15 : 9, 4, "#10251e77");
  g.save();
  g.translate(e.x, e.y - 9);
  if (dragon) g.scale(1.42, 1.42);
  if (dragon) line(0, 0, 5, -15, color, 3);
  for (const side of [-1, 1]) {
    g.save();
    g.scale(side, 1);
    poly(
      [
        [0, -3],
        [10, -11 + wing],
        [21, -6 + wing],
        [16, 4 + wing],
        [10, 1],
        [7, 6],
        [0, 4],
      ],
      "#2c203d",
    );
    poly(
      [
        [3, -2],
        [10, -9 + wing],
        [18, -5 + wing],
        [10, -1],
        [6, 3],
      ],
      color,
    );
    poly(
      [
        [1, 0],
        [6, -7],
        [5, 3],
      ],
      color,
    );
    g.restore();
  }
  ellipse(0, 3, 5, 7, "#291932");
  for (const x of [-2, 2]) ellipse(x, 5, 1.3, 1.5, "#ffdf72");
  g.restore();
  if (e.hp < e.max) {
    rect(e.x - 11, e.y - 32, 22, 3, "#301d26");
    rect(e.x - 11, e.y - 32, (22 * e.hp) / e.max, 3, color);
  }
}
function drawEnemy(e) {
  const n =
      e.kind === "boss"
        ? 2.25
        : e.kind === "swarm"
          ? 0.7
          : e.kind === "brute"
            ? 1.45
            : e.kind === "runner"
              ? 0.83
              : 1,
    x = e.x,
    y = e.y,
    bob = Math.sin(clock * 12 + e.phase) * 2;
  ellipse(x, y + 5, 9 * n, 4 * n, "#1c201c77");
  line(
    x - 3 * n,
    y,
    x - 5 * n,
    y + 5 + Math.sin(clock * 16 + e.phase) * 3,
    "#49382c",
    3 * n,
  );
  line(
    x + 3 * n,
    y,
    x + 5 * n,
    y + 5 - Math.sin(clock * 16 + e.phase) * 3,
    "#49382c",
    3 * n,
  );
  ellipse(
    x,
    y - 4 + bob,
    7 * n,
    8 * n,
    e.flash > 0
      ? "#fff7d1"
      : e.slow > 0
        ? "#70b6d5"
        : e.kind === "brute"
          ? "#875c67"
          : "#ae5141",
  );
  ellipse(
    x,
    y - 12 * n + bob,
    5.1 * n,
    5.4 * n,
    e.flash > 0 ? "#fff9db" : "#d7b58d",
  );
  poly(
    [
      [x - 6 * n, y - 13 * n + bob],
      [x, y - 19 * n + bob],
      [x + 6 * n, y - 13 * n + bob],
    ],
    e.kind === "brute" ? "#bab1a3" : "#5e655a",
  );
  line(x + 6 * n, y - 3, x + 11 * n, y - 9, "#d4c4a3", 2.5 * n);
  if (e.kind === "boss") {
    poly(
      [
        [x - 14, y - 39],
        [x - 17, y - 52],
        [x - 6, y - 45],
        [x, y - 56],
        [x + 6, y - 45],
        [x + 17, y - 52],
        [x + 14, y - 39],
      ],
      "#ffd05e",
    );
    ellipse(x - 12, y - 6, 10, 13, "#602641");
    line(x - 12, y - 14, x - 12, y + 1, "#ffd05e", 3);
  }
  if (e.kind === "swarm") line(x - 5, y - 10, x + 5, y - 10, "#baff80", 3);
  if (e.kind === "guard") {
    const offset = e.slow > 0 ? -11 : 0;
    g.save();
    g.translate(x + offset, y - 6);
    if (e.slow > 0) g.rotate(0.75);
    poly(
      [
        [-8, -6],
        [0, -9],
        [8, -6],
        [7, 3],
        [0, 10],
        [-7, 3],
      ],
      e.slow > 0 ? "#92eaff" : "#f8ce79",
    );
    poly(
      [
        [-6, -5],
        [0, -7],
        [6, -5],
        [5, 2],
        [0, 7],
        [-5, 2],
      ],
      "#344860",
    );
    line(0, -4, 0, 3, "#fff3b9", 2);
    line(-3, -1, 3, -1, "#fff3b9", 2);
    g.restore();
  }
  if (e.kind === "boss" || e.kind === "brute" || e.hp < e.max) {
    rect(x - 10 * n, y - 25 * n, 20 * n, 3, "#3c302a");
    rect(x - 10 * n, y - 25 * n, (20 * n * e.hp) / e.max, 3, "#f18465");
  }
}
const background = document.createElement("canvas");
background.width = (W + 40) * 2;
background.height = (H + 40) * 2;
const context = background.getContext("2d");
context.setTransform(2, 0, 0, 2, 40, 40);
function paintTerrain() {
  g = context;
  rect(-20, -20, W + 40, H + 40, field.ground);
  for (const [x, y, r, s] of terrain) {
    ellipse(
      x,
      y,
      1 + r * 3,
      0.7 + r * 1.7,
      field.flecks[r > 0.6 ? 0 : r > 0.3 ? 1 : 2],
    );
    if (s > 0.975)
      ellipse(
        x,
        y,
        4,
        2,
        field === maps[1] ? "#fff" : field === maps[2] ? "#ffac55" : "#a4a27a",
      );
  }
  g.lineJoin = "round";
  field.road.forEach((color, i) => {
    g.strokeStyle = color;
    g.lineWidth = [53, 45, 36][i];
    for (const route of field.lanes) {
      traceRoad(g, route);
      g.stroke();
    }
  });
  for (let i = 0; i < 19; i++) {
    const y = 45 + i * 25;
    for (const x of [15, 405]) {
      const scale = 0.67 + (i % 3) * 0.1;
      if (field === maps[2]) {
        poly(
          [
            [x - 19, y],
            [x - 6, y - 38],
            [x + 10, y - 24],
            [x + 18, y + 4],
          ],
          "#332536",
        );
        poly(
          [
            [x - 6, y - 38],
            [x + 10, y - 24],
            [x + 3, y],
          ],
          "#93463c",
        );
        line(x - 8, y - 21, x - 11, y - 10, "#ff8942", 2);
      } else {
        pine(x, y, scale);
        if (field === maps[1])
          poly(
            [
              [x - 12 * scale, y - 39 * scale],
              [x, y - 58 * scale],
              [x + 12 * scale, y - 39 * scale],
              [x, y - 43 * scale],
            ],
            "#edfafa",
          );
      }
    }
  }
  if (field === maps[0])
    for (const [x, y] of [
      [135, 110],
      [285, 110],
      [45, 265],
      [375, 265],
      [63, 410],
      [357, 410],
    ])
      pine(x, y, 0.75);
  g = C.getContext("2d");
}
paintTerrain();
function render() {
  g.setTransform(C.width / W, 0, 0, C.height / H, 0, 0);
  g.clearRect(0, 0, W, H);
  g.save();
  if (!reduced && shake > 0)
    g.translate(rnd(-shake, shake) * 0.32, rnd(-shake, shake) * 0.32);
  g.drawImage(background, -20, -20, W + 40, H + 40);
  for (const t of slots) drawSlot(t);
  let boss;
  for (const e of enemies)
    if (e.kind === "boss") boss = e;
    else if (!e.air) drawEnemy(e);
  if (boss) drawEnemy(boss);
  castle();
  for (const e of enemies) if (e.air) drawFlier(e);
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
      let a = Math.atan2(p.target.y - p.y, p.target.x - p.x);
      line(
        p.x - Math.cos(a) * 14,
        p.y - Math.sin(a) * 14,
        p.x,
        p.y,
        p.color,
        3,
      );
      ellipse(p.x, p.y, 3, 3, "#fff9dc");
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
    rect(65, 44, 290, 30, boss.windup > 0 ? "#812c29" : "#351d2c");
    g.font = "bold 15px system-ui";
    g.textAlign = "center";
    g.fillStyle = "#ffedbb";
    g.fillText(
      boss.windup > 0
        ? "Use Meteor to interrupt · " + Math.ceil(boss.windup) + " s"
        : boss.stun > 0
          ? "Storm King stunned"
          : "Storm King · " + Math.ceil(boss.hp) + " HP",
      210,
      64,
    );
    rect(65, 74, (290 * boss.hp) / boss.max, 4, "#ffc452");
  }
  if (paused && !ended) {
    rect(0, 0, W, H, "#0d1a1477");
    g.font = "bold 30px Georgia";
    g.textAlign = "center";
    g.fillStyle = "#ffe4a5";
    g.fillText("PAUSED", 210, 265);
  }
}
let hudClock = 0;
function frame(now) {
  let dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
  last = now;
  if (!paused && !ended) step(dt * speed);
  render();
  hudClock += dt;
  if (hudClock > 0.12) {
    updateHUD();
    hudClock = 0;
  }
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
