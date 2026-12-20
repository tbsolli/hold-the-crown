"use strict";
function unitSheet(kind) {
  if (corruptedRows.includes(kind)) return dusk.corruption;
  return frontierRows.includes(kind) ? dusk.frontier : dusk.units;
}
function unitRow(kind) {
  if (corruptedRows.includes(kind)) return corruptedRows.indexOf(kind);
  return frontierRows.includes(kind)
    ? frontierRows.indexOf(kind)
    : unitRows.indexOf(units[kind].model || kind);
}
function paintWeather() {
  const weather = climate();
  if (!weather) return;
  const sky = weather[0];
  const night = sky === "Night";
  rect(
    0,
    0,
    W,
    H,
    {
      Rain: "#1f436839",
      Snow: "#bfdfff32",
      Night: "#07113a73",
      Dusk: "#fc702526",
    }[sky],
  );
  const t = reduced ? 0 : clock;
  if (night || sky === "Dusk") {
    for (const path of field.lanes) {
      for (const y of [116, 256, 356]) {
        const x = laneX(path, y) + (path[0] < 210 ? -26 : 26);
        halo(x, y - 9, 30 + 3 * Math.sin(t * 4 + x), "#ff9e3999");
      }
    }
  }
  if (reduced) return;
  for (let i = 0; i < 40; i++) {
    const y =
      (i * 107 + t * (sky === "Rain" ? 275 : sky === "Snow" ? 36 : 12)) % H;
    const x =
      (i * 79 + W + Math.sin(i + t) * 9 - (sky === "Rain" ? y * 0.23 : 0)) % W;
    if (sky === "Rain") line(x, y, x - 2.8, y + 12, "#c1e3ff75", 1.1);
    else if (sky === "Snow")
      ellipse(x, y, 1 + (i % 2), 1 + (i % 2), "#ffffffaf");
    else if (i < 17)
      ellipse(x, H - y, 1.6, 1.6, night ? "#a3f5bbda" : "#ffd181b9");
  }
}
function drawGuard(s) {
  const { x, y } = s;
  const fighting = s.target && !s.target.dead;
  const frame = reduced ? 0 : fighting ? Math.floor(clock * 12) % 8 : 0;
  ellipse(x, y, 12, 6, "#10202899");
  ellipse(x, y - 1, 10, 4, "#53f5bc88");
  if (fighting) {
    line(x, y - 10, s.target.x, s.target.y - 6, "#ffdd8880", 2);
    if (!reduced && s.cool > 0.6)
      star(s.target.x, s.target.y - 7, 8, "#fff8cd");
  }
  g.drawImage(
    dusk.frontier,
    frame * 128,
    4 * 128,
    128,
    128,
    x - 35,
    y - 50,
    70,
    70,
  );
  tile(x - 10, y, 20, 4, 2, ink);
  rect(x - 9, y + 1, (18 * s.hp) / s.max, 2, "#77ffbe");
}
function drawGuards() {
  if (ended) return;
  if (active) {
    for (const s of soldiers) if (s.hp > 0) miniature(s, drawGuard);
  } else {
    for (let i = 0; i < soldierCount(); i++)
      miniature({ ...postFor(i), hp: 1, max: 1 }, drawGuard);
  }
}
function frontIntel(list) {
  const climateInfo = climate();
  const row = document.createElement("div");
  row.style.color = "#9be4cb";
  row.textContent =
    soldierCount() +
    (soldierCount() === 1 ? " soldier" : " soldiers") +
    " · Lane " +
    (assignedLane() + 1) +
    " · " +
    (climateInfo?.[0] || "Clear");
  if (wave % 4 === 0)
    row.textContent += " · Mid-wave " + climateInfo[1] + ". " + climateInfo[2];
  list.append(row);
}
function updateCouncil() {
  const ready = badgesReady();
  $("councilButton").textContent =
    "War Council" +
    (ready
      ? " · " + ready + (ready === 1 ? " reward" : " rewards")
      : unspent()
        ? " · " +
          unspent() +
          (unspent() === 1 ? " talent point" : " talent points")
        : "");
  $("medalButton").hidden = !ready;
  $("medalButton").textContent = "✦ Claim honors · " + ready + " available";
}
function warButton(name, action, selected) {
  const b = document.createElement("button");
  b.textContent = name;
  b.disabled = active;
  if (selected !== undefined) b.setAttribute("aria-pressed", selected);
  b.onclick = () => {
    if (!active) action();
  };
  return b;
}
function warNote(body, text) {
  const n = document.createElement("small");
  n.textContent = text;
  body.append(n);
}
function warGroup(body) {
  const group = document.createElement("div");
  group.className = "warGroup";
  body.append(group);
  return group;
}
function postMap() {
  const map = document.createElement("canvas");
  map.width = 840;
  map.height = 340;
  const c = map.getContext("2d");
  c.drawImage(
    dusk["map" + maps.indexOf(field)],
    0,
    0,
    840,
    1060,
    0,
    0,
    840,
    340,
  );
  c.fillStyle = "#081e2880";
  c.fillRect(0, 0, 840, 340);
  for (const [i, route] of field.lanes.entries()) {
    c.strokeStyle = i === assignedLane() ? "#94ffcc" : "#fff1ce95";
    c.lineWidth = i === assignedLane() ? 7 : 4;
    c.beginPath();
    for (let y = 35; y < 464; y += 4) c.lineTo(laneX(route, y) * 2, y * 0.64);
    c.stroke();
    const x = laneX(route, 35) * 2;
    c.fillStyle = "#081e28";
    c.beginPath();
    c.arc(x, 29, 26, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffde89";
    c.font = "bold 34px Barlow,system-ui";
    c.textAlign = "center";
    c.fillText(i + 1, x, 41);
  }
  for (let i = 0; i < soldierCount(); i++) {
    const { x, y } = postFor(i);
    c.drawImage(
      dusk.frontier,
      0,
      512,
      128,
      128,
      x * 2 - 48,
      y * 0.64 - 66,
      96,
      96,
    );
  }
  map.setAttribute(
    "aria-label",
    "Lane " +
      (assignedLane() + 1) +
      ", " +
      (formation ? "rear" : "middle") +
      " deployment",
  );
  return map;
}
function renderCouncil(section) {
  const body = $("warBody");
  body.replaceChildren();
  for (const b of $("warTabs").children)
    b.setAttribute("aria-pressed", b.dataset.section === section);
  if (active) warNote(body, "Orders are locked during battle.");
  if (section === "post") {
    const heading = document.createElement("strong");
    heading.textContent =
      soldierCount() +
      (soldierCount() === 1 ? " soldier" : " soldiers") +
      " · Lane " +
      (assignedLane() + 1);
    body.append(heading, postMap());
    const lanes = warGroup(body);
    for (let i = -1; i < field.lanes.length; i++)
      lanes.append(
        warButton(
          i < 0 ? "Auto" : "Lane " + (i + 1),
          () => {
            guardLane = i;
            renderCouncil(section);
          },
          guardLane === i,
        ),
      );
    const rows = warGroup(body);
    for (const [i, name] of ["Middle", "Rear"].entries())
      rows.append(
        warButton(
          name,
          () => {
            formation = i;
            renderCouncil(section);
          },
          formation === i,
        ),
      );
    warNote(
      body,
      "Auto follows the marked assault each wave. Each soldier stops one ground foe. Bosses, rams and flyers pass through.",
    );
    warNote(
      body,
      "Return time " +
        (trained(0, 2) ? 4 : 6) +
        "s · Upgrade Barracks in Kingdom for more troops and health.",
    );
  } else if (section === "skills") {
    const header = document.createElement("strong");
    header.textContent = unspent() + " of " + capacity() + " points free";
    body.append(header);
    const next = thresholds[capacity()];
    warNote(
      body,
      next
        ? "Next point at " +
            next +
            " campaign stars · " +
            kingdom.stars +
            " earned"
        : "All six points unlocked",
    );
    const tree = warGroup(body);
    disciplines.forEach(([name, ...levels], i) => {
      const col = document.createElement("div");
      col.textContent = name;
      tree.append(col);
      levels.forEach(([title, detail], j) => {
        const rank = kingdom.talents[i];
        const b = warButton(
          (rank > j ? "✓ " : "") + title,
          () => {
            if (!unspent() || kingdom.talents[i] !== j) return;
            kingdom.talents[i]++;
            saveKingdom();
            updateCouncil();
            cue("upgrade");
            renderCouncil(section);
          },
          rank > j,
        );
        b.disabled = active || j !== rank || !unspent();
        warNote(b, detail);
        col.append(b);
      });
    });
    const resetButton = warButton("Refund all points · Free", () => {
      kingdom.talents.fill(0);
      saveKingdom();
      updateCouncil();
      renderCouncil(section);
    });
    resetButton.disabled = active || unspent() === capacity();
    body.append(resetButton);
  } else {
    warNote(body, "Permanent achievements · Claim each reward once.");
    for (const [key, [name, goal, stone, iron]] of Object.entries(trophies)) {
      const state = kingdom.awards[key];
      const b = warButton(
        name + " · " + (state === 2 ? "Claimed" : state ? "Claim" : "Locked"),
        () => {
          claim(key);
          updateCouncil();
          renderCouncil(section);
        },
        state === 1,
      );
      b.disabled = active || state !== 1;
      warNote(b, goal + " · " + stone + " stone + " + iron + " iron");
      body.append(b);
    }
  }
}
function openCouncil(section) {
  renderCouncil(section);
  $("council").showModal();
}
for (const b of $("warTabs").children)
  b.onclick = () => renderCouncil(b.dataset.section);
$("ordersButton").onclick = () => openCouncil("post");
$("councilButton").onclick = () =>
  openCouncil(badgesReady() ? "awards" : unspent() ? "skills" : "post");
$("medalButton").onclick = () => openCouncil("awards");
$("leaveCouncil").onclick = () => {
  $("council").close();
  if ($("intel").open) {
    $("intel").close();
    $("planning").click();
  }
};

function paintChampion() {
  if (!hero || ended) return;
  const c = champion,
    id = heroes.indexOf(hero);
  if (c.moving) {
    line(c.x, c.y, c.tx, c.ty, hero.color + "80", 1.5);
    ellipse(c.tx, c.ty, 9, 5, hero.color);
    ellipse(c.tx, c.ty, 6, 3, ink);
  }
  if (c.moving || !active) {
    g.beginPath();
    g.arc(c.x, c.y, championRange(kits[id]), 0, 2 * Math.PI);
    g.fillStyle = hero.color + "0b";
    g.fill();
    g.strokeStyle = hero.color + "80";
    g.lineWidth = 1.2;
    g.stroke();
  }
  miniature(c, ({ x, y }) => {
    ellipse(x, y, 20, 9, ink);
    ellipse(x, y, 19, 8, hero.color);
    ellipse(x, y, 16, 6, "#102329");
    const frame = reduced
      ? 0
      : c.moving
        ? Math.floor(clock * 13) % 8
        : c.swing > 0
          ? 8 + Math.min(7, Math.floor(((0.42 - c.swing) * 8) / 0.42))
          : 0;
    g.drawImage(
      dusk.champions,
      frame * 128,
      id * 128,
      128,
      128,
      x - 43,
      y - 62,
      86,
      86,
    );
    if (!active) {
      tile(x - 26, y + 9, 52, 16, 5, "#071b21eb");
      g.font = "bold 13px Barlow,system-ui";
      g.textAlign = "center";
      g.fillStyle = hero.color;
      g.fillText(hero.name, x, y + 21);
    }
  });
}

function paintRune() {
  const r = wildRune;
  if (!r || ended || r.time <= 0) return;
  const color = r.power[1];
  const { x, y } = r;
  g.save();
  g.translate(x, y);
  g.scale(1, 0.68);
  if (r.lit) halo(0, 0, 36, color + "ad");
  ellipse(0, 0, 19, 19, "#0b1729cf");
  g.strokeStyle = color;
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 17, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * r.time) / 4);
  g.stroke();
  if (!reduced) g.rotate(clock * 0.6);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    poly(
      [
        [0, 14],
        [4, 5],
        [0, 2],
        [-4, 5],
      ],
      color,
    );
  }
  g.restore();
}
function paintCorruption(e, y) {
  const x = e.x;
  if (e.sunUntil > clock) halo(x, y - 12, 22, "#ffd36b80");
  if (e.layers > 0 || e.barrier) {
    g.beginPath();
    g.arc(x, y - 13, e.barrier ? 31 : 18, 0, Math.PI * 2);
    g.lineWidth = 1.7;
    g.strokeStyle = "#7bdfff";
    g.stroke();
    for (let i = 0; i < e.layers; i++)
      tile(x - 10 + 7 * i, y + 2, 6, 4, 1, "#88faff");
  }
  if (e.portal > 0) {
    const ty = Math.min(430, e.y + 74),
      tx = laneX(field.lanes[e.lane], ty);
    line(x, y, tx, ty, "#ff9e6488", 2);
    ellipse(tx, ty, 15, 7, "#ff885d");
    ellipse(tx, ty, 11, 5, ink);
    tile(x - 11, y + 2, 22, 5, 2, ink);
    rect(x - 10, y + 3, (20 * e.portal) / 1.6, 3, "#ff965c");
  }
  if (e.seal > 0) {
    const color = e.seal <= 2.6 ? "#98ffdd" : "#dea6ff";
    halo(x, y - 18, 43, color + "88");
    g.lineWidth = 3;
    g.strokeStyle = color;
    g.beginPath();
    g.arc(
      x,
      y - 16,
      32,
      -Math.PI / 2,
      -Math.PI / 2 + (Math.PI * 2 * e.seal) / 4,
    );
    g.stroke();
  }
}
