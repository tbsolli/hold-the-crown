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
  arrangeDeck();
}

function arrangeDeck() {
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
  function finish(title) {
    $("cards").close();
    updateHUD();
    if (cleared % 2) surveyRoad();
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
      b.append(icon, title, info);
      b.onclick = () => {
        if (!$("cards").open || !b.isConnected) return;
        ranks[key] = rank;
        finish(title.textContent);
      };
      $("options").append(b);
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
function surveyRoad() {
  let lane = 0,
    bend = 3,
    direction = 1;
  const canvas = $("blueprint"),
    ctx = canvas.getContext("2d");
  function buttons(id, labels, current, change) {
    const row = $(id);
    row.replaceChildren();
    labels.forEach((text, i) => {
      const b = document.createElement("button");
      b.textContent = text;
      b.setAttribute("aria-pressed", i === current);
      b.onclick = () => {
        change(i);
        preview();
      };
      row.append(b);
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
    const x = clamp(old[bend] + direction * 84, low, high);
    const valid = low <= high && (x - old[bend]) * direction >= 16;
    if (valid) next[bend] = x;
    const routes = field.lanes.slice();
    routes[lane] = next;
    const delta = Math.round(roadLength(next) - roadLength(old));
    $("distance").textContent = valid
      ? "Road " +
        (lane + 1) +
        " · " +
        (delta >= 0 ? "+" : "") +
        delta +
        " distance"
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
    $("applyBend").onclick = () => {
      if (!valid || !$("survey").open) return;
      travelPace.set(
        next,
        roadLength(originalRoads.lanes[lane]) / roadLength(next),
      );
      field.lanes = routes;
      paintTerrain();
      $("survey").close();
      toast("Road " + (lane + 1) + " rebuilt");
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
}
$("survey").oncancel = (e) => e.preventDefault();
