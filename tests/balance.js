// Execute in a disposable browser context. Each run resets campaign and economy.
({ strategy, mapIndex, mode, seed, maxWave }) => {
  let state = seed;
  // Keep the reward and spawn sequence comparable to 1.7.
  let terrainSeed = seed;
  runeRandom = () =>
    (terrainSeed = (terrainSeed * 48271) % 2147483647) / 2147483647;
  Math.random = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const championIndex = heroes.findIndex((h) => h.name === strategy);
  const full =
    championIndex >= 0 ||
    mode > 0 ||
    strategy === "veteran" ||
    strategy === "reborn" ||
    strategy === "talents";
  const passive = strategy === "archers" || strategy === "idle";
  const archers = strategy === "archers";
  field = maps[mapIndex];
  difficulty = mode;
  for (const [i, m] of maps.entries()) {
    m.best = full || i < mapIndex ? 5 : 0;
    m.records = [m.best, 0, 0];
    m.stars = m.best ? 1 : 0;
  }
  kingdom = newKingdom();
  if (strategy === "talents") {
    kingdom.stars = 18;
    kingdom.talents = [3, 3, 0];
  }
  if (full) {
    for (const k in kingdom.levels) kingdom.levels[k] = 3;
    for (const h of kingdom.training) h.xp = 8;
  }
  if (strategy === "reborn") {
    kingdom.levels.library = 4;
    kingdom.levels.armory = 4;
    kingdom.research = Object.keys(studies);
    kingdom.crowns = maps.slice(0, 8).map((m) => trialKey(m, 0));
    fit(0, "axe");
    fit(0, "moon");
  }
  hero =
    championIndex >= 0
      ? heroes[championIndex]
      : full || mapIndex
        ? heroes[0]
        : undefined;
  banner = full || mapIndex ? banners[1] : banners[0];
  best = mapIndex || full ? 5 : 0;
  roadcraft = strategy === "roadcraft";
  if (roadcraft) roster = ["arrow", "cannon", "storm", "ballista", "frost"];
  reset();
  reduced = true;
  const result = [];
  for (let level = 1; level <= maxWave; level++) {
    if (strategy === "trial" && level === trialWave) trialOn = true;
    const adaptive = strategy === "adaptive";
    const flying = adaptive && !!airForecast(level);
    if (
      adaptive &&
      level >= 6 &&
      eligible(slots[4], slots[5]) &&
      gold >= fusionCost
    )
      fuse(slots[4], slots[5]);
    for (const [k, type] of [
      [4, "storm"],
      [5, "arrow"],
      [2, "cannon"],
      [3, "storm"],
      [0, "ballista"],
      [1, "frost"],
    ]) {
      const s = slots[k],
        lineup =
          strategy === "mystic"
            ? [
                "ballista",
                "druid",
                "cannon",
                "necromancer",
                "alchemist",
                "shrine",
              ]
            : null,
        t =
          adaptive && k === 5 && slots[4].echo
            ? flying
              ? "ballista"
              : "cannon"
            : archers
              ? "arrow"
              : (lineup?.[k] ?? type),
        cost = types[t].cost;
      if (s.type || gold < cost) continue;
      gold -= cost;
      s.type = t;
      s.level = 1;
      s.cd = 0.1;
      registerTower(s, cost);
    }
    for (const i of [6, 4, 3, 2, 5, 0, 1]) {
      const s = slots[i];
      while (
        s.type &&
        (s.level < 5 ||
          (strategy === "runes" && s.level < 7) ||
          strategy === "legends") &&
        costs[s.level] &&
        gold >= costs[s.level]
      ) {
        gold -= costs[s.level];
        s.spent += costs[s.level];
        s.level++;
        s.log.level = s.level;
        if (s.level >= 3)
          s.path = s.log.path =
            strategy === "mystic" && s.type === "cannon" ? 2 : 1;
        if (s.level >= 6) s.rune = s.log.rune = 1;
        s.cd = 0;
      }
    }
    if (adaptive) {
      slots[6].aim = flying ? "air" : "support";
    }
    $("start").click();
    let low = hp,
      seals = 0;
    for (let tick = 0; tick < 3600 && active; tick++) {
      step(1 / 30);
      low = Math.min(low, hp);
      if (!passive && active && tick % 6 === 0) {
        if (sealReady()) {
          sealHUD();
          $("seal").click();
          seals++;
        }
        if (hero && !spent && enemies.length >= 9) {
          updateSkill();
          $("skill").click();
        }
        if (
          !cooldown &&
          (enemies.some((e) => e.windup > 0) ||
            (level % 5 && enemies.length >= 11))
        ) {
          updateHUD();
          $("meteor").click();
        }
      }
    }
    if (active) throw new Error("Wave timeout");
    result.push([hp, low, gold, trialKills, seals]);
    if (ended) break;
    $("options").firstChild.click();
    if ($("survey").open) {
      if ($("applyBend").disabled) $("skipBend").click();
      else $("applyBend").click();
    }
  }
  return result;
};
