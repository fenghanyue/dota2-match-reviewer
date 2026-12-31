function recordLabels({equipment, purchaseNotes, itemPrefixes, unitLabels, search, recapDebuffs, purchaseCounters}) {
  const prefixes = Object.entries(itemPrefixes);
  function equipmentPriority(key) {
    for (const [prefix, value] of prefixes) if (key.startsWith(prefix)) return value.priority;
    return owns(equipment, key) ? equipment[key] : 2;
  }
  function purchaseNote(key) {
    for (const [prefix, value] of prefixes) if (key.startsWith(prefix)) return value.note;
    return owns(purchaseNotes, key) ? purchaseNotes[key] : '';
  }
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
  return Object.freeze({equipmentPriority, purchaseNote, unitLabel, searchNames, recapDebuff, purchaseCounters});
}
