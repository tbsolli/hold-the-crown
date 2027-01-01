"use strict";

let ranks = {},
  originalRoads;
const travelPace = new WeakMap();
let roster = ["arrow", "cannon", "frost", "storm", "druid"];
try {
  const saved = JSON.parse(localStorage.getItem("htc-roster"));
  if (
    Array.isArray(saved) &&
    saved.length === 5 &&
    new Set(saved).size === 5 &&
    saved.includes("arrow") &&
    saved.every((k) => typeof k === "string" && Object.hasOwn(types, k))
  )
    roster = saved;
} catch {}

function resetRoadcraft() {
  $("survey").close();
  $("loadout").close();
  if (originalRoads && originalRoads.map.lanes !== originalRoads.lanes) {
    originalRoads.map.lanes = originalRoads.lanes;
    if (originalRoads.map === field) paintTerrain();
  }
  originalRoads = { map: field, lanes: field.lanes };
  ranks = {};
  roadWards.length = 0;
  arrangeDeck();
}

function arrangeDeck() {
  fillHand();
  const first = shop.querySelector(".choices");
  for (const b of towerButtons)
    (roster.includes(b.dataset.type) ? first : $("orders")).append(b);
}

$("roadMode").onclick = () => {
  if (active) return;
  const picks = new Set(roster);
  $("pack").replaceChildren();
  function refresh() {
    for (const b of $("pack").children) {
      const chosen = picks.has(b.dataset.family);
      b.setAttribute("aria-pressed", chosen);
      b.disabled =
        b.dataset.family === "arrow" || (!chosen && picks.size === 5);
    }
    $("playPack").textContent =
      picks.size === 5 ? "Save deck" : "Choose " + (5 - picks.size) + " more";
    $("playPack").disabled = picks.size !== 5;
  }
  for (const {
    dataset: { type },
  } of towerButtons) {
    const b = document.createElement("button");
    b.dataset.family = type;
    const detail = document.createElement("small");
    detail.textContent = ranks[type]
      ? "Rank " + ranks[type]
      : type === "arrow"
        ? "Starter"
        : types[type].cost + "g";
    b.append(portrait(type, 3), types[type].short || types[type].name, detail);
    b.onclick = () => {
      if (picks.has(type)) picks.delete(type);
      else picks.add(type);
      refresh();
    };
    $("pack").append(b);
  }
  refresh();
  $("playPack").onclick = () => {
    if (active || !$("loadout").open || picks.size !== 5) return;
    roster = [...picks];
    try {
      localStorage.setItem("htc-roster", JSON.stringify(roster));
    } catch {}
    arrangeDeck();
    handHUD();
    $("loadout").close();
    resumeGame();
    toast("Deck updated · Ranks kept");
  };
  $("loadout").showModal();
};
$("closePack").onclick = () => $("loadout").close();

function draftCards(cleared, unlocked) {
  const draw = roster.slice();
  const hand = [];
  let previousPerk;
  function take(pool) {
    return pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  }
  function finish(title, card) {
    $("cards").close();
    updateHUD();
    if (cleared % 2) surveyRoad(Number(card.dataset.ward));
    else toast(unlocked ? "Menu · Banners · " + unlocked.name : title);
  }
  function showHand() {
    hand.length = 0;
    hand.push(take(draw), take(draw));
    const perk = take(
      deck.filter(([key]) => key !== previousPerk && !hand.includes(key)),
    );
    previousPerk = perk[0];
    $("options").replaceChildren(perkCard(perk, finish));
    for (const key of hand) {
      const rank = (ranks[key] || 0) + 1;
      const b = document.createElement("button");
      b.dataset.family = key;
      const icon = document.createElement("span");
      icon.className = "perkIcon";
      icon.append(portrait(key, Math.min(8, rank + 1)));
      const title = document.createElement("b");
      title.textContent = types[key].name + " · Rank " + rank;
      const info = document.createElement("small");
      info.textContent =
        "+" +
        18 * rank +
        "% damage total · " +
        (rank % 3 === 0
          ? "+8 range now"
          : "Range up at rank " + (rank + 3 - (rank % 3)));
      if (rank === 3)
        info.textContent =
          "+54% damage · +8 range · " + awakenings[key].join(" · ");
      else if (rank < 3)
        info.textContent =
          "+" + 18 * rank + "% damage · " + awakenings[key][0] + " at rank 3";
      b.append(icon, title, info);
      b.onclick = () => {
        if (!$("cards").open || !b.isConnected) return;
        ranks[key] = rank;
        if (rank === 3) cue("evolve");
        finish(title.textContent, b);
      };
      $("options").append(b);
    }
    for (const [index, b] of [...$("options").children].entries()) {
      const kind = (index + Math.floor(cleared / 2)) % 3;
      const k = wardKinds[kind];
      b.style.setProperty(
        "--tone",
        cleared % 2 ? k.color : types[b.dataset.family]?.color || "#ffdc85",
      );
      if (cleared % 2) {
        b.dataset.ward = kind;
        const label = document.createElement("em");
        label.textContent = k.glyph + " " + k.name + " · " + k.power;
        b.append(label);
      }
    }
  }
  showHand();
  $("redraw").textContent = "Redraw · 20g · You have " + gold + "g";
  $("redraw").disabled = gold < 20;
  $("redraw").onclick = () => {
    if (!$("cards").open || gold < 20 || $("redraw").disabled) return;
    gold -= 20;
    $("redraw").disabled = true;
    $("redraw").textContent = "Redrawn · " + gold + "g left";
    showHand();
    updateHUD();
  };
}

