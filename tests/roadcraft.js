"use strict";
function testRoadcraft(check) {
  const original = field.lanes,
    oldPack = roster;
  $("pause").click();
  $("roadMode").click();
  $("playPack").click();
  check(
    roadcraft &&
      roster.length === 5 &&
      [...towerButtons].filter((b) => !b.hidden).length === 5,
    "deck restricts construction",
  );
  $("start").click();
  spawned = total;
  step(0.01);
  const choices = () => [...$("options").children].map((b) => b.dataset.family);
  const first = choices(),
    before = gold;
  check(
    first.length === 3 &&
      new Set(first).size === 3 &&
      first.every((k) => roster.includes(k)),
    "draw three distinct families",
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
  $("options").firstChild.click();
  check(
    ranks[key] === 1 && stats(key, 1).dmg > base.dmg && $("survey").open,
    "draft card and survey",
  );
  ranks[key] = 3;
  check(stats(key, 1).range === base.range + 8, "third card improves range");
  check(roadPace(original[0], 180) === 1, "unedited lanes keep Classic timing");
  $("applyBend").click();
  check(
    field.lanes[0][3] !== original[0][3] && roadPace(field.lanes[0], 180) < 1,
    "bend changes ground travel",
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
  $("pause").click();
  $("roadMode").click();
  $("classicRun").click();
  check(
    !roadcraft && [...towerButtons].every((b) => !b.hidden),
    "classic restores all families",
  );
  roster = oldPack;
}
