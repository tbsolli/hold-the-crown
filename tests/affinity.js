function testAffinity(check) {
  reset();
  const s = slots[6],
    cost = gold;
  inspectTower(s);
  check($("affinityRow").hidden, "infusion locked until L3");
  s.log.level = s.level = 3;
  s.log.path = s.path = 1;
  inspectTower(s);
  $("affinityRow").click();
  check(
    $("altar").open && $("bindAffinity").disabled,
    "infusion requires choice",
  );
  $("infusions").querySelector('[data-key="blood"]').click();
  $("bindAffinity").click();
  check(
    !$("altar").open && s.log.affinity === "blood" && gold === cost,
    "bind once for free",
  );
  $("affinityRow").click();
  $("infusions").querySelector('[data-key="thorn"]').click();
  check($("bindAffinity").disabled, "permanent infusion");
  $("leaveAltar").click();
  $("cancelTower").click();
  const source = (affinity) => ({
    affinity,
    hits: 0,
    dmg: 0,
    total: 0,
    type: "frost",
  });
  const foe = (kind = "raider") => ({
    x: 120,
    y: 120,
    hp: 500,
    max: 500,
    kind,
  });
  const thorn = source("thorn"),
    venom = source("venom"),
    solar = source("solar");
  const rooted = foe();
  damage(rooted, 10, "#fff", thorn);
  damage(rooted, 20, "#fff", s.log);
  check(rooted.hp === 463 && rooted.root === 0.35, "thorns plus blood combo");
  rooted.root = 0;
  damage(rooted, 10, "#fff", thorn);
  check(!rooted.root, "root cannot chain");
  const strong = foe("healer"),
    weak = foe("shade");
  damage(strong, 100, "#fff", s.log);
  damage(weak, 100, "#fff", s.log);
  check(
    strong.hp === 380 && weak.hp === 415,
    "elemental vulnerability and resistance",
  );
  const chilled = foe();
  chilled.slow = 1;
  damage(chilled, 100, "#fff", solar);
  check(chilled.hp === 385 && chilled.magicHit, "sunfire and chill");
  const crit = foe();
  for (let i = 0; i < 10; i++) damage(crit, 10, "#fff", solar);
  check(crit.hp === 395 && solar.hits === 1, "critical cadence");
  const poisoned = foe();
  enemies = [poisoned];
  damage(poisoned, 100, "#fff", venom);
  check(poisoned.poison?.dmg === 5, "imbued poison");
  poisoned.hp = 15;
  damage(poisoned, 10, "#fff", solar);
  check(
    poisoned.dead &&
      !poisoned.poison &&
      gold === cost + units.raider.gold &&
      venom.hits === 1 &&
      venom.total === 105,
    "ignite credits source, no recursive gas or double bounty",
  );
  const saved = damageNumbers;
  damageNumbers = true;
  const target = foe();
  damage(target, 3, "#fff", s.log);
  check(
    !target.magicHit && floats.at(-1).t === "3",
    "opt-in physical damage numbers",
  );
  damageNumbers = saved;
  reset();
}
