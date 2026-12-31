// Index in *original* row order. Sorting by the start timestamp would
// reorder simultaneous icons and late native corrections. Keep exact
// fractional clocks, pregame times, and intervals with no finite end.
function createTimeWindow() {
  const index = new WeakMap();
  function range(rows, lo, hi) {
    if (hi - lo <= 16) {
      let min = Infinity,
        max = -Infinity;
      for (let i = lo; i < hi; i++) {
        const {from, end} = rows[i];
        if (from < min) min = from;
        if (end > max) max = end;
      }
      return {min, max, lo, hi};
    }
    const mid = (lo + hi) >>> 1,
      left = range(rows, lo, mid),
      right = range(rows, mid, hi);
    return {min: Math.min(left.min, right.min), max: Math.max(left.max, right.max), left, right};
  }
  function select(rows, node, time, live) {
    if (time < node.min || time >= node.max) return;
    if (node.left) {
      select(rows, node.left, time, live);
      select(rows, node.right, time, live);
      return;
    }
    for (let i = node.lo; i < node.hi; i++) {
      const row = rows[i];
      if (row.from <= time && time < row.end) live.push(row);
    }
  }
  return function at(rows, time) {
    // A source can publish a replacement array during model creation.
    // Index only after it is first requested by a visible panel.
    let tree = index.get(rows);
    if (!tree || tree.length !== rows.length) {
      tree = {length: rows.length, root: range(rows, 0, rows.length)};
      index.set(rows, tree);
    }
    const live = [];
    select(rows, tree.root, time, live);
    return live;
  };
}
