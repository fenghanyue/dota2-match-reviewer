function recordLabels({inventory, itemPrefixes, unitLabels, search, recapDebuffs, purchaseCounters}) {
  const prefixes = Object.entries(itemPrefixes);
  function itemSettings(key) {
    if (owns(inventory, key)) return inventory[key];
    for (const [prefix, value] of prefixes) if (key.startsWith(prefix)) return value;
  }
  const equipmentPriority = key => itemSettings(key)?.priority ?? 2;
  const purchaseNote = key => itemSettings(key)?.note ?? '';
  const itemChoice = key => !key.startsWith('item_') || itemSettings(key.slice(5))?.choice !== false;
  function unitLabel(unit, fallback) {
    for (const [part, row] of unitLabels) {
      const match =
        row.test === 'equals'
          ? unit === part
          : row.test === 'startsWith'
            ? unit.startsWith(part)
            : row.test === 'endsWith'
              ? unit.endsWith(part)
              : row.test === 'includes' && unit.includes(part);
      if (match) return row.text;
    }
    return fallback;
  }
  const searchNames = key => (owns(search, key) ? search[key] : undefined);
  const recapDebuff = key => (owns(recapDebuffs, key) ? recapDebuffs[key] : undefined);
  return Object.freeze({equipmentPriority, purchaseNote, itemChoice, unitLabel, searchNames, recapDebuff, purchaseCounters});
}
