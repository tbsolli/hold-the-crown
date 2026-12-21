"use strict";

function testRush(check) {
  reset();
  wave = 2;
  $("start").click();
  const gate = Math.ceil((total * 2) / 3);
  while (spawned < gate - 1) spawn();
  updateHUD();
  const initial = gold;
  rushButton.click();
  check(
    rushButton.hidden && initial === gold,
    "early call waits for deployment",
  );
  spawn();
  updateHUD();
  check(!rushButton.hidden && rush.offer === 20, "early call shows its bonus");
  $("pause").click();
  rushButton.click();
  check(initial === gold && !rush.called, "pause blocks early call");
  $("resume").click();
  rushButton.click();
  rushButton.click();
  check(
    gold === initial + 20 &&
      enemies.length === gate + 3 &&
      spawned === gate &&
      rushButton.hidden &&
      !$("battleBar").hidden,
    "call grants one bonus without skipping regular enemies",
  );
  const patrol = enemies.slice(-3);
  check(
    patrol.every(
      (e, i) =>
        !e.air &&
        !e.marked &&
        e.kind === enemyKind(3, i, waveSize(3)) &&
        e.max === Math.round(units[e.kind].hp * wavePressure(3)),
    ),
    "early troops use next wave health and stay on the ground",
  );
  while (spawned < total) spawn();
  enemies = patrol;
  waveKills = total;
  step(0.01);
  updateHUD();
  check(
    active && $("count").textContent === "3 left",
    "finish the patrol before wave rewards",
  );
  enemies = [];
  waveKills += 3;
  step(0.01);
  check(
    wave === 3 && $("cards").open && $("forecast").classList.contains("air"),
    "one settlement and an accurate air alert",
  );
  $("options").firstChild.click();
  $("start").click();
  check(
    spawned === 3 && $("count").textContent === waveSize(3) - 3 + " left",
    "no duplicate patrol",
  );
  while (spawned < total) spawn();
  updateHUD();
  check(
    enemies.length === total - 3 &&
      enemies[0].kind === "bat" &&
      rush.offer === 8,
    "the first flyer remains in wave three and a late call pays less",
  );
  rushButton.click();
  reset();
  check(
    !rush.called && !rush.alreadySent && rushButton.hidden,
    "restart cancels early call",
  );
}