// Preserve Classic timing on untouched lanes. Cache the ratio on each
// edited route so repeated changes are measured against its original length.
function roadPace(route, y) {
  return y >= 48 && y < 445 ? (travelPace.get(route) ?? 1) : 1;
}
function roadLength(route) {
  let length = 0;
  for (let i = 1; i < depths.length; i++) {
    const start = Math.max(48, depths[i - 1]);
    length += Math.hypot(depths[i] - start, route[i] - laneX(route, start));
  }
  return length;
}
function traceRoads(ctx, routes, focus = -1) {
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const [i, route] of routes.entries()) {
    ctx.beginPath();
    ctx.moveTo(laneX(route, 48), 48);
    for (let j = 1; j < depths.length; j++) ctx.lineTo(route[j], depths[j]);
    ctx.strokeStyle = "#122721aa";
    ctx.lineWidth = focus === i ? 19 : 11;
    ctx.stroke();
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = focus === i ? 9 : 3;
    ctx.strokeStyle = focus === i ? "#ffda72" : "#a4ffe0";
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}
function surveyRoad(kind = 0) {
  const ward = wardKinds[kind];
  $("surveyTitle").textContent = ward.glyph + " " + ward.name + " ward";
  $("wardInfo").textContent = ward.hint;
  $("survey").style.setProperty("--tone", ward.color);
  let lane = 0,
    bend = 3,
    direction = 1,
    offset = 84,
    dragging = null;
  const icons = slots.map((s) =>
    s.type ? portrait(s.type, s.level, s.path, s.rune) : null,
  );
  const canvas = $("blueprint"),
    ctx = canvas.getContext("2d");
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * W) / r.width,
      ((e.clientY - r.top) * 470) / r.height,
    ];
  }
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary) return;
    const [x, y] = point(e);
    // The gold handle can be dragged again after the first preview.
    const handle = Number(canvas.dataset.handle);
    if (Math.hypot(x - handle, y - depths[bend]) > 28) {
      let best = Infinity;
      field.lanes.forEach((r, i) => {
        for (const j of [2, 3, 4]) {
          const d = Math.hypot(x - r[j], y - depths[j]);
          if (d < best) {
            best = d;
            lane = i;
            bend = j;
          }
        }
      });
      direction = field.lanes[lane][bend] > 210 ? -1 : 1;
      offset = 84;
      preview();
    }
    dragging = e.pointerId;
    canvas.setPointerCapture(dragging);
  };
  canvas.onpointermove = (e) => {
    if (dragging !== e.pointerId) return;
    const shift = point(e)[0] - field.lanes[lane][bend];
    direction = shift < 0 ? -1 : 1;
    offset = clamp(Math.abs(shift), 16, 100);
    preview();
  };
  canvas.onpointerup = canvas.onpointercancel = () => (dragging = null);
  function buttons(id, labels, current, change) {
    const row = $(id);
    if (row.children.length !== labels.length) row.replaceChildren();
    labels.forEach((text, i) => {
      const b = row.children[i] || document.createElement("button");
      if (!b.isConnected) b.textContent = text;
      b.setAttribute("aria-pressed", i === current);
      b.onclick = () => {
        offset = 84;
        change(i);
        preview();
      };
      if (!b.isConnected) row.append(b);
    });
  }
  function preview() {
    buttons(
      "lanes",
      field.lanes.map((_, i) => "Rd " + (i + 1)),
      lane,
      (i) => (lane = i),
    );
    buttons(
      "bends",
      ["Upper", "Mid", "Lower"],
      bend - 2,
      (i) => (bend = i + 2),
    );
    buttons(
      "turns",
      ["← West", "East →"],
      direction > 0 ? 1 : 0,
      (i) => (direction = i ? 1 : -1),
    );
    const old = field.lanes[lane],
      next = old.slice();
    // Keep both adjacent slopes within the lateral speed limit.
    const low = Math.max(38, next[bend - 1] - 140, next[bend + 1] - 140);
    const high = Math.min(382, next[bend - 1] + 140, next[bend + 1] + 140);
    const x = clamp(old[bend] + direction * offset, low, high);
    const valid = low <= high && (x - old[bend]) * direction >= 16;
    if (valid) next[bend] = x;
    const routes = field.lanes.slice();
    routes[lane] = next;
    const delta = Math.round(100 * (roadLength(next) / roadLength(old) - 1));
    const replacing = roadWards.some((w) => w.lane === lane && w.bend === bend);
    canvas.dataset.handle = next[bend];
    $("applyBend").textContent =
      (replacing ? "Replace" : "Forge") + " " + ward.name + " ward";
    $("distance").textContent = valid
      ? "Road " +
        (lane + 1) +
        " · " +
        (delta >= 0 ? "+" : "") +
        delta +
        "% travel time"
      : "Blocked · Try another bend";
    $("applyBend").disabled = !valid;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.drawImage(dusk["map" + maps.indexOf(field)], 0, 0, W, H);
    ctx.fillStyle = "#05162199";
    ctx.fillRect(0, 0, W, H);
    traceRoads(ctx, routes, lane);
    for (const s of slots) {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.type ? 14 : 8, 0, Math.PI * 2);
      ctx.fillStyle = s.type ? types[s.type].color : "#859ca7";
      ctx.fill();
      ctx.strokeStyle = "#081f26";
      ctx.lineWidth = 3;
      ctx.stroke();
      if (s.type) {
        ctx.beginPath();
        ctx.arc(s.x, s.y, stats(s.type, s.level, s.path).range, 0, Math.PI * 2);
        ctx.strokeStyle = "#ffffff66";
        ctx.stroke();
      }
    }
    for (const [i, site] of slots.entries()) {
      if (icons[i]?.naturalWidth)
        ctx.drawImage(icons[i], site.x - 36, site.y - 56, 72, 72);
    }
    for (const r of routes)
      for (const j of [2, 3, 4]) {
        ctx.beginPath();
        ctx.arc(r[j], depths[j], 8, 0, tau);
        ctx.fillStyle = "#0f1926";
        ctx.fill();
        ctx.strokeStyle = "#fbe4b2";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    for (const w of roadWards)
      if (w.lane !== lane || w.bend !== bend)
        paintWard(
          ctx,
          routes[w.lane][w.bend],
          depths[w.bend],
          w.kind,
          true,
          true,
        );
    ctx.beginPath();
    ctx.arc(next[bend], depths[bend], wardRadius, 0, tau);
    ctx.fillStyle = ward.color + "35";
    ctx.fill();
    ctx.strokeStyle = ward.color;
    ctx.stroke();
    paintWard(ctx, next[bend], depths[bend], kind, valid, true);
    $("applyBend").onclick = () => {
      if (!valid || !$("survey").open) return;
      travelPace.set(
        next,
        roadLength(originalRoads.lanes[lane]) / roadLength(next),
      );
      inscribe(lane, bend, kind);
      field.lanes = routes;
      paintTerrain();
      $("survey").close();
      cue("evolve", x);
      toast(ward.name + " ward · Road " + (lane + 1));
    };
  }
  $("skipBend").onclick = () => {
    if (!$("survey").open) return;
    gold += 20;
    updateHUD();
    $("survey").close();
  };
  preview();
  $("survey").showModal();
  Promise.all(icons.filter(Boolean).map((icon) => icon.decode()))
    .then(() => {
      if ($("survey").open && $("applyBend").onclick === initial) preview();
    })
    .catch(() => {});
  const initial = $("applyBend").onclick;
}
$("survey").oncancel = (e) => e.preventDefault();
