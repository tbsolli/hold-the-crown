"use strict";

// Unlocks derive from the existing local record, including v0.2 saves.
const banners = [
  {
    name: "Crown",
    unlock: 0,
    color: "#ffc65e",
    detail: "Repair 5 extra fortress health after each wave.",
    repair: 5,
  },
  {
    name: "Falcon",
    unlock: 2,
    color: "#9ce88a",
    detail: "Archers fire 20% faster.",
    speed: 1.2,
  },
  {
    name: "Glacier",
    unlock: 5,
    color: "#7ae5ff",
    detail: "Frost also chills enemies within 38 units of its target.",
    radius: 38,
  },
  {
    name: "Ember",
    unlock: 8,
    color: "#ff794f",
    detail: "Cannon blasts reach 60 units instead of 47.",
    splash: 60,
  },
];
let banner = banners[0];
try {
  const saved = localStorage.getItem("htc-banner");
  banner = banners.find((b) => b.name === saved && b.unlock <= best) || banner;
} catch {}

function showBanners() {
  if (active || ended) return;
  $("standards").replaceChildren();
  for (const item of banners) {
    const button = document.createElement("button");
    button.disabled = item.unlock > best;
    button.style.borderLeft = "6px solid " + item.color;
    button.setAttribute("aria-pressed", String(item === banner));
    button.textContent =
      item.name +
      (button.disabled
        ? " · Clear wave " + item.unlock
        : item === banner
          ? " · Equipped"
          : "");
    const detail = document.createElement("small");
    detail.textContent = item.detail;
    button.append(detail);
    button.onclick = () => {
      banner = item;
      try {
        localStorage.setItem("htc-banner", item.name);
      } catch {}
      $("banners").close();
      updateHUD();
      tone(720, 0.16);
    };
    $("standards").append(button);
  }
  $("banners").showModal();
}
$("record").onclick = showBanners;
$("dismiss").onclick = () => $("banners").close();
