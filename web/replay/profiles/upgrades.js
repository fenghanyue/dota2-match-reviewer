function playerLevels(data) {
  const history = new Map();
  const skillsRecorded = Array.isArray(data.skillUpgrades) && data.skillUpgrades.length > 0;
  function upgrades(i) {
    if (history.has(i)) return history.get(i);
    const out = [];
    if (skillsRecorded) {
      for (const e of data.skillUpgrades) {
        if (e?.[2] === i && valid(e[1]) && typeof e[3] === 'string' && e[3] && Number.isInteger(e[4]) && e[4] > 0)
          out.push([e[1], e[3], e[4]]);
      }
    } else {
      // Only count observed increases of the same continuously present skill.
      // An invoked, stolen or newly exposed ability is not a level-up.
      let previous = new Map();
      const peak = new Map();
      for (const [, t, rows] of data.frames) {
        const current = new Map();
        for (const a of Replay.cooldownSlots(list(rows?.[i]?.[9]))) {
          if (
            !Array.isArray(a) ||
            !Number.isInteger(a[1]) ||
            typeof a[0] !== 'string' ||
            !a[0] ||
            a[0].startsWith('special_bonus_')
          )
            continue;
          const [k, v] = a;
          if (previous.has(k) && previous.get(k) === v - 1 && v > (peak.get(k) ?? 0) && valid(t)) out.push([t, k, v]);
          current.set(k, v);
          peak.set(k, Math.max(v, peak.get(k) ?? 0));
        }
        previous = current;
      }
    }
    out.sort((a, b) => a[0] - b[0]);
    history.set(i, out);
    return out;
  }
  return {upgrades, skillsRecorded};
}
