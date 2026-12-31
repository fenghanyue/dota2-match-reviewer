// Resolve private cooldowns, ultimate signal and upgrades at the observation tick.
function heroInformation(record, vision, panel) {
  function observedHero(j, row) {
    if (!ReplayProfile.enabled) return observe(j, row);
    return ReplayProfile.measure('view.heroInformation', 1, observe, j, row);
  }
  function observe(j, row) {
    const {shown, missing, own, tick, at, hist} = vision.observe(j, row);
    const cooldowns = new Map();
    if (own && Array.isArray(shown?.[21]))
      for (const pair of shown[21]) {
        const [slot, tenths] = Array.isArray(pair) ? pair : [];
        if (Number.isInteger(slot) && Number.isInteger(tenths) && tenths > 0 && tenths <= 36000)
          cooldowns.set(slot, tenths / 10);
      }
    // A pause can give distinct ticks the same game clock.
    const signal = own && shown ? lastChangeAt(record.data.ultChanges?.[j], tick)?.[1] : null;
    const upgrades = shown ? lastChangeAt(record.data.aghChanges?.[j], tick) : null;
    const agh = Replay.aghPair(upgrades?.[1], upgrades?.[2], panel.hero(j)?.id);
    return {shown, missing, own, at, hist, cooldowns, signal, agh};
  }
  return {observedHero};
}
