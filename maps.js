"use strict";
// Each column specifies the horizontal center of a lane at the same depth.
// Rendering and movement share this interpolation, including the map previews.
const depths = [0, 90, 160, 240, 315, 385, 445];
const maps = [
  {
    name: "Kingswood",
    strength: 1,
    hint: "Three forest roads converge at the gate.",
    ground: "#3f6643",
    flecks: ["#597c4d", "#315738", "#718b55"],
    road: ["#4d4a31", "#786648", "#8d7754"],
    lanes: [
      [65, 65, 66, 111, 148, 182, 210],
      [210, 210, 210, 210, 210, 210, 210],
      [355, 355, 354, 309, 272, 238, 210],
    ],
    sites: [
      [101, 184],
      [319, 184],
      [73, 310],
      [347, 310],
      [146, 389],
      [274, 389],
      [210, 427],
    ],
  },
  {
    name: "Frostpass",
    strength: 1.15,
    hint: "Two ice trails meet early. Cover the bend with splash damage.",
    ground: "#7cabbc",
    flecks: ["#93c5d4", "#6696ad", "#caf0ef"],
    road: ["#43627a", "#6390ac", "#b0d2e0"],
    lanes: [
      [60, 96, 172, 278, 237, 171, 210],
      [360, 322, 276, 278, 237, 171, 210],
    ],
    sites: [
      [178, 130],
      [241, 130],
      [107, 221],
      [352, 246],
      [171, 292],
      [277, 378],
      [210, 427],
    ],
  },
  {
    name: "Cinder Rift",
    strength: 1.3,
    hint: "Crossing roads split again. Protect both flanks.",
    ground: "#613d41",
    flecks: ["#814844", "#462f39", "#a05f49"],
    road: ["#42252a", "#ab5937", "#ce8751"],
    lanes: [
      [74, 110, 210, 331, 321, 264, 210],
      [346, 310, 210, 89, 99, 156, 210],
    ],
    sites: [
      [210, 128],
      [92, 158],
      [328, 158],
      [161, 270],
      [259, 270],
      [210, 351],
      [210, 427],
    ],
  },
];
let field = maps[0];
try {
  field = maps.find((m) => m.name === localStorage.getItem("htc-map")) || field;
} catch {}
function laneX(route, y) {
  for (let i = 1; i < depths.length; i++) {
    if (y <= depths[i]) {
      const t = clamp((y - depths[i - 1]) / (depths[i] - depths[i - 1]), 0, 1);
      return route[i - 1] + (route[i] - route[i - 1]) * t;
    }
  }
  return 210;
}
function traceRoad(ctx, route) {
  ctx.beginPath();
  ctx.moveTo(route[0], -10);
  depths.forEach((y, i) => ctx.lineTo(route[i], y));
  ctx.lineTo(210, 487);
}
function selectMap(map) {
  if (!available(map) || active) return;
  if (map !== field) {
    if (
      !ended &&
      (wave > 1 ||
        slots.some((s) => s.level > 1) ||
        slots.filter((s) => s.type).length > 1) &&
      !confirm(
        "Changing maps starts a new run. Keep your best wave and banners and start over?",
      )
    )
      return;
    field = map;
    try {
      localStorage.setItem("htc-map", map.name);
    } catch {}
    paintTerrain();
    reset();
  }
  $("atlas").close();
}
function openMaps() {
  $("mapList").replaceChildren();
  for (const map of maps) {
    const button = document.createElement("button");
    button.setAttribute("aria-pressed", String(map === field));
    const preview = document.createElement("canvas");
    preview.width = 126;
    preview.height = 159;
    const ctx = preview.getContext("2d");
    ctx.scale(0.3, 0.3);
    ctx.fillStyle = map.ground;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = map.road[2];
    ctx.lineWidth = 34;
    for (const route of map.lanes) {
      traceRoad(ctx, route);
      ctx.stroke();
    }
    ctx.fillStyle = "#ffe8a3";
    for (const [x, y] of map.sites) ctx.fillRect(x - 12, y - 12, 24, 24);
    const desc = document.createElement("small");
    button.disabled = !available(map);
    const previous = maps[maps.indexOf(map) - 1];
    desc.textContent = button.disabled
      ? "Locked · Clear wave " +
        milestone +
        " in " +
        previous.name +
        " (" +
        previous.best +
        "/" +
        milestone +
        ")"
      : "Best " +
        map.best +
        (map.strength > 1
          ? " · +" + Math.round((map.strength - 1) * 100) + "% enemy HP"
          : "") +
        " · " +
        map.hint;
    button.append(preview, map.name, desc);
    button.onclick = () => selectMap(map);
    $("mapList").append(button);
  }
  $("atlas").showModal();
}
$("mapButton").onclick = openMaps;
$("closeMaps").onclick = () => $("atlas").close();
