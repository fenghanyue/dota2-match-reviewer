// One shared clock for all heroes. The log and sampled inventory answer
// different questions: completion in the shop vs first appearance in slots 1–6.
function readEquipment(data, players) {
  const first = players.map(() => new Map());
  for (const {target: h, 1: t, 5: k} of Review.filterEvents(data, {filter: 'gear'})) first[h]?.set(k, t);
  return players.map(({purchases}, h) => {
    const records = [],
      opening = data.frames[0]?.[2]?.[h]?.[8];
    const bought = purchases?.length > 0,
      inventory = first[h];
    if (Array.isArray(opening))
      for (const raw of opening.slice(0, 6)) {
        const k = safe(Array.isArray(raw) ? raw[0] : raw).replace(/^item_/, '');
        if (k) inventory.set(k, 0);
      }
    // Don't turn starting equipment into invented shop purchases. A repeated
    // purchase also cannot inherit the first copy's arrival timestamp.
    const seen = new Set();
    if (bought)
      for (const [t, k] of purchases) {
        if (!k || !Number.isFinite(t)) continue;
        const main = inventory.get(k);
        const match = !seen.has(k) && main >= t;
        records.push({k, t, main: match ? main : null, kind: '购买 / 合成'});
        seen.add(k);
      }
    for (const [k, main] of inventory) {
      if (bought && (main !== 0 || records.some(r => r.k === k && r.t <= 0))) continue;
      records.push({k, t: main, main, kind: main === 0 ? '开局主栏' : '首次进主栏'});
    }
    return records.sort((a, b) => a.t - b.t);
  });
}
function collect(data, players) {
  if (typeof ReplayProfile === 'undefined' || !ReplayProfile.enabled) return readEquipment(data, players);
  const token = ReplayProfile.enter('report.equipment', players.length);
  try {
    return readEquipment(data, players);
  } finally {
    ReplayProfile.leave(token);
  }
}
