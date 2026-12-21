"use strict";
// Each column specifies the horizontal center of a lane at the same depth.
// Rendering and movement share this interpolation, including the map previews.
const depths = [0, 90, 160, 240, 315, 385, 445];
const maps = [
  {
    name: "Kingswood",
    river: 242,
    mill: [128, 54.2],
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
    river: 175,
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
    river: 206,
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
  {
    name: "Amber Vale",
    river: 298,
    mill: [37, 134.2],
    strength: 1.36,
    hint: "Cover the western bottleneck before the fork.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [60, 75, 105, 85, 145, 167, 210],
      [270, 218, 115, 85, 264, 267, 210],
      [365, 345, 312, 265, 264, 267, 210],
    ],
    sites: [
      [152, 115],
      [278, 163],
      [167, 220],
      [354, 255],
      [81, 360],
      [219, 368],
      [210, 427],
    ],
  },
  {
    name: "White Gorge",
    river: 164,
    strength: 1.435,
    hint: "Watch the narrow pass in the east.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [45, 90, 122, 207, 290, 278, 210],
      [376, 328, 270, 207, 290, 278, 210],
    ],
    sites: [
      [180, 120],
      [347, 165],
      [99, 231],
      [270, 237],
      [207, 330],
      [350, 360],
      [210, 427],
    ],
  },
  {
    name: "Ashen Gate",
    river: 192,
    strength: 1.51,
    hint: "Three approaches meet just before the keep.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [55, 110, 60, 105, 85, 150, 210],
      [220, 218, 230, 201, 210, 211, 210],
      [360, 315, 370, 330, 347, 265, 210],
    ],
    sites: [
      [162, 132],
      [275, 136],
      [147, 244],
      [268, 257],
      [71, 374],
      [336, 374],
      [210, 427],
    ],
  },
  {
    name: "Thornwood",
    river: 246,
    mill: [58, 86.2],
    strength: 1.585,
    hint: "Block both crossings along the winding road.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [62, 147, 244, 316, 264, 151, 210],
      [352, 268, 176, 104, 157, 265, 210],
    ],
    sites: [
      [85, 168],
      [327, 161],
      [204, 209],
      [67, 309],
      [340, 328],
      [221, 392],
      [210, 427],
    ],
  },
  {
    name: "Moonfen",
    river: 289,
    strength: 1.66,
    hint: "Protect the isolated east road.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [80, 65, 130, 215, 120, 138, 210],
      [240, 190, 130, 215, 240, 261, 210],
      [361, 356, 351, 356, 313, 261, 210],
    ],
    sites: [
      [66, 175],
      [262, 121],
      [288, 230],
      [102, 247],
      [191, 344],
      [336, 391],
      [210, 427],
    ],
  },
  {
    name: "Glacier Watch",
    river: 275,
    strength: 1.735,
    hint: "Concentrate fire on the central switchback.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [69, 80, 163, 235, 159, 242, 210],
      [362, 324, 264, 235, 159, 242, 210],
    ],
    sites: [
      [166, 95],
      [221, 162],
      [340, 209],
      [118, 238],
      [262, 319],
      [154, 394],
      [210, 427],
    ],
  },
  {
    name: "Crownfall",
    river: 302,
    strength: 1.81,
    hint: "Guard all four roads to the final gate.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [45, 46, 92, 152, 118, 163, 210],
      [154, 185, 222, 152, 236, 259, 210],
      [273, 252, 222, 291, 236, 259, 210],
      [378, 372, 353, 291, 328, 259, 210],
    ],
    sites: [
      [133, 118],
      [295, 140],
      [64, 236],
      [221, 254],
      [362, 245],
      [186, 357],
      [210, 427],
    ],
  },
  {
    name: "Sunspire",
    river: 218,
    strength: 1.81,
    hint: "Cover the oasis crossing before the roads split.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [68, 94, 180, 210, 112, 164, 210],
      [352, 326, 240, 210, 308, 256, 210],
    ],
    sites: [
      [116, 150],
      [310, 146],
      [61, 248],
      [325, 268],
      [174, 332],
      [308, 378],
      [210, 427],
    ],
  },
  {
    name: "Rosewater",
    river: 178,
    strength: 1.83,
    hint: "The west road joins the center first. Hold the east bridge.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [46, 66, 127, 164, 245, 188, 210],
      [202, 192, 127, 164, 245, 188, 210],
      [356, 318, 294, 343, 245, 188, 210],
    ],
    sites: [
      [128, 108],
      [343, 152],
      [58, 242],
      [370, 256],
      [150, 344],
      [272, 351],
      [210, 427],
    ],
  },
  {
    name: "Saltmarsh",
    river: 263,
    strength: 1.85,
    hint: "Split your fire between the lagoon bridges.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [72, 168, 257, 327, 254, 190, 210],
      [336, 284, 204, 105, 134, 190, 210],
    ],
    sites: [
      [125, 126],
      [304, 146],
      [64, 230],
      [367, 235],
      [126, 362],
      [275, 354],
      [210, 427],
    ],
  },
  {
    name: "Glasspeak",
    river: 301,
    strength: 1.87,
    hint: "Guard the western bend and the long ice bridge.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [55, 88, 177, 112, 209, 262, 210],
      [211, 263, 177, 112, 209, 262, 210],
      [354, 355, 282, 292, 209, 262, 210],
    ],
    sites: [
      [116, 153],
      [328, 161],
      [58, 242],
      [355, 244],
      [153, 341],
      [278, 348],
      [210, 427],
    ],
  },
  {
    name: "Ember Vault",
    river: 130,
    strength: 1.89,
    hint: "Four entrances funnel into the east vault.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [50, 102, 79, 188, 288, 220, 210],
      [154, 102, 176, 188, 288, 220, 210],
      [269, 315, 276, 188, 288, 220, 210],
      [369, 315, 368, 362, 288, 220, 210],
    ],
    sites: [
      [170, 90],
      [319, 161],
      [94, 212],
      [304, 244],
      [168, 344],
      [287, 363],
      [210, 427],
    ],
  },
  {
    name: "Jade Delta",
    river: 202,
    strength: 1.91,
    hint: "Hold the island. Each road changes banks twice.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [68, 126, 218, 320, 218, 161, 210],
      [352, 292, 218, 108, 218, 269, 210],
    ],
    sites: [
      [122, 129],
      [304, 143],
      [58, 242],
      [358, 247],
      [150, 344],
      [284, 345],
      [210, 427],
    ],
  },
  {
    name: "Star Hollow",
    river: 272,
    strength: 1.93,
    hint: "Guard the outer lanes beyond the triple crossing.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [52, 130, 234, 307, 320, 254, 210],
      [210, 184, 234, 179, 228, 254, 210],
      [354, 338, 234, 94, 126, 194, 210],
    ],
    sites: [
      [125, 126],
      [310, 149],
      [67, 224],
      [358, 247],
      [177, 320],
      [305, 378],
      [210, 427],
    ],
  },
  {
    name: "Copper Mesa",
    river: 347,
    strength: 1.95,
    hint: "Both pairs share a bridge below the mesa.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [46, 89, 142, 96, 201, 160, 210],
      [163, 207, 142, 96, 201, 160, 210],
      [262, 207, 284, 350, 201, 160, 210],
      [374, 327, 284, 350, 201, 160, 210],
    ],
    sites: [
      [146, 105],
      [331, 158],
      [58, 245],
      [379, 250],
      [141, 326],
      [278, 375],
      [210, 427],
    ],
  },
  {
    name: "Winterhold",
    river: 235,
    strength: 1.97,
    hint: "Two tight bends lead to a late eastern choke.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [73, 93, 173, 250, 280, 194, 210],
      [214, 284, 173, 250, 158, 194, 210],
      [342, 382, 328, 250, 280, 194, 210],
    ],
    sites: [
      [110, 150],
      [298, 140],
      [85, 275],
      [325, 274],
      [135, 356],
      [278, 360],
      [210, 427],
    ],
  },
  {
    name: "Eclipse Keep",
    river: 148,
    strength: 2,
    hint: "Two pairs split at the river and meet at the southern seal.",
    ground: "#424538",
    road: ["#513c29", "#493722", "#a3855d"],
    lanes: [
      [44, 116, 67, 113, 211, 159, 210],
      [164, 116, 199, 278, 211, 159, 210],
      [268, 302, 199, 113, 211, 261, 210],
      [378, 302, 357, 278, 211, 261, 210],
    ],
    sites: [
      [173, 96],
      [367, 113],
      [58, 242],
      [355, 244],
      [147, 341],
      [278, 345],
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
const modes = ["Normal", "Hard", "Nightmare"],
  factors = [1, 1.3, 1.65];
let difficulty = 0;
const rewards = [
  "Rowan",
  "Eira",
  "Kael",
  "Alden & Mint · +15 starting gold",
  "Nyx & Mason · +2 repair per wave",
  "Vesper & Embers · +10% Meteor damage",
  "Quiver · +8 Archer range",
  "Lantern · +10 starting gold",
  "Hourglass · Meteor ready 2s sooner",
  "Royal seal · +25 starting gold",
];
const relic = (i) => maps[i].best >= milestone;
function selectMap(map, mode = 0) {
  if (!available(map) || active || !modes[mode] || mode > map.stars) return;
  if (map !== field || difficulty !== mode) {
    if (
      !ended &&
      (wave > 1 ||
        slots.some((s) => s.level > 1) ||
        slots.filter((s) => s.type).length > 1) &&
      !confirm("Start a new run? Your records, stars and unlocks will stay.")
    )
      return;
    field = map;
    difficulty = mode;
    try {
      localStorage.setItem("htc-map", map.name);
      localStorage.setItem("htc-mode", mode);
    } catch {}
    paintTerrain();
    reset();
  }
  $("atlas").close();
  $("menu").close();
  paused = false;
}
function openMaps() {
  let selected = field,
    mode = difficulty;
  const world = $("world");
  const tabs = Array.from($("chapters").children);
  function chapter(page) {
    const offset = 10 * page;
    tabs.forEach((tab, n) => {
      tab.setAttribute("aria-pressed", n === page);
      tab.onclick = () => chapter(n);
    });
    world.classList.toggle("conquest", !!page);
    if (!maps.slice(offset, offset + 10).includes(selected)) {
      selected = maps[offset];
      mode = 0;
    }
    world.innerHTML =
      '<svg viewBox="0 0 360 180" preserveAspectRatio="none" aria-hidden="true"><path fill="#495736" stroke="#988856" stroke-width="3" d="M-9 6L76 0 118 26 188 8 216 33 310 15 369 39 345 108 360 166 252 155 180 182 110 156 48 177 10 154 22 96Z"/><path fill="#6b7163" d="M150 0L118 52 163 37 203 68 254 35 274 61 300 22 322 0Z"/><path fill="#295057" d="M0 72Q132 151 232 75T370 70Q310 22 235 86T0 89"/><path fill="none" stroke="#ffdda0" stroke-dasharray="4 3" stroke-width="3" d="M36 39L108 57 180 31 252 57 324 36 324 135 252 121 180 147 108 121 36 140"/></svg>';
    const positions = [39, 57, 31, 57, 36, 135, 121, 147, 121, 140];
    if (page) {
      world
        .querySelector("svg path:last-child")
        .setAttribute(
          "d",
          "M36 39L108 57L252 57L180 31L36 39M108 57L324 36L252 57L324 135L180 147L108 121L36 140M252 57L252 121L324 36",
        );
    }
    maps.slice(offset, offset + 10).forEach((map, i) => {
      const b = document.createElement("button");
      b.style.left = 10 + 20 * (i < 5 ? i : 9 - i) + "%";
      b.style.top = positions[i] / 1.8 + "%";
      const secret = hiddenPass(offset + i) && !available(map);
      b.textContent = secret ? "?" : offset + i + 1;
      const stars = document.createElement("span");
      stars.textContent = available(map)
        ? "★".repeat(map.stars) + "☆".repeat(3 - map.stars)
        : "—";
      b.append(stars);
      b.disabled = !available(map);
      b.setAttribute(
        "aria-label",
        secret ? "Secret territory" : map.name + ", " + map.stars + " stars",
      );
      b.onclick = () => {
        selected = map;
        mode = Math.min(mode, map.stars);
        refresh();
      };
      world.append(b);
    });
    refresh();
  }
  function refresh() {
    const i = maps.indexOf(selected);
    Array.from(world.querySelectorAll("button")).forEach((b, j) =>
      b.setAttribute("aria-pressed", i % 10 === j),
    );
    const image = dusk["map" + i].cloneNode();
    image.alt = "";
    const desc = document.createElement("small");
    desc.textContent =
      i < 10
        ? selected.hint +
          " " +
          (selected.stars ? "✓ " : "Reward · ") +
          rewards[i]
        : (available(selected) ? selected.hint + " " : "") + routeTip(i);
    $("mapList").replaceChildren(image, i + 1 + ". " + selected.name, desc);
    $("modes").replaceChildren();
    modes.forEach((name, j) => {
      const b = document.createElement("button");
      b.disabled = j > selected.stars;
      b.textContent = name;
      b.setAttribute("aria-pressed", j === mode);
      b.onclick = () => {
        mode = j;
        refresh();
      };
      $("modes").append(b);
    });
    const trial = document.createElement("small");
    trial.className = "mapTrial";
    trial.textContent =
      (trialWon(selected, mode) ? "♛ Won" : "Wave 4 trial") +
      " · " +
      trialFor(selected).name +
      " · " +
      kingdom.crowns.length +
      "/" +
      maps.length * modes.length +
      " crowns";
    $("mapList").append(trial);
    $("difficulty").textContent =
      "Best wave " +
      selected.records[mode] +
      " · " +
      Math.round(selected.strength * factors[mode] * 100) +
      "% enemy HP modifier from wave 4. Beat wave 5 for a star, then play Endless.";
    $("travel").disabled = !available(selected);
    $("travel").textContent = !available(selected)
      ? "Clear Crownfall · Wave 5"
      : selected === field && mode === difficulty
        ? "Return to battle"
        : "Play " + selected.name;
    $("travel").onclick = () => selectMap(selected, mode);
  }
  chapter(Number(maps.indexOf(field) >= 10));
  $("atlas").showModal();
}
$("mapButton").onclick = openMaps;
$("closeMaps").onclick = () => $("atlas").close();
