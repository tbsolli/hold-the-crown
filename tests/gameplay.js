(() => {
  const result = parent.document.getElementById("result");
  const saveKeys = [
    kingdomKey,
    "htc-roster",
    "htc-best",
    "htc-banner",
    "htc-hero",
    "htc-mode",
    ...maps.flatMap((m) => [recordKey(m, 1), recordKey(m, 2)]),
    "htc-map",
    ...maps.map((m) => "htc-wave-" + m.name),
  ];
  const saves = saveKeys.map((key) => localStorage.getItem(key));
  try {
    kingdom = newKingdom();
    hero = undefined;
    difficulty = 0;
    field = maps[0];
    for (const m of maps) {
      m.best = 0;
      m.records = [0, 0, 0];
      m.stars = 0;
    }
    let seedTest = 9;
    Math.random = () =>
      (seedTest = (seedTest * 16807) % 2147483647) / 2147483647;
    function check(condition, label) {
      if (!condition) throw Error(label);
    }
    function clickSlot(s) {
      const b = C.getBoundingClientRect();
      C.dispatchEvent(
        new MouseEvent("click", {
          clientX: b.left + (b.width * s.x) / W,
          clientY: b.top + (b.height * s.y) / H,
        }),
      );
    }
    reset();
    function build(s, type) {
      clickSlot(s);
      check(shop.open && !s.type, "empty site opens choices");
      shop.querySelector('[data-type="' + type + '"]').click();
      check(!shop.open && s.type === type, "purchase " + type);
    }
    clickSlot(slots[3]);
    $("dismissBuild").click();
    check(gold === 160 && !slots[3].type, "cancel free");
    build(slots[3], "cannon");
    check(gold === 75 && slots[3].type === "cannon", "purchase");
    clickSlot(slots[3]);
    check(gold === 75 && $("workshop").open, "inspect without spending");
    $("upgrade").click();
    check($("workshop").open, "upgrade keeps tower selected");
    check($("upgrade").disabled, "upgrade blocked");
    $("cancelTower").click();
    check(gold === 15 && slots[3].level === 2, "upgrade and insufficient gold");
    clickSlot(slots[1]);
    check(
      [...towerButtons].every((b) => b.disabled),
      "cannot overspend",
    );
    $("dismissBuild").click();
    check(!$("start").hidden && $("meteor").hidden, "planning controls");
    $("pause").click();
    check($("menu").open && !$("mapButton").disabled, "planning menu");
    $("resume").click();
    $("speed").click();
    $("start").click();
    clickSlot(slots[0]);
    const shopClock = clock;
    frame(120);
    check(shop.open && clock === shopClock, "build pauses simulation");
    $("dismissBuild").click();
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
    clickSlot(slots[3]);
    $("branches").firstChild.click();
    const choice = $("branches").firstChild;
    const liveClock = clock;
    frame(280);
    check(
      clock > liveClock && $("workshop").open && $("upgrade").disabled,
      "live upgrades keep wave running",
    );
    gold += 95;
    updateHUD();
    check(
      !$("upgrade").disabled && choice.getAttribute("aria-pressed") === "true",
      "live income keeps selected path",
    );
    gold -= 95;
    updateHUD();
    for (let i = 0; i < 2400 && active; i++) step(1 / 60);
    check(!$("workshop").open, "wave reward closes workshop");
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
    check(
      $("reward").textContent.includes("+48 gold") &&
        $("options").querySelectorAll(".perkIcon").length === 3,
      "wave reward presentation",
    );
    $("summary").click();
    check($("report").open && $("ranking").children.length === 2, "report");
    $("return").click();
    $("options").firstChild.click();
    check(
      Object.keys(perks).length === 1 && !$("cards").open,
      "card selection",
    );
    check($("survey").open,"perk also leads to road choice");
    $("skipBend").click();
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
    inspectTower(slots[6]);
    king.y = 476;
    hp = 30;
    step(0.05);
    check(ended && !$("workshop").open, "breach closes workshop");
    $("finalStats").click();
    $("defenseTab").click();
    check(
      lastDefense.spells === 20 &&
        lastDefense.lanes[king.lane].lost === 30 &&
        $("reportTime").textContent.includes("50%") &&
        $("ranking").textContent.includes("Boss ability"),
      "boss ability separate from capped gate loss",
    );
    $("towerTab").click();
    check(
      $("ranking").children.length === lastReport.length,
      "tower ranking restored",
    );
    $("return").click();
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
        const plan = assaultFor(level);
        if (plan) {
          check(plan.end <= total && plan.start > total / 3, "assault window");
          for (let i = plan.start; i < plan.end; i++)
            check(
              enemies[i].kind === assaultKind(plan, i) &&
                enemies[i].lane === plan.lane,
              "scouted assault",
            );
        } else check(level === 1, "intro only");
        const warning = $("forecast").textContent;
        for (const kind of ["bat", "wyvern", "dragon"]) {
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
    slots[6].type = null;
    spawn();
    const siegeUnit = enemies[0];
    Object.assign(siegeUnit, { kind: "ironclad", hp: 1000 });
    impact(siegeUnit, { type: "arrow", dmg: 100, color: "#ffffff" });
    check(siegeUnit.hp === 960, "iron armor");
    for (let i = 0; i < 3; i++)
      impact(siegeUnit, { type: "arrow", dmg: 100, color: "#fff" });
    check(
      siegeUnit.hp === 780 && siegeUnit.arrowHits === 3,
      "fourth arrow hits exposed ironclad",
    );
    Object.assign(siegeUnit, { kind: "sapper", v: 100, y: 260 });
    step(0.05);
    check(siegeUnit.y === 268.5, "sprint");
    siegeUnit.slow = 1;
    step(0.05);
    check(Math.abs(siegeUnit.y - 270.9) < 0.01, "sprint counter");
    reset();
    const scores = maps.map((m) => m.best);
    const savedHero = hero;
    for (const map of maps) map.best = 0;
    field = maps[0];
    reset();
    selectMap(maps[1]);
    check(field === maps[0] && !available(maps[2]), "locked map rejected");
    for (const [i, map] of maps.slice(0, 3).entries()) {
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
    build(slots[0], "arrow");
    clickSlot(slots[0]);
    $("upgrade").click();
    $("cancelTower").click();
    $("start").click();
    const old = slots[0].log;
    clickSlot(slots[0]);
    $("sell").click();
    check(gold === 50 && slots[0].type, "sell confirmation");
    $("sell").click();
    check(gold === 132 && !slots[0].type, "sell with upgrades");
    build(slots[0], "arrow");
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
    reset();
    spawn();
    spawn();
    spawn();
    {
      const [ground, neighbor, flying] = enemies;
      for (const e of enemies)
        Object.assign(e, { hp: 1000, max: 1000, x: 210, y: 210 });
      flying.air = true;
      const caster = {
        type: "alchemist",
        x: 210,
        y: 190,
        log: { total: 0, dmg: 0 },
        path: 0,
        level: 1,
      };
      orderAttack(caster, ground, 100);
      check(ground.poison && neighbor.poison && !flying.poison, "ground gas");
      ignite(ground);
      ignite(ground);
      check(
        ground.hp === 760 && neighbor.hp === 956.25 && flying.hp === 1000,
        "one ignition per gas",
      );
      check(caster.log.dmg === 283.75, "ignition credit");
      caster.type = "shrine";
      orderAttack(caster, ground, 100);
      check(ground.hp === 645, "shrine mark");
      clock += 2.1;
      damage(ground, 100, "#fff");
      check(ground.hp === 545, "mark expiry");
      caster.type = "druid";
      orderAttack(caster, ground, 100);
      check(ground.root === 0.29, "druid root");
      ground.kind = "boss";
      ground.root = 0;
      orderAttack(caster, ground, 100);
      check(!ground.root, "boss resists vines");
      caster.type = "necromancer";
      ground.hp = 1;
      orderAttack(caster, ground, 100);
      check(ground.dead && neighbor.hp === 871.25, "curse echo");
      neighbor.slow = 1;
      chainLightning(caster, neighbor, 100, "#fff", 1);
      check(neighbor.hp === 751.25, "shock");
    }
    for (const type in types) {
      const first = stats(type, 1),
        max = stats(type, 5);
      check(max.dmg > first.dmg && max.delay < first.delay, "upgrade scaling");
    }

    for (const type in types)
      for (const path of [1, 2]) {
        reset();
        gold = 1000;
        const site = slots[0];
        build(site, type);
        clickSlot(site);
        $("upgrade").click();
        check(
          $("upgrade").disabled && $("branches").children.length === 2,
          "choice required",
        );
        $("branches").children[path - 1].click();
        $("upgrade").click();
        check(
          site.path === path &&
            site.level === 3 &&
            gold === 845 - types[type].cost,
          "level 3 " + type,
        );
        for (let i = 0; i < 2; i++) {
          $("upgrade").click();
        }
        check(site.level === 5 && site.path === path, "permanent choice");
        slots[6].type = null;
        for (let i = 0; i < 4; i++) {
          spawn();
          Object.assign(enemies[i], {
            hp: 5000,
            max: 5000,
            x: site.x,
            y: site.y - 30 - i * 12,
            v: 0,
          });
        }
        for (let k = 0; k < 55; k++) step(0.02);
        check(
          site.log.total > 0 && site.log.total === site.log.dmg,
          "damage " + type + path,
        );
        if (type === "frost")
          check(
            path === 1 ? enemies[3].slow > 0 : enemies[0].root > 0,
            "frost branch",
          );
        if (type === "storm" || type === "ballista")
          check(
            enemies[2].hp < 5000 ===
              (type === "storm" ? path === 1 : path === 2),
            "multi hit",
          );
        gold = 700;
        clickSlot(site);
        check(
          $("upgrade").disabled && $("branches").children.length === 2,
          "rune required",
        );
        $("branches").children[2 - path].click();
        $("upgrade").click();
        check(
          site.level === 6 &&
            site.rune === 3 - path &&
            site.path === path &&
            gold === 425,
          "independent rune",
        );
        check(
          !chargeRune(site) && !chargeRune(site) && chargeRune(site),
          "every third",
        );
        clickSlot(site);
        $("upgrade").click();
        check(
          site.level === 7 && gold === 65 && site.rune === 3 - path,
          "rune mastery",
        );
        check(!chargeRune(site) && chargeRune(site), "every second");
        const rune = runes[type][site.rune - 1];
        bullets = [];
        for (const e of enemies) e.fire = null;
        const target = enemies[0];
        for (const e of enemies)
          Object.assign(e, {
            hp: 5000,
            max: 5000,
            slow: 2,
            dead: false,
            x: site.x,
            y: site.y,
          });
        for (const e of enemies) {
          e.expires = 0;
          e.poison = e.curse = null;
        }
        const before = site.log.dmg;
        triggerRune(rune, target, 100, site.log);
        const expected = {
          elf: 110,
          moon: 90,
          gas: 264,
          sun: 560,
          thorn: 200,
          winter: 440,
          lance: 110,
          skyfire: 180,
          dark: 300,
          star: 300,
        };
        if (rune[3] === "gas") {
          site.cd = 9;
          for (let i = 0; i < 55; i++) step(0.02);
        }
        check(
          Math.abs(site.log.dmg - before - expected[rune[3]]) < 0.01,
          "rune damage " + rune[0],
        );
        clickSlot(site);
        check($("upgrade").disabled, "cannot ascend without funds");
        $("cancelTower").click();
        gold += 480;
        clickSlot(site);
        $("upgrade").click();
        check(
          site.level === 8 && gold === 65 && site.log.level === 8,
          "legendary upgrade " + type,
        );
        check(
          !chargeRune(site) && chargeRune(site).pair[1] === legends[type][1],
          "legendary second rune",
        );
        clickSlot(site);
        check($("upgrade").disabled, "legendary cap");
        const refund = Math.floor(site.spent * 0.75);
        $("sell").click();
        $("sell").click();
        check(gold === 65 + refund, "refund includes rune");
        build(site, type);
        check(!site.path && !site.rune, "sale clears branch");
      }
    reset();
    {
      const host = slots[6],
        partner = slots[0];
      gold = 700;
      build(partner, "storm");
      clickSlot(partner);
      $("upgrade").click();
      $("cancelTower").click();
      clickSlot(host);
      $("upgrade").click();
      check(!eligible(host, partner), "level gate");
      clickSlot(host);
      $("branches").firstChild.click();
      $("upgrade").click();
      clickSlot(host);
      host.aim = "support";
      $("fusion").click();
      check($("confirmFusion").disabled, "no auto fusion");
      $("partners").firstChild.click();
      $("confirmFusion").click();
      check(
        host.echo.type === "storm" &&
          host.echo.aim === "support" &&
          host.echo.level === 2 &&
          !partner.type &&
          host.spent === 420 &&
          gold === 280,
        "fusion economy",
      );
      build(partner, "druid");
      check(!eligible(host, partner), "single fusion");
      $("start").click();
      spawn();
      spawned = total;
      Object.assign(enemies[0], { hp: 5, x: host.x, y: host.y - 10 });
      step(0.02);
      check(
        lastReport[0].partner === "storm" &&
          lastReport[0].kills === 1 &&
          lastReport[0].dmg === 5,
        "hybrid kill and capped damage",
      );
      $("summary").click();
      check(
        $("ranking").textContent.includes("MVP") &&
          $("ranking").textContent.includes("100.0%") &&
          $("ranking").textContent.includes("DPS"),
        "report shares",
      );
      $("return").click();
      $("options").firstChild.click();
      if ($("survey").open) $("skipBend").click();
      const balance = gold;
      clickSlot(host);
      $("sell").click();
      $("sell").click();
      check(!host.echo && gold === balance + 315, "hybrid sale");
      reset();
      wave = 3;
      spawned = 14;
      spawn();
      const elite = enemies[0];
      check(!!elite.elite, "elite wave");
      damage(elite, 10000, "#fff");
      check(gold === 168 + units[elite.kind].gold, "elite premium");
      reset();
      wave = 5;
      total = waveSize(5);
      spawned = Math.floor(total / 3);
      spawn();
      damage(enemies[0], 1e5, "#fff");
      check(loot.size === 1 && loot.has(drop), "boss treasure");
      for (let i = 1; i < 6; i++) lootBoss();
      check(
        loot.size === 6 &&
          stats("arrow", 1).range ===
            types.arrow.range + 6 + 14 + (relic(6) ? 8 : 0),
        "unique and active treasures",
      );
      const startGold = gold;
      lootBoss();
      check(gold === startGold + 100, "completed collection");
      reset();
      check(loot.size === 0 && !drop, "run reset");
    }
    wave = 5;
    for (let i = 0; i < 23; i++) spawn();
    const healer = enemies.find((e) => e.kind === "healer"),
      nec = enemies.find((e) => e.kind === "necro");
    check(
      healer && nec && enemies.some((e) => e.kind === "siege"),
      "new troops",
    );
    const friend = enemies[2];
    friend.hp = 1;
    friend.x = healer.x;
    support(healer, 3);
    check(friend.hp > 1, "heal allies");
    damage(friend, 5000, "#fff");
    support(nec, 3);
    check(enemies.at(-1).raised && revivals === 1, "raise fallen");
    {
      maps[9].best = 5;
      maps[10].best = 5;
      maps[12].best = 5;
      check(
        available(maps[13]) && !available(maps[14]),
        "either road opens Glasspeak",
      );
      maps[11].best = 5;
      check(available(maps[14]) && !available(maps[16]), "secret gates");
      for (const m of maps.slice(9)) m.best = 0;
    }
    for (const [i, map] of maps.entries()) {
      check(available(map), "unlock " + i);
      field = map;
      wave = 5;
      for (difficulty = 0; difficulty < 3; difficulty++) {
        recordClear();
        check(map.stars === difficulty + 1, "stars " + i);
      }
      difficulty = 0;
    }
    reset();
    field = maps[1];
    charging({ windup: 0.01, attacked: true }, 0.02);
    check(slots[6].cd === 3 && hp === 100, "Frost Queen disables towers");
    field = maps[2];
    const ash = { windup: 0.01, attacked: true, hp: 42, max: 100 };
    charging(ash, 0.02);
    check(ash.hp === 77 && hp === 90, "Ash Lord restores health");
    for (const [i, map] of maps.entries()) {
      field = map;
      reset();
      wave = 5;
      $("start").click();
      spawned = Math.floor(total / 3);
      spawn();
      spawn();
      const [boss, escort] = enemies;
      Object.assign(boss, { y: 201, x: 210, hp: 500, max: 1000, v: 20 });
      Object.assign(escort, {
        y: 200,
        x: 210,
        hp: 10,
        max: 100,
        v: 20,
        slow: 1,
      });
      charging(boss, 0.01);
      updateHUD();
      $("meteor").click();
      check(boss.stun === 3 && !boss.windup, "interrupt " + map.name);
      Object.assign(boss, { stun: 0, windup: 0.01, hp: 500 });
      Object.assign(escort, { hp: 10, dead: false });
      cooldown = 0;
      charging(boss, 0.02);
      check(
        [
          hp === 80,
          slots[6].cd === 3,
          boss.hp === 850,
          escort.v === 29,
          boss.max === 1220,
          cooldown === 7 && hp === 88,
          escort.hp === 70 && !escort.slow,
          boss.y === 286,
          slots[6].cd === 5,
          hp === 85 && boss.v === 25,
        ][rulerRow(i)],
        "unique attack " + map.name,
      );
    }
    reset();
    field = maps[2];
    selectMap(maps[9], 2);
    check(
      field === maps[9] && difficulty === 2 && gold === 210,
      "completed campaign and relics",
    );
    openMaps();
    check($("world").querySelectorAll("button").length === 10, "atlas");
    $("chapters").lastElementChild.click();
    $("world").querySelectorAll("button")[9].click();
    check(
      $("travel").textContent.includes("Eclipse Keep") && !$("travel").disabled,
      "Conquest travel",
    );
    check(
      new Set(trials.map((t) => t.name)).size === maps.length,
      "unique trials",
    );
    $("closeMaps").click();

    kingdom = newKingdom();
    $("kingdomButton").click();
    $("construct").click();
    $("construct").click();
    check(
      kingdom.levels.mine === 1 && kingdom.stone === 0 && kingdom.iron === 0,
      "one affordable mine",
    );
    $("leaveTown").click();
    check(
      creditStars() === maps.length * modes.length && creditStars() === 0,
      "credit old records once",
    );
    const { stone, iron } = kingdom;
    wave = 5;
    difficulty = 1;
    hero = heroes[0];
    collectResources(hero);
    check(
      kingdom.stone === stone + 4 && kingdom.iron === iron + 4,
      "mine, boss and hard income",
    );
    check(trainingFor(hero).xp === 1, "hero xp");
    $("kingdomButton").click();
    const beforeForge = stats("arrow", 1).dmg;
    for (const button of Array.from($("districts").children).slice(1)) {
      button.click();
      $("construct").click();
    }
    $("leaveTown").click();
    check(stats("arrow", 1).dmg === beforeForge * 1.04, "forge damage");
    reset();
    check(
      JSON.stringify(kingdom) === JSON.stringify(readKingdom()),
      "saved kingdom survives restart",
    );
    trainingFor(hero).xp = 3;
    $("start").click();
    spawn();
    updateHUD();
    $("skill").click();
    check(rally === 6, "hero focus");
    $("meteor").click();
    check(cooldown === 17, "academy with relic");
    $("pause").click();
    $("kingdomButton").click();
    check($("construct").disabled, "no construction during wave");
    $("leaveTown").click();
    $("resume").click();
    reset();
    trainingFor(hero).xp = 8;
    $("heroPicker").click();
    $("training").querySelector(".warGroup button:last-child").click();
    $("closeHeroes").click();
    hp = 50;
    $("start").click();
    spawn();
    updateHUD();
    $("skill").click();
    check(rally === 5 && hp === 62, "guardian replaces focus");
    enemies = [];
    spawned = total;
    step(0.01);
    check(hp === 62 + 5 + (banner.repair || 0) + 2 + 2, "barracks repair");
    $("spoils").click();
    check($("cards").open && $("kingdom").open, "inspect kingdom from spoils");
    $("leaveTown").click();
    $("options").firstChild.click();

    kingdom.stone = 78;
    kingdom.iron = 26;
    kingdom.levels.mine = 3;
    $("kingdomButton").click();
    $("districts").firstChild.click();
    $("construct").click();
    check(
      readKingdom().levels.mine === 4 &&
        $("construct").disabled &&
        kingdom.iron === 0,
      "fourth level saved",
    );
    $("leaveTown").click();
    {
      field = maps[0];
      difficulty = 0;
      const legacy = newKingdom();
      delete legacy.talents;
      delete legacy.awards;
      legacy.stone = 17;
      localStorage.setItem(kingdomKey, JSON.stringify(legacy));
      kingdom = readKingdom();
      reset();
      check(
        unspent() === 1 && !badgesReady() && kingdom.stone === 17,
        "legacy kingdom",
      );
      openCouncil("skills");
      const first = () => $("warBody").querySelector(".warGroup button");
      first().click();
      check(
        !unspent() &&
          readKingdom().talents[0] === 1 &&
          first().nextElementSibling.disabled,
        "save talent and enforce budget",
      );
      $("warBody").lastChild.click();
      check(unspent() === 1 && !trained(0, 1), "refund talent");
      $("leaveCouncil").click();
      wave = 3;
      guardLane = 0;
      $("start").click();
      openCouncil("skills");
      check(first().disabled, "no training during wave");
      $("leaveCouncil").click();
      spawn();
      const guard = soldiers[0],
        foe = enemies[0];
      Object.assign(foe, {
        kind: "knight",
        lane: 0,
        x: guard.x,
        y: guard.y - 10,
        hp: 999,
        max: 999,
      });
      spawnTimer = 10;
      const shot = { type: "arrow", dmg: 100, color: "#fff" };
      impact(foe, shot);
      check(foe.hp === 934, "knight armor");
      step(0.05);
      check(
        foe.blocker === guard && foe.y === guard.y - 10 && blocks === 1,
        "guard intercepts",
      );
      impact(foe, shot);
      check(
        foe.hp === 809,
        "blocked knight loses armor and takes bonus arrow damage",
      );
      guard.cool = 0;
      step(0.05);
      check(defense.damage > 0 && defense.kills === 0, "guard damage recorded");
      guard.hp = 0.05;
      step(0.05);
      check(
        !foe.blocker && guard.returning > 0 && foe.y > guard.y - 10,
        "release on guard death",
      );
      check(defense.falls === 1, "guard falls recorded");
      guard.returning = 0.02;
      foe.air = true;
      step(0.05);
      check(guard.hp === guard.max && !foe.blocker, "return and ignore air");
      Object.assign(foe, { kind: "troll", hp: 50, max: 100, slow: 0 });
      foeTrait(foe, 1);
      foe.slow = 1;
      foeTrait(foe, 1);
      check(foe.hp === 52.5, "chill stops healing");
      foe.kind = "dragon";
      foeTrait(foe, 0.05);
      check(slots[6].cd === 1.4, "dragon scorches a tower");
      reset();
      wave = 4;
      $("start").click();
      spawned = assaultFor(wave).start;
      cooldown = 10;
      spawn();
      check(cooldown === 5, "moonrise at assault");
      award("wall");
      claim("wall");
      check(badgesReady() === 1, "claim locked during combat");
      reset();
      const before = kingdom.stone;
      claim("wall");
      award("wall");
      claim("wall");
      check(
        kingdom.stone === before + 6 && readKingdom().awards.wall === 2,
        "honor paid once",
      );
    }
    {
      kingdom = newKingdom();
      difficulty = 0;
      for (const map of maps) {
        field = map;
        reset();
        wave = trialWave;
        updateHUD();
        const original = assaultFor(wave);
        $("planning").click();
        $("trialToggle").click();
        const plan = assaultFor(wave);
        check(
          plan.key === "trial" &&
            plan.end - plan.start === 12 &&
            plan.lane === original.lane &&
            $("scouts").textContent.includes(plan.name),
          "trial scout " + map.name,
        );
        $("trialToggle").click();
        check(
          !trialOn && assaultFor(wave).key === original.key,
          "cancel trial",
        );
        $("trialToggle").click();
        $("closeIntel").click();
        $("start").click();
        while (spawned < total) spawn();
        for (let i = plan.start; i < plan.end; i++) {
          const e = enemies[i];
          const elite = e.elite === "armored" ? 2 : e.elite ? 1.35 : 1;
          check(
            e.lane === plan.lane &&
              e.kind === assaultKind(plan, i) &&
              e.marked &&
              e.max ===
                Math.round(
                  units[e.kind].hp * elite * wavePressure(wave) * 1.25,
                ),
            "trial troops " + map.name,
          );
        }
        enemies[plan.start].y = 480;
        for (const e of enemies) if (e.y < 475) damage(e, 100000, "#fff");
        step(0.01);
        check(
          wave === 5 &&
            !trialWon() &&
            trialKills === 11 &&
            $("victory").textContent.includes("11/12"),
          "missed trial",
        );
        reset();
        check(!trialOn && !trialWon(), "reset trial");
      }
      field = maps[0];
      kingdom.stars = starCount();
      for (const [mode, first] of [
        [0, true],
        [0, false],
        [1, true],
      ]) {
        difficulty = mode;
        reset();
        wave = trialWave;
        trialOn = true;
        const { stone, iron } = kingdom;
        $("start").click();
        while (spawned < total) spawn();
        for (const e of enemies) damage(e, 100000, "#fff");
        const before = gold;
        step(0.01);
        check(
          wave === 5 &&
            !trialOn &&
            trialWon() &&
            readKingdom().crowns.length === mode + 1 &&
            gold === before + 72 + 60 &&
            kingdom.stone === stone + 3 + (first ? 12 : 0) &&
            kingdom.iron === iron + 1 + mode + (first ? 4 : 0),
          "trial rewards and persistence",
        );
      }
      difficulty = 0;
      reset();
      const tower = slots[6];
      clickSlot(tower);
      $("aim").value = "support";
      $("aim").dispatchEvent(new Event("change"));
      $("cancelTower").click();
      const line = ["runner", "healer", "brute", "bat"].map((kind, i) => ({
        kind,
        air: !!units[kind].air,
        x: tower.x,
        y: tower.y - 10 - i * 15,
        hp: units[kind].hp,
      }));
      enemies = line;
      function shot() {
        tower.cd = 0;
        bullets = [];
        fireTower(tower, 0.01);
        return bullets[0].target;
      }
      check(shot() === line[1], "support priority");
      line[1].y = 10;
      check(shot() === line[0], "out of range fallback");
      tower.aim = "strong";
      check(shot() === line[2], "highest HP priority");
      tower.aim = "air";
      check(shot() === line[3], "air priority");
      tower.aim = "first";
      check(shot() === line[0], "gate priority");
      clearSite(tower);
      check(tower.aim === "auto", "sale resets aim");
      reset();
    }
    {
      kingdom = newKingdom();
      difficulty = 0;
      for (const map of maps) {
        field = map;
        reset();
        check(
          slots.every(
            (s) => Math.hypot(champion.x - s.x, champion.y - s.y) > 30,
          ),
          "clear hero spawn " + map.name,
        );
      }
      field = maps[0];
      for (const [i, h] of heroes.entries()) {
        maps[i].best = 5;
        equip(h);
        reset();
        check(hero === h, "equip " + h.name);
        const talent = trainingFor(h);
        talent.xp = 8;
        $("heroPicker").click();
        $("training").lastChild.lastChild.click();
        check(
          readKingdom().training[i].path === 2,
          "attack path saved " + h.name,
        );
        $("closeHeroes").click();
        const x = champion.x;
        moveHero(110, 260);
        step(0.05);
        check(champion.x < x && champion.x > 110, "walk " + h.name);
        for (let j = 0; j < 20; j++) step(0.1);
        check(
          champion.x === 110 && champion.y === 260 && !champion.moving,
          "arrive " + h.name,
        );
        $("start").click();
        spawn();
        spawn();
        const [foe, ally] = enemies;
        for (const e of enemies)
          Object.assign(e, {
            hp: 500,
            max: 500,
            x: 120,
            y: 250,
            kind: "raider",
            air: false,
          });
        ally.kind = "healer";
        stepChampion(0.05);
        check(
          defense.fighter.damage > 0 && defense.fighter.name === h.name,
          "hero attack " + h.name,
        );
        if (i === 4)
          check(
            ally.hp < 500 && foe.hp === 500 && ally.timer === 2.5,
            "assassin prioritizes support",
          );
        if (i === 5) check(ally.hp < 500 && foe.hp < 500, "ranger twin shot");
        champion.cd = 0;
        ally.air = foe.air = true;
        const dealt = defense.fighter.damage;
        stepChampion(0.05);
        check(
          (defense.fighter.damage === dealt) === [0, 3, 4].includes(i),
          "hero air eligibility " + h.name,
        );
        hp = 60;
        soldiers[0].hp = 0;
        soldiers[0].returning = 3;
        const remaining = foe.hp;
        updateHUD();
        $("skill").click();
        if (i === 3)
          check(
            hp === 80 &&
              soldiers[0].hp === soldiers[0].max &&
              !soldiers[0].returning,
            "sanctuary restores soldiers",
          );
        if (i === 4)
          check(
            foe.hp === remaining - Math.ceil(remaining * 0.8),
            "ambush damage",
          );
        if (i === 5) check(foe.hp === remaining - 51, "nightfall damage");
        check(spent && $("skill").disabled, "one ability " + h.name);
        render();
        enemies = [];
        spawned = total;
        step(0.01);
        $("summary").click();
        $("defenseTab").click();
        check(
          $("ranking").textContent.includes(h.name),
          "hero report " + h.name,
        );
        $("return").click();
        $("options").firstChild.click();
      }
      const old = newKingdom();
      old.training = old.training
        .slice(0, 3)
        .map(() => ({ xp: 8, ward: true }));
      localStorage.setItem(kingdomKey, JSON.stringify(old));
      kingdom = readKingdom();
      check(
        kingdom.training.length === 6 &&
          kingdom.training[2].ward &&
          kingdom.training[2].xp === 8 &&
          kingdom.training[3].xp === 0 &&
          kingdom.training.every((t) => t.path === 1),
        "legacy champion training",
      );
      hero = heroes[0];
      reset();
    }
    {
      hero = undefined;
      field = maps[0];
      difficulty = 0;
      kingdom = newKingdom();
      reset();
      check(!wildRune && $("seal").hidden, "clean opening");
      wave = 6;
      $("start").click();
      while (spawned <= 18) spawn();
      const shade = enemies[9],
        aegis = enemies[13],
        rift = enemies[18];
      check(
        shade.kind === "shade" &&
          aegis.kind === "aegis" &&
          rift.kind === "rift",
        "scouted ground threats",
      );
      render();
      const tower = slots[6];
      enemies = [shade];
      Object.assign(shade, { x: tower.x, y: 300, hp: 999 });
      tower.cd = 0;
      fireTower(tower, 0.01);
      check(cloaked(shade) && !bullets.length, "cloak prevents acquisition");
      damage(shade, 1, "white");
      fireTower(tower, 0.01);
      check(!cloaked(shade) && bullets[0].target === shade, "damage reveals");
      corruptionStep(shade, 1.6);
      check(cloaked(shade), "recloak");
      hero = heroes[0];
      champion.x = shade.x;
      champion.y = shade.y;
      check(!cloaked(shade), "hero reveals");
      hero = undefined;
      shade.blocker = {};
      check(!cloaked(shade), "soldier reveals");
      const hpBefore = aegis.hp;
      damage(aegis, 10, "white");
      check(aegis.layers === 3, "non-tower bypass");
      for (let i = 0; i < 4; i++) damage(aegis, 10, "white", tower.log);
      check(
        aegis.layers === 0 &&
          hpBefore - aegis.hp === 32 &&
          tower.log.dmg === 22,
        "shield and credited damage",
      );
      rift.y = 200;
      corruptionStep(rift, 0.2);
      check(rift.portal > 0, "blink telegraph");
      const frozen = { ...rift, slow: 1 };
      corruptionStep(frozen, 2);
      corruptionStep(rift, 2);
      corruptionStep(rift, 2);
      check(
        frozen.shifted && frozen.y === 200 && rift.y === 274 && rift.shifted,
        "blink once or interrupt",
      );
      for (const [i, map] of maps.entries()) {
        field = map;
        reset();
        wave = 3;
        prepareRune();
        const terrain = wildRune;
        $("planning").click();
        check(
          $("scouts").textContent.includes(terrain.power[0]) &&
            wildRune === terrain,
          "stable rune intel",
        );
        $("closeIntel").click();
        const visitor = {
          lane: terrain.lane,
          x: terrain.x,
          y: terrain.y,
          air: true,
          hp: 100,
          slow: 0,
        };
        pulseRune(visitor);
        check(!terrain.lit, "flyers skip terrain");
        visitor.air = false;
        pulseRune(visitor);
        pulseRune(visitor);
        check(
          terrain.lit &&
            visitor.crossed &&
            [
              visitor.root === 1,
              visitor.slow === 2,
              visitor.hp === 85,
              visitor.sunUntil === clock + 3,
              visitor.hp === 90,
            ][mapPowers[i]],
          "terrain " + map.name,
        );
        terrain.time = 0;
        const late = { ...visitor, crossed: false };
        pulseRune(late);
        check(!late.crossed, "expired terrain");
        wave = 5;
        prepareRune();
        check(!wildRune, "boss exception");
        $("start").click();
        spawned = Math.floor(total / 3);
        spawn();
        const boss = enemies[0];
        Object.assign(boss, {
          attacked: true,
          hp: 500,
          max: 1000,
          v: 20,
          y: 220,
          windup: 1,
        });
        phaseTwo(boss, 0.1);
        check(!boss.second, "initial channel protected");
        boss.windup = 0;
        phaseTwo(boss, 0.1);
        sealHUD();
        check(!$("seal").hidden && $("seal").disabled, "seal warning");
        const miss = { ...boss };
        phaseTwo(boss, 1.5);
        sealHUD();
        $("seal").click();
        check(
          boss.stun === 1 &&
            !boss.seal &&
            $("seal").hidden &&
            defense.surge.includes("stopped"),
          "break phase two",
        );
        phaseTwo(boss, 5);
        check(
          !sealBoss && boss.hp === 500 && boss.v === 20 && !boss.barrier,
          "seal stays broken",
        );
        phaseTwo(miss, 5);
        check(
          [miss.v === 28, miss.barrier, miss.hp === 620][i % 3],
          "surge " + map.name,
        );
      }
      field = maps[0];
      reset();
    }
    {
      kingdom = newKingdom();
      field = maps[0];
      field.best = 5;
      hero = heroes[0];
      difficulty = 0;
      reset();
      kingdom.stone = 9;
      kingdom.iron = 3;
      kingdom.crowns = maps.slice(0, 3).map((m) => trialKey(m, 0));
      check(!research("quarry") && !fit(0, "blade"), "districts required");
      kingdom.levels.library = 1;
      kingdom.levels.armory = 2;
      check(
        research("quarry") &&
          !research("shields") &&
          !kingdom.stone &&
          !kingdom.iron,
        "tuition and insufficient resources",
      );
      collectResources(null);
      check(kingdom.stone >= 4 && !research("quarry"), "one study per save");
      check(
        fit(0, "blade") && fit(0, "lens") && !fit(0, "bow") && !fit(0, "axe"),
        "crown budget and gear tiers",
      );
      check(
        championPower(kits[0]) > kits[0].power && intel.shade.includes("140"),
        "hero equipment effects",
      );
      saveKingdom();
      kingdom = readKingdom();
      check(!freeCrowns() && wears("lens") && studied("quarry"), "realm load");
      check(
        fit(0, "lens") &&
          fit(0, "bow") &&
          freeCrowns() === 1 &&
          championRange(kits[0]) === kits[0].range + 20,
        "refund and swap",
      );
      kingdom.stone = 99;
      kingdom.iron = 99;
      $("start").click();
      check(
        active && !fit(0, "bow") && !research("shields"),
        "no changes during combat",
      );
      reset();
      kingdom.gear[0].charm = "lens";
      kingdom.research.push("quarry", "hunt", "unknown");
      saveKingdom();
      kingdom = readKingdom();
      check(
        freeCrowns() === 1 &&
          wears("bow") &&
          !wears("lens") &&
          kingdom.research.length === 1,
        "sanitize overspent and locked items",
      );
      kingdom = newKingdom();
    }
    // The combat sprite sheets and field guide must agree on row order.
    {
      const rows = new Set();
      for (const kind of Object.keys(units)) {
        if (kind === "boss") continue;
        const sheet = unitSheet(kind);
        const row = unitRow(kind);
        const key = sheet.src + "#" + row;
        check(
          !rows.has(key) &&
            row >= 0 &&
            sheet.naturalHeight >= (row + 1) * 128 &&
            sheet.naturalWidth === 1024,
          "unique animated model for " + kind,
        );
        rows.add(key);
      }
      check(
        dusk.rulers.naturalHeight === 10 * 128 && kings.length === maps.length,
        "one ruler per map",
      );
      for (const [i, map] of maps.entries()) {
        const terrain = dusk["map" + i];
        check(
          terrain.naturalWidth === 2 * W && terrain.naturalHeight === 2 * H,
          "terrain size " + map.name,
        );
        field = map;
        paintTerrain();
        check(
          scenery.water.length > 0 && scenery.lights.length > 0,
          "terrain anchors " + map.name,
        );
        for (const [x, y] of scenery.water) {
          check(
            field.lanes.every((route) => Math.abs(laneX(route, y) - x) > 30),
            "no ripples on bridges",
          );
        }
      }
      field = maps[0];
      paintTerrain();
      reset();
      // Scenery must remain completely still with reduced effects.
      const sample = document.createElement("canvas");
      sample.width = W;
      sample.height = H;
      const ctx = sample.getContext("2d");
      const previous = g;
      function sceneryFrame(low, t) {
        reduced = low;
        clock = t;
        ctx.clearRect(0, 0, W, H);
        g = ctx;
        try {
          drawScenery();
        } finally {
          g = previous;
        }
        return sample.toDataURL();
      }
      check(
        sceneryFrame(true, 0) === sceneryFrame(true, 1),
        "low FX freezes scenery",
      );
      check(
        sceneryFrame(false, 0) !== sceneryFrame(false, 1),
        "animated mill and water",
      );
      applyMotion();
      reset();
    }
    {
      difficulty = 0;
      for (let i = 10; i < 14; i++) {
        field = maps[i];
        reset();
        wave = 2;
        $("start").click();
        hp = 75;
        cooldown = 12;
        const beforeGold = gold;
        const start = assaultFor(wave).start;
        while (spawned < start) spawn();
        check(
          hp === 75 && cooldown === 12 && rally === 0 && gold === beforeGold,
          "wait for Conquest event",
        );
        spawn();
        spawn();
        check(
          [rally === 2, hp === 81, cooldown === 4, gold === beforeGold + 18][
            i - 10
          ],
          "Conquest event once " + field.name,
        );
      }
    }
    for (const test of [
      testRoadcraft,
      testWards,
      testQuick,
      testRush,
      testAffinity,
      testMonsters,
      testExpansion,
    ]) {
      difficulty = 0;
      field = maps[0];
      kingdom = newKingdom();
      hero = undefined;
      reset();
      test(check);
    }
    field = maps[0];
    kingdom = newKingdom();
    reset();
    // Dense waves must produce the same battle outcome at both effects settings.
    function stress(low) {
      reduced = low;
      seedTest = 31;
      reset();
      wave = 20;
      for (const [i, site] of slots.entries()) {
        site.type = towerRows[i % 5];
        site.level = 3;
        registerTower(site, 200);
        site.path = 1;
      }
      $("start").click();
      while (spawned < total) spawn();
      check(enemies.length === 150, "full spawn budget");
      updateHUD();
      $("meteor").click();
      check(
        effects.some((f) => f.kind === "meteor") === !low,
        "Meteor respects low FX",
      );
      for (let i = 0; i < 90; i++) {
        step(1 / 30);
        if (i % 15 === 0) render();
        check(
          effects.length <= 18 &&
            particles.length <= 150 &&
            rings.length <= 24 &&
            floats.length <= 18,
          "effects budget",
        );
      }
      return JSON.stringify([
        gold,
        hp,
        kills,
        enemies.map((e) => [e.x, e.y, e.hp]),
        slots.map((s) => s.log.dmg),
      ]);
    }
    check(stress(false) === stress(true), "effects never change combat");
    applyMotion();
    reset();
    check(!effects.length && !particles.length, "clear effects on restart");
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
