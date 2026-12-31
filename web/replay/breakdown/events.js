function damageEvents(data, players, {duration, validSlot, resolve}) {
  // Post-game totals are authoritative. A log can only explain the portion
  // attributable to identified players. Never prorate a gap across opponents.
  let hits;
  // Build this lazily so loading the overview doesn't incur a second
  // traversal of the combat log. Supplemental rows are disjoint from events.
  function collect() {
    const hits = [];
    function add(tick, t, from, to, rawSkill, amount, unit, illusion, category) {
      if (!Number.isFinite(t) || t > duration || !validSlot(to) || !Number.isFinite(amount) || amount <= 0) return;
      const skill = typeof rawSkill === 'string' ? safe(rawSkill) : '';
      hits.push({tick, t, from, to, skill, amount, unit, illusion, attack: category === 1});
    }
    for (const e of list(data.events)) {
      if (e?.[2] !== 'damage') continue;
      const from = resolve(e[3]);
      add(e[0], e[1], from, resolve(e[4]), e[5], e[6], from < 0 ? safe(e[3]) : '', false, e[12]);
    }
    for (const r of list(data.extraDamage)) {
      if (!Array.isArray(r)) continue;
      const owner = validSlot(r[2]) ? r[2] : -1;
      const unit = owner >= 0 && key(r[6]) === key(players[owner].hero) ? '' : safe(r[6]);
      add(r[0], r[1], owner, r[3], r[4], r[5], unit, r[7] === true, r[8]);
    }
    hits.sort(byTime);
    return hits;
  }
  function damage() {
    return (hits ??= recordTime('damage', collect));
  }
  return {damage};
}
