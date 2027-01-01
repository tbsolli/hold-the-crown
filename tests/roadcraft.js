"use strict";
function testRoadcraft(check) {
  const original = field.lanes,
    oldPack = roster;
  check(
    shop.querySelector(".choices").children.length === 5 &&
      $("orders").children.length === 4,
    "all towers available without mode selection",
  );
  $("start").click();
  spawned = total;
  step(0.01);
  const choices = () =>
    [...$("options").querySelectorAll("[data-family]")].map(
      (b) => b.dataset.family,
    );
  const first = choices(),
    before = gold;
  check(
    first.length === 2 &&
      $("options").children.length === 3 &&
      new Set(first).size === 2 &&
      first.every((k) => roster.includes(k)),
    "draw one perk and two families",
  );
  $("redraw").click();
  $("redraw").click();
  check(
    gold === before - 20 &&
      choices().filter((k) => !first.includes(k)).length === 2,
    "redraw once",
  );
  const key = choices()[0],
    base = stats(key, 1);
  $("options").children[1].click();
  check(
    ranks[key] === 1 && stats(key, 1).dmg > base.dmg && $("survey").open,
    "draft card and survey",
  );
  ranks[key] = 3;
  check(stats(key, 1).range === base.range + 8, "third card improves range");
  check(
    roadPace(original[0], 180) === 1,
    "unedited lanes keep original timing",
  );
  $("applyBend").click();
  check(
    roadWards[0]?.kind === 1 &&
      field.lanes[0][3] !== original[0][3] &&
      roadPace(field.lanes[0], 180) < 1,
    "bend changes ground travel",
  );
  const funds = gold,
    routes = field.lanes,
    reserve = $("orders").firstChild.dataset.type;
  $("pause").click();
  $("roadMode").click();
  $("pack").querySelector('[aria-pressed="true"]:enabled').click();
  $("pack")
    .querySelector('[data-family="' + reserve + '"]')
    .click();
  $("playPack").click();
  check(
    roster.includes(reserve) &&
      wave === 2 &&
      gold === funds &&
      ranks[key] === 3 &&
      routes === field.lanes &&
      !paused,
    "edit deck without losing progress",
  );
  showBuilder(slots[0]);
  $("magic").click();
  const extra = $("orders").firstChild,
    built = extra.dataset.type;
  extra.click();
  check(
    slots[0].type === built && gold === funds - types[built].cost,
    "build from reserve",
  );
  $("start").click();
  spawn();
  const e = enemies[0];
  Object.assign(e, { lane: 0, y: 180, air: true });
  step(0.01);
  check(Math.abs(e.y - 180 - e.v * 0.01) < 0.00001, "air ignores bends");
  reset();
  check(
    field.lanes === original && !ranks[key],
    "restart restores roads and rank",
  );
  surveyRoad();
  const balance = gold;
  $("skipBend").click();
  $("skipBend").click();
  check(
    gold === balance + 20 && field.lanes === original,
    "keep road payout once",
  );
  roster = oldPack;
  reset();
}
