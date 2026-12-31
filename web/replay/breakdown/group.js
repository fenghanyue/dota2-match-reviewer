function group(rows, id, initial = []) {
  const groups = new Map(initial.map(k => [k, []]));
  for (const row of rows) {
    const k = id(row);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(row);
  }
  return Array.from(groups, ([k, hits]) => ({k, hits, amount: total(hits)})).sort((a, b) => b.amount - a.amount);
}
