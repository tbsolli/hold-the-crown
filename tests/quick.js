function testQuick(check) {
  reset();
  const s = slots[6];
  const select = () => {
    const b = C.getBoundingClientRect();
    C.dispatchEvent(
      new MouseEvent("click", {
        clientX: b.left + (s.x * b.width) / W,
        clientY: b.top + (s.y * b.height) / H,
      }),
    );
  };
  gold = 155;
  $("start").click();
  select();
  check(
    $("workshop").open &&
      $("workshop").classList.contains("quick") &&
      selectedReach.s === s,
    "map selects tower reach",
  );
  check(
    selectedReach.now.range === stats(s.type, 1).range &&
      selectedReach.next.range === stats(s.type, 2).range,
    "quick range comparison",
  );
  render();
  $("upgrade").click();
  check(
    gold === 95 &&
      s.level === 2 &&
      s.log.level === 2 &&
      active &&
      !paused &&
      !$("workshop").open,
    "direct live upgrade",
  );
  select();
  check($("upgrade").disabled && !selectedReach.next, "quick requires path");
  $("branches").lastChild.click();
  check(
    selectedReach.next.range === stats(s.type, 3, 2).range,
    "quick sniper reach",
  );
  $("quickDetails").click();
  check(
    !selectedReach &&
      $("workshop").open &&
      $("branches").lastChild.getAttribute("aria-pressed") === "true",
    "details preserves choice",
  );
  $("upgrade").click();
  check(
    s.path === 2 && gold === 0 && s.spent === 155,
    "details charges selected path once",
  );
  select();
  check($("upgrade").disabled, "quick budget enforced");
  $("cancelTower").click();
  reset();
}
