// Preserve exact x positions. Colliding points open a group; a completed
// item takes precedence over components and consumables in the preview.
function arrange(records, scale, all) {
  const groups = [];
  for (const record of records) {
    if (!all && hidden(record.k)) continue;
    const x = Math.round(Math.max(0, record.t) * scale),
      prev = groups.at(-1);
    if (!prev || x - prev.x >= 35) groups.push({x, cover: record, items: [record]});
    else {
      prev.items.push(record);
      if (priority(record.k) > priority(prev.cover.k)) {
        prev.cover = record;
        prev.x = x;
      }
    }
  }
  return groups;
}
