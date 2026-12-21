"use strict";

// An infusion belongs to the tower's combat log. The host of a fusion shares
// its element and critical counter with its second weapon. A rebuild starts fresh.
const affinities = {
  blood: {
    name: "Blood Magic",
    color: "#ff819b",
    sigil: "♦",
    weak: ["healer", "troll"],
    resist: ["necro", "shade"],
    effect: "+18% below half HP, or +35% against rooted foes.",
  },
  thorn: {
    name: "Thorns",
    color: "#64ffc4",
    sigil: "✳",
    weak: ["runner", "sapper"],
    resist: ["ironclad", "siege"],
    effect: "Root ground troops for 0.35s every 2s. Sets up Blood Magic.",
  },
  venom: {
    name: "Poison",
    color: "#c4f456",
    sigil: "●",
    weak: ["brute", "guard"],
    resist: ["demon", "troll"],
    effect: "Poison ground foes for 3 × 5% hit damage. Sunfire ignites it.",
  },
  solar: {
    name: "Sunfire",
    color: "#ffbb52",
    sigil: "☀",
    weak: ["shade", "necro"],
    resist: ["demon", "dragon"],
    effect: "Detonate gas and poison. Deal +15% to chilled foes.",
  },
};
const physicalTower = (type) =>
  type === "arrow" || type === "ballista" || type === "cannon";
function infusedHit(e, log, dmg) {
  const a = affinities[log.affinity];
  if (a.weak.includes(e.kind)) dmg *= 1.2;
  if (a.resist.includes(e.kind)) dmg *= 0.85;
  if (log.affinity === "blood") {
    if (e.root > 0) dmg *= 1.35;
    else if (e.hp < e.max / 2) dmg *= 1.18;
  }
  if (log.affinity === "solar" && e.slow > 0) dmg *= 1.15;
  log.hits = (log.hits + 1) % 10;
  return log.hits === 0 ? dmg * 1.5 : dmg;
}
function applyInfusion(e, log, dmg) {
  if (e.air) return;
  if (
    log.affinity === "thorn" &&
    e.kind !== "boss" &&
    e.elite !== "warded" &&
    !(e.briarUntil > clock)
  ) {
    e.briarUntil = clock + 2;
    e.root = Math.max(e.root || 0, 0.35);
  }
  if (log.affinity === "venom") applyGas(e, dmg * 0.05, log);
  if (log.affinity === "solar") ignite(e);
}

let damageNumbers = false;
try {
  damageNumbers = localStorage.getItem("htc-damage") === "1";
} catch {}
const damageToggle = document.createElement("button");
damageToggle.id = "damageToggle";
function showDamageSetting() {
  damageToggle.textContent = damageNumbers ? "DMG on" : "DMG off";
  damageToggle.setAttribute("aria-label", "Show damage numbers");
  damageToggle.setAttribute("aria-pressed", damageNumbers);
}
damageToggle.onclick = () => {
  damageNumbers = !damageNumbers;
  try {
    localStorage.setItem("htc-damage", damageNumbers ? "1" : "0");
  } catch {}
  showDamageSetting();
};
$("effects").after(damageToggle);
showDamageSetting();

function hitFeedback(e, log, actual, critical) {
  e.magicHit = !log || !physicalTower(log.type);
  e.critical = critical;
  if (!damageNumbers || actual <= 0) return;
  const tint = critical ? "#ffe66a" : e.magicHit ? "#9deaff" : "#ffddbc";
  float(
    clamp(e.x, 24, W - 24),
    Math.max(48, e.y - (e.air ? 60 : 43)),
    (critical ? "✦ " : "") + Math.round(actual),
    tint,
  );
}

const affinityRow = document.createElement("button");
affinityRow.id = "affinityRow";
affinityRow.setAttribute("aria-haspopup", "dialog");
$("fusion").before(affinityRow);
const altar = document.createElement("dialog");
altar.id = "altar";
altar.setAttribute("aria-labelledby", "altarTitle");
altar.innerHTML = `
  <div class="workTop">
    <strong id="altarTitle"></strong>
    <button id="leaveAltar">Back</button>
  </div>
  <small id="altarHelp"></small>
  <div id="infusions"></div>
  <small id="attuneHint"></small>
  <button id="bindAffinity" class="primary"></button>`;
document.body.append(altar);
$("leaveAltar").onclick = () => altar.close();
$("workshop").addEventListener("close", () => altar.close());

function chooseAffinity(s) {
  const log = s.log,
    bound = log.affinity;
  const bind = $("bindAffinity");
  let selection = bound;
  $("altarTitle").textContent = label(log);
  $("altarHelp").textContent =
    "Free at L3 · Permanent until sold. Every 10th infused hit crits for +50%. Fusions use the host’s infusion.";
  const list = $("infusions");
  list.replaceChildren();
  function preview(key) {
    selection = key;
    for (const b of list.children)
      b.setAttribute("aria-pressed", b.dataset.key === key);
    const a = affinities[key];
    $("attuneHint").textContent = a
      ? "+20% vs " + a.weak.join(", ") + " · −15% vs " + a.resist.join(", ")
      : "Select an element to see strengths and weaknesses.";
    bind.textContent = bound
      ? affinities[bound].name + " bound"
      : a
        ? "Bind " + a.name
        : "Choose an element";
    bind.disabled = !!bound || !a;
  }
  for (const [key, a] of Object.entries(affinities)) {
    const b = document.createElement("button");
    b.dataset.key = key;
    b.style.color = a.color;
    b.textContent = a.sigil + " " + a.name;
    const detail = document.createElement("small");
    detail.textContent = a.effect;
    b.append(detail);
    b.onclick = () => preview(key);
    list.append(b);
  }
  preview(bound);
  bind.onclick = () => {
    if (
      !altar.open ||
      !$("workshop").open ||
      ended ||
      log !== s.log ||
      s.level < 3 ||
      log.affinity ||
      !selection
    )
      return;
    log.affinity = selection;
    log.hits = 0;
    showAffinity(s);
    altar.close();
    effect("upgrade", s.x, s.y, 30, affinities[selection].color, 0.75);
    cue("evolve");
  };
  altar.showModal();
  altar.scrollTop = 0;
}
function showAffinity(s) {
  affinityRow.hidden = s.level < 3;
  if (affinityRow.hidden) return;
  const a = affinities[s.log.affinity];
  affinityRow.style.color = a?.color || "";
  affinityRow.textContent = a
    ? a.sigil + " " + a.name + " · Details"
    : "Infuse tower · Free";
  affinityRow.onclick = () => chooseAffinity(s);
}
function paintAffinity(s) {
  const a = affinities[s.log.affinity];
  const x = s.x + 19,
    y = s.y + 6;
  ellipse(x, y, 9, 9, ink);
  g.fillStyle = a.color;
  g.font = "bold 14px system-ui";
  g.textAlign = "center";
  g.fillText(a.sigil, x, y + 5);
}
