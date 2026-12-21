"use strict";

function testExpansion(check) {
  const previous = kingdom,
    fighter = hero,
    best = maps[0].best,
    current = wave,
    mode = difficulty;
  try {
    reset();
    hero = heroes[0];
    maps[0].best = 5;
    kingdom = newKingdom();
    kingdom.levels.armory = 3;
    kingdom.crowns = [trialKey(maps[0], 0), trialKey(maps[1], 0)];
    check(
      !buildWard("smith") && !fit(0, "firebow"),
      "outer ward costs and rare gating",
    );
    kingdom.stone = 300;
    kingdom.iron = 100;
    $("kingdomButton").click();
    $("guilds").click();
    $("ward-build").click();
    check(
      kingdom.wards.smith === 1 && kingdom.stone === 288 && kingdom.iron === 96,
      "Blacksmith construction",
    );
    $("ward-firebow").click();
    check(
      kingdom.stone === 258 &&
        kingdom.iron === 86 &&
        !craftRare("firebow") &&
        !craftRare("wolf"),
      "one craft per pattern and tier",
    );
    $("exitHall").click();
    $("outfit").click();
    $("item-firebow").click();
    check(
      wears("bow") && wears("blade") && freeCrowns() === 0,
      "rare combines two properties",
    );
    $("exitHall").click();
    $("guilds").click();
    $("ward-guild").click();
    $("ward-build").click();
    check(
      !learnDoctrine(1, "trade") &&
        learnDoctrine(0, "mason") &&
        !learnDoctrine(0, "ore") &&
        stoneIncome() === 5,
      "permanent gated doctrine",
    );
    check(
      buildWard("guild") && learnDoctrine(1, "trade") && freeCrowns() === 1,
      "discount applies to existing loadouts",
    );
    wave = 5;
    difficulty = 1;
    for (let n = 0; n < 5; n++) advanceContracts(hero);
    const stone = kingdom.stone,
      iron = kingdom.iron;
    check(
      contractReady("patrol") &&
        contractReady("champion") &&
        contractReady("hunt") &&
        !contractReady("siege"),
      "quest thresholds",
    );
    $("ward-guild").click();
    $("ward-patrol").click();
    check(
      kingdom.stone === stone + 12 &&
        kingdom.iron === iron + 4 &&
        !claimContract("patrol"),
      "one quest payout",
    );
    $("exitHall").click();
    $("leaveTown").click();
    kingdom = readKingdom();
    check(
      wears("bow") &&
        wears("blade") &&
        freeCrowns() === 1 &&
        !claimContract("patrol"),
      "craft, research and quest persistence",
    );
    $("start").click();
    check(
      active &&
        !buildWard("smith") &&
        !craftRare("dawn") &&
        !claimContract("hunt"),
      "locked wards in combat",
    );
    reset();
    const legacy = newKingdom();
    delete legacy.wards;
    legacy.levels.armory = 3;
    legacy.gear[0].weapon = "firebow";
    legacy.crowns = kingdom.crowns;
    localStorage.setItem(kingdomKey, JSON.stringify(legacy));
    kingdom = readKingdom();
    check(
      kingdom.wards.smith === 0 &&
        !kingdom.gear[0].weapon &&
        freeCrowns() === 2,
      "legacy saves and uncrafted item filtering",
    );
  } finally {
    $("hall").close();
    $("kingdom").close();
    kingdom = previous;
    hero = fighter;
    maps[0].best = best;
    difficulty = mode;
    reset();
    wave = current;
    saveKingdom();
  }
}
