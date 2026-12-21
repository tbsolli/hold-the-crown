function testMonsters(check) {
  function encounter(level, index) {
    reset();
    wave = level;
    $("start").click();
    spawned = index;
    spawn();
    return enemies[0];
  }
  const early = encounter(3, 6);
  check(
    early.captain &&
      !early.sabotage &&
      early.hp === 3 * Math.round(units.knight.hp * wavePressure(3)),
    "intro captain",
  );
  let before = gold;
  damage(early, early.hp + 1, "#fff");
  check(gold - before === units.knight.gold + 16, "captain bounty");

  const rare = encounter(6, 8);
  check(
    rare.elite === "armored" &&
      rare.gilded &&
      rare.hp === 2 * Math.round(units.guard.hp * wavePressure(6)),
    "gilded guard",
  );
  before = gold;
  damage(rare, rare.hp + 1, "#fff");
  check(
    gold - before === units.guard.gold + 24 &&
      !monsterBounty({ ...rare, raised: true }),
    "gilded bounty",
  );

  const captain = encounter(8, 6);
  const tower = slots[6];
  captain.y = 211;
  monsterStep(captain, 0.1);
  check(
    captain.siegeTarget === tower && !repairing(tower),
    "captain telegraph",
  );
  render();
  captain.slow = 1;
  monsterStep(captain, 2);
  check(!captain.sabotage && !repairing(tower), "chill counters sabotage");

  const attacker = encounter(8, 6);
  const host = slots[6];
  attacker.y = 211;
  monsterStep(attacker, 2);
  check(repairing(host), "tower disabled");
  render();
  host.cd = 0;
  attacker.x = host.x;
  attacker.y = host.y - 40;
  step(0.05);
  check(!host.kick, "tower cannot shoot while broken");
  clock += 2.5;
  check(!repairing(host), "repair timer completes");
  reset();
}
