function listRows(matches, bookmarks, filter, q, sort, clipSort) {
  const allowed = m => (filter === 1 ? m.mine >= 0 : filter === 2 ? m.league : true);
  const rows = matches
    .filter(m => allowed(m) && m.search.includes(q))
    .sort(
      (a, b) =>
        (sort === 1 ? (b.last?.updatedAt || 0) - (a.last?.updatedAt || 0) : sort === 2 ? b.duration - a.duration : 0) ||
        (b.importedAt || 0) - (a.importedAt || 0)
    );
  const saved = bookmarks
    .map((item, i) => ({...item, i}))
    .filter(({m, c}) => allowed(m) && (m.search.includes(q) || c.title.toLowerCase().includes(q)));
  if (clipSort) saved.reverse();
  return {rows, saved};
}
