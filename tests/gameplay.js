(() => {
  const result = parent.document.getElementById("result");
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
    clickSlot(slots[3]);
    check(gold === 15 && slots[3].level === 2, "upgrade and insufficient gold");
    $("speed").click();
    $("start").click();
    $("pause").click();
    const before = clock;
    frame(200);
    check(clock === before && paused && speed === 2, "pause");
    $("pause").click();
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
    result.textContent = "PASS";
  } catch (error) {
    result.textContent = error.stack;
    throw error;
  }
})();
