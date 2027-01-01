"use strict";
// A single strip supports both tap-to-arm and drag-to-place.
let armedTower = null,
  hoverSite = null,
  dragPoint = null;
function selectBlueprint(key) {
  armedTower = key;
  dragPoint = null;
  hoverSite = null;
  for (const b of $("hand").children)
    b.setAttribute("aria-pressed", b.dataset.pick === key);
}
function fillHand() {
  selectBlueprint(null);
  if (
    $("hand").children.length === roster.length &&
    roster.every((key, i) => $("hand").children[i].dataset.pick === key)
  )
    return;
  $("hand").replaceChildren();
  for (const key of roster) {
    const t = types[key],
      b = document.createElement("button");
    b.dataset.pick = key;
    b.style.setProperty("--tone", t.color);
    b.setAttribute("aria-pressed", "false");
    b.setAttribute(
      "aria-label",
      t.name + ", " + t.cost + " gold. Tap a site or drag to build.",
    );
    const name = document.createElement("span"),
      price = document.createElement("b");
    name.textContent = t.short || t.name;
    price.textContent = t.cost + "g";
    b.append(portrait(key, 3), name, price);
    let origin, dragged;
    b.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      origin = [e.clientX, e.clientY];
      dragged = false;
      b.setPointerCapture(e.pointerId);
    };
    b.onpointermove = (e) => {
      if (!origin || !e.isPrimary) return;
      if (
        !dragged &&
        Math.hypot(e.clientX - origin[0], e.clientY - origin[1]) > 9
      ) {
        dragged = true;
        selectBlueprint(key);
      }
      if (dragged) {
        hoverSite = siteAt(e, 36);
        const r = C.getBoundingClientRect();
        dragPoint = {
          x: ((e.clientX - r.left) * W) / r.width,
          y: ((e.clientY - r.top) * H) / r.height,
        };
      }
    };
    b.onpointercancel = () => {
      origin = null;
      selectBlueprint(null);
    };
    b.onpointerup = (e) => {
      if (!origin || !e.isPrimary) return;
      origin = null;
      if (!dragged) return;
      const target = siteAt(e, 36);
      selectBlueprint(null);
      if (target && !target.type && !active) placeTower(target, key);
    };
    b.onclick = (e) => {
      if ((dragged && e.detail) || active || paused || ended) return;
      selectBlueprint(armedTower === key ? null : key);
    };
    $("hand").append(b);
  }
}
function handHUD() {
  const hide = active || ended || slots.every((s) => s.type);
  const hand = $("hand");
  if (hand.hidden !== hide) hand.hidden = hide;
  if (hide) {
    if (armedTower) selectBlueprint(null);
    return;
  }
  for (const b of hand.children) {
    const key = b.dataset.pick,
      rank = String(ranks[key] || 0);
    if (b.dataset.rank !== rank) b.dataset.rank = rank;
    const locked = gold < types[key].cost;
    if (b.disabled !== locked) b.disabled = locked;
  }
}
function paintBlueprint() {
  if (!armedTower) return;
  if (dragPoint && (!hoverSite || hoverSite.type)) {
    g.save();
    g.globalAlpha = 0.75;
    miniature({ ...dragPoint, level: 1, type: armedTower, kick: 0 }, (s) =>
      drawSlot(s, true),
    );
    g.restore();
  }
  const t = types[armedTower],
    color = t.color;
  for (const s of slots) {
    if (s.type) continue;
    const hover = hoverSite === s;
    g.save();
    g.translate(s.x, s.y);
    if (hover) {
      g.beginPath();
      g.arc(0, 0, stats(armedTower, 1).range, 0, tau);
      g.fillStyle = color + "26";
      g.fill();
      g.strokeStyle = color;
      g.lineWidth = 2;
      g.stroke();
    }
    g.scale(1, 1 / aspect);
    arc(hover ? 34 : 29, color, 2.5);
    g.restore();
    if (hover) miniature({ ...s, type: armedTower, level: 1 }, drawSlot);
  }
}

// Chromium can interpret fast drags as flings and swallow the next button
// click even with touch-action:none. Only claim movement on the drag surfaces.
for (const surface of [$("hand"), $("blueprint")]) {
  surface.addEventListener(
    "touchmove",
    (e) => {
      if (e.cancelable && (surface === $("blueprint") || dragPoint))
        e.preventDefault();
    },
    { passive: false },
  );
}
