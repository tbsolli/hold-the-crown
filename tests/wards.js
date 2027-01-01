"use strict";
function testWards(check) {
  reset();
  check(
    $("hand").children.length === 5 && !$("hand").hidden,
    "five build shortcuts",
  );
  const pad = slots[0],
    price = types.cannon.cost,
    purse = gold;
  placeTower(pad, "cannon");
  placeTower(pad, "arrow");
  check(
    pad.type === "cannon" && gold === purse - price,
    "charge once for placement",
  );
  $("start").click();
  check($("hand").hidden, "shortcuts leave during wave");
  spawn();
  const e = enemies[0];
  Object.assign(e, {
    lane: 0,
    x: field.lanes[0][3],
    y: 240,
    hp: 1000,
    max: 1000,
  });
  const flying = { ...e, air: true };
  enemies.push(flying);
  inscribe(0, 3, 0);
  triggerWards(flying, 239);
  check(!roadWards[0].ready, "flyer cannot consume ward");
  triggerWards(e, 239);
  triggerWards(e, 239);
  check(
    e.hp === 971 && flying.hp === 1000 && roadWards[0].ready === clock + 6,
    "ember cooldown and air immunity",
  );
  finishTally();
  renderReport(true);
  check(
    $("ranking").textContent.includes("Ember · Road 1") &&
      lastDefense.roadWards[0].hits === 1,
    "ward report counts actual hits",
  );
  inscribe(0, 3, 1);
  triggerWards(e, 239);
  check(roadWards.length === 1 && e.slow === 2.5, "winter replaces ember");
  inscribe(0, 3, 2);
  triggerWards(e, 239);
  damage(e, 10, "#ffffff");
  check(e.hp === 959 && !flying.sunUntil, "sun amplifies ground damage");
  reset();
  check(!roadWards.length, "new run clears wards");
  const delay = stats("arrow", 1).delay;
  for (const k of Object.keys(types)) ranks[k] = 3;
  check(
    stats("arrow", 1).delay < delay &&
      stats("ballista", 1).pierce === 1 &&
      stats("frost", 1).chill >= 25,
    "awakened tower stats",
  );
  inspectTower(slots[6], undefined, true);
  check(
    $("awakened").textContent.includes("Quickdraw"),
    "awakened passive shown",
  );
  $("cancelTower").click();
  $("start").click();
  spawn();
  const target = enemies[0],
    log = slots[6].log;
  Object.assign(target, { hp: 5000, max: 5000, air: false, slow: 3 });
  chainLightning(slots[6], target, 100, "#ddddff", 1);
  check(target.hp === 4850, "tempest bonus");
  for (const key of Object.keys(orders))
    orderAttack({ x: 210, y: 200, log, type: key }, target, 10);
  check(
    target.root >= 0.49 &&
      target.exposed === 0.15 + 0.08 &&
      target.curse.dmg === 17 &&
      target.poison,
    "awakened mystic effects",
  );
  reset();
}
