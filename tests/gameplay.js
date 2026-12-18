(() => {
  const result = parent.document.getElementById("result");
  const saveKeys = [
    "htc-best",
    "htc-banner",
    "htc-hero",
    "htc-map",
    ...maps.map((m) => "htc-wave-" + m.name),
  ];
  const saves = saveKeys.map((key) => localStorage.getItem(key));
  try {
    let seedTest = 9;
    Math.random = () =>
      (seedTest = (seedTest * 16807) % 2147483647) / 2147483647;
    function check(condition, label) {
      if (!condition) throw Error(label);
    }
    function clickSlot(s) {
      const b = C.getBoundingClientRect();
      C.dispatchEvent(
        new PointerEvent("pointerdown", {
          clientX: b.left + (b.width * s.x) / W,
          clientY: b.top + (b.height * s.y) / H,
        }),
      );
    }
    reset();
    choose("cannon");
    clickSlot(slots[3]);
    check(gold === 75 && slots[3].type === "cannon", "purchase");
    clickSlot(slots[3]);
    check(gold === 75 && $("workshop").open, "inspect without spending");
    $("upgrade").click();
    clickSlot(slots[3]);
    check($("upgrade").disabled, "upgrade blocked");
    $("cancelTower").click();
    check(gold === 15 && slots[3].level === 2, "upgrade and insufficient gold");
    check(!$("start").hidden && $("meteor").hidden, "planning controls");
    $("pause").click();
    check($("menu").open && !$("mapButton").disabled, "planning menu");
    $("resume").click();
    $("speed").click();
    $("start").click();
    $("pause").click();
    check(
      $("menu").open && $("mapButton").disabled && $("heroPicker").disabled,
      "combat menu",
    );
    check($("start").hidden && !$("meteor").hidden, "combat controls");
    const before = clock;
    frame(200);
    check(clock === before && paused && speed === 2, "pause");
    $("resume").click();
    check(!$("menu").open, "resume closes menu");
    frame(240);
    check(Math.abs(clock - before - 0.08) < 0.001, "resume at double speed");
    for (let i = 0; i < 2400 && active; i++) step(1 / 60);
    check(
      wave === 2 && kills > 0 && gold >= 63 && $("cards").open,
      "wave reward",
    );
    check(
      new Set([...$("options").children].map((b) => b.textContent)).size === 3,
      "distinct cards",
    );
    check(
      lastReport.some((t) => t.dmg > 0),
      "tower damage recorded",
    );
    $("summary").click();
    check($("report").open && $("ranking").children.length === 2, "report");
    $("return").click();
    $("options").firstChild.click();
    check(
      Object.keys(perks).length === 1 && !$("cards").open,
      "card selection",
    );
    check(+localStorage.getItem("htc-best") >= 1, "record");
    reset();
    for (const level of [4, 5, 10]) {
      wave = level;
      updateHUD();
      enemies = [];
      $("start").click();
      while (spawned < total) spawn();
      check(
        enemies.filter((e) => e.kind === "boss").length ===
          (level === 4 ? 0 : 1),
        "boss cadence",
      );
      active = false;
    }
    let king = enemies.find((e) => e.kind === "boss");
    enemies = [king];
    king.y = 201;
    active = true;
    step(0.05);
    render();
    updateHUD();
    check(king.windup > 3 && hp === 100, "warning");
    $("meteor").click();
    check(
      king.stun === 3 && king.hp < king.max && cooldown === 20,
      "interrupt",
    );
    step(0.1);
    $("meteor").click();
    check(cooldown === 19.9 && hp === 100, "cooldown");
    king.stun = 0;
    king.attacked = false;
    for (let i = 0; i < 85; i++) step(0.05);
    check(hp === 80, "uninterrupted strike");
    perks.shatter = 1;
    king.slow = 1;
    const life = king.hp;
    impact(king, { dmg: 10, color: "white" });
    check(king.hp === life - 15, "frost synergy");
    king.y = 476;
    hp = 30;
    step(0.05);
    check(ended, "breach");
    $("restart").click();
    check(
      wave === 1 &&
        hp === 100 &&
        gold === 160 &&
        !ended &&
        !cooldown &&
        !enemies.length &&
        !Object.keys(perks).length &&
        best >= 1,
      "restart",
    );
    const priorBanner = banner,
      priorBest = best;
    best = 0;
    banner = banners[0];
    updateHUD();
    $("record").click();
    check(
      $("standards").querySelectorAll(":disabled").length === 3,
      "locked banners",
    );
    $("dismiss").click();
    wave = 2;
    active = true;
    hp = 60;
    spawned = total = 1;
    step(0.01);
    check(
      hp === 70 && $("reward").textContent.includes("Falcon"),
      "repair and unlock",
    );
    $("options").firstChild.click();
    $("record").click();
    $("standards").children[1].click();
    reset();
    check(
      banner.name === "Falcon" &&
        localStorage.getItem("htc-banner") === "Falcon",
      "banner persists",
    );
    wave = 6;
    $("start").click();
    check($("record").disabled, "banner locked during combat");
    spawn();
    spawn();
    const guard = enemies[1];
    check(guard.kind === "guard", "guard spawn");
    const full = guard.hp;
    impact(guard, { dmg: 10, color: "white" });
    check(guard.hp === full - 5, "guard shield");
    for (const e of enemies) {
      e.x = 210;
      e.y = 360;
    }
    step(0.01);
    check(
      Math.abs(slots[6].cd - types.arrow.rate / 1.2) < 0.001,
      "Falcon speed",
    );
    bullets = [];
    banner = banners[2];
    slots[6].type = "frost";
    slots[6].cd = 0;
    step(0.01);
    check(
      enemies.every((e) => e.slow > 0),
      "Glacier area chill",
    );
    const chilled = guard.hp;
    impact(guard, { dmg: 10, color: "white" });
    check(guard.hp === chilled - 10, "chill disables shield");
    banner = banners[3];
    enemies[0].x = 155;
    const nearby = enemies[0].hp;
    bullets.push({
      type: "cannon",
      target: guard,
      x: guard.x,
      y: guard.y,
      dmg: 10,
      v: 270,
      color: "white",
    });
    step(0.01);
    check(enemies[0].hp === nearby - 10, "Ember splash");
    banner = priorBanner;
    best = priorBest;
    localStorage.setItem("htc-banner", banner.name);
    localStorage.setItem("htc-best", best);
    reset();
    wave = 7;
    for (let i = 0; i < 6; i++) spawn();
    const bat = enemies[3],
      wyvern = enemies[5],
      ground = enemies[0];
    check(bat.air && wyvern.air && wyvern.kind === "wyvern", "flying waves");
    enemies = [bat, ground, wyvern];
    for (const e of enemies) {
      e.x = 210;
      e.y = 340;
      e.v = 0;
      e.hp = e.max = 500;
    }
    ground.y = 365;
    bat.y = 355;
    const tower = slots[6];
    tower.type = "ballista";
    step(0.01);
    check(
      bullets[0].target === bat && bullets[0].dmg === 72,
      "air priority and damage",
    );
    render();
    bullets = [];
    tower.type = "cannon";
    tower.cd = 0;
    step(0.01);
    check(bullets[0].target === ground, "ground targeting");
    bullets[0].x = ground.x;
    bullets[0].y = ground.y;
    step(0.01);
    check(ground.hp < 500 && bat.hp === 500, "air ignores splash");
    tower.type = "storm";
    tower.cd = 0;
    const beforeStorm = ground.hp;
    step(0.01);
    render();
    check(
      bat.hp < 500 && wyvern.hp < 500 && ground.hp < beforeStorm,
      "mixed chain",
    );
    reset();
    const original = field;
    for (const map of maps) {
      field = map;
      reset();
      check(slots.length === 7 && slots[0].x === map.sites[0][0], "map sites");
      for (let i = 0; i < map.lanes.length; i++) spawn();
      slots[6].type = null;
      for (let j = 0; j < 235; j++) {
        step(0.05);
        for (const e of enemies)
          check(
            Math.abs(e.x - laneX(map.lanes[e.lane], e.y)) < 24,
            "road alignment",
          );
      }
      for (const level of [1, 2, 3, 5, 6, 7, 10, 20]) {
        reset();
        wave = level;
        updateHUD();
        check(
          $("forecast").classList.contains("air") === level >= 3,
          "pre-wave alert",
        );
        $("start").click();
        while (spawned < total) spawn();
        const warning = $("forecast").textContent;
        for (const kind of ["bat", "wyvern"]) {
          const count = enemies.filter((e) => e.kind === kind).length;
          check(
            count
              ? warning.includes(count + " " + kind)
              : !warning.includes(kind),
            "accurate air count",
          );
        }
      }
    }
    field = original;
    reset();
    const scores = maps.map((m) => m.best);
    const savedHero = hero;
    for (const map of maps) map.best = 0;
    field = maps[0];
    reset();
    selectMap(maps[1]);
    check(field === maps[0] && !available(maps[2]), "locked map rejected");
    for (const [i, map] of maps.entries()) {
      field = map;
      reset();
      wave = 4;
      recordClear();
      reset();
      wave = 2;
      recordClear();
      check(map.best === 4 && !earned(heroes[i]), "separate runs do not stack");
      wave = 5;
      active = true;
      spawned = total = 1;
      check(!earned(heroes[i]), "starting wave does not unlock");
      step(0.01);
      check(
        hero === heroes[i] &&
          map.best === 5 &&
          $("victory").textContent.includes(hero.name),
        "hero unlock",
      );
      if (i < 2) check(available(maps[i + 1]), "next map unlocked");
      $("options").firstChild.click();
      reset();
      $("start").click();
      spawn();
      const enemy = enemies[0];
      enemy.hp = 100;
      $("pause").click();
      $("skill").click();
      check(!spent, "pause blocks hero");
      $("pause").click();
      updateHUD();
      $("skill").click();
      check(spent, "cast hero");
      if (i === 0) {
        slots[6].cd = 1;
        step(0.1);
        check(Math.abs(slots[6].cd - 0.8) < 0.001, "rally speed");
      } else if (i === 1) check(enemy.slow === 6, "blizzard");
      else check(enemy.hp === 70, "wildfire");
      $("skill").click();
      check(enemy.hp >= 70 && $("skill").disabled, "once per wave");
    }
    maps.forEach((m, i) => {
      m.best = scores[i];
      localStorage.setItem("htc-wave-" + m.name, m.best);
    });
    hero = savedHero;
    if (hero) localStorage.setItem("htc-hero", hero.name);
    else localStorage.removeItem("htc-hero");
    field = original;
    reset();
    reset();
    choose("arrow");
    clickSlot(slots[0]);
    clickSlot(slots[0]);
    $("upgrade").click();
    $("start").click();
    const old = slots[0].log;
    clickSlot(slots[0]);
    $("sell").click();
    check(gold === 50 && slots[0].type, "sell confirmation");
    $("sell").click();
    check(gold === 132 && !slots[0].type, "sell with upgrades");
    clickSlot(slots[0]);
    spawn();
    const remainingLife = enemies[0].hp;
    impact(enemies[0], { type: "arrow", log: old, dmg: 10000, color: "white" });
    check(
      old.dmg === remainingLife && slots[0].log.dmg === 0,
      "overkill and sold projectile",
    );
    finishTally();
    check(lastReport[0].sold && lastReport.length === 3, "sold and rebuilt");
    reset();
    check(!lastReport.length && slots[6].spent === 0, "restart clears damage");
    for (const type in types) {
      const first = stats(type, 1),
        max = stats(type, 5);
      check(max.dmg > first.dmg && max.delay < first.delay, "upgrade scaling");
    }
    result.textContent = "PASS";
  } catch (error) {
    result.textContent = error.stack;
    throw error;
  } finally {
    saveKeys.forEach((key, i) => {
      if (saves[i] === null) localStorage.removeItem(key);
      else localStorage.setItem(key, saves[i]);
    });
  }
})();
