function reportCurves(data, meta, players, duration) {
  const series = new Map();
  function curve(mode) {
    if (series.has(mode)) return series.get(mode);
    const field = [10, 11, 10, 6][mode];
    const points = [];
    // Use the replay clock for all four charts. During a pause retain the last
    // state at each clock value, as the playback seek function does.
    for (const [, t, rows] of data.frames) {
      if (!valid(t) || t < 0 || t > duration) continue;
      let v = 0;
      if (mode < 2) {
        for (let j = 0; j < players.length; j++) {
          const a = rows?.[j]?.[field];
          if (!valid(a)) {
            v = null;
            break;
          }
          v += players[j].side === 0 ? a : -a;
        }
        if (!valid(v)) continue;
      } else {
        // Store one shared clock and references to the original player rows.
        // A missing hero never shifts the cursor or borrows an earlier value.
        if (!players.some((_, i) => valid(rows?.[i]?.[field]))) continue;
        v = rows;
      }
      if (t === points.at(-1)?.[0]) points.at(-1)[1] = v;
      else points.push([t, v]);
    }
    if (points.length < 2 && mode < 2) {
      const fallback = asArray(meta.curves?.[mode]).filter(
        p => valid(p?.[0]) && valid(p?.[1]) && p[0] >= 0 && p[0] <= duration
      );
      if (fallback.length >= 2) {
        series.set(mode, fallback);
        return fallback;
      }
    }
    series.set(mode, points);
    return points;
  }
  function plot(mode, mini = false) {
    const points = curve(mode),
      team = mode < 2,
      h = mini ? 80 : 177,
      top = mini ? 4 : 10,
      bottom = h - 21,
      left = mini ? 4 : 34,
      right = 333;
    const slots = team ? [0] : players.map((_, id) => id);
    const value = (sample, id) => (team ? sample[1] : sample[1]?.[id]?.[mode === 2 ? 10 : 6]);
    const end = points.at(-1)?.[0] || 1;
    let limit = 1;
    for (const point of points)
      for (const id of slots) {
        const v = value(point, id);
        if (valid(v)) limit = Math.max(limit, Math.abs(v));
      }
    const max = mode === 3 ? Math.max(30, limit) : Math.ceil(limit / 5000) * 5000;
    const x = t => left + ((right - left) * t) / end;
    const y = v => top + ((bottom - top) * (1 - v / max)) / (team ? 2 : 1);
    return {mode, mini, points, team, h, bottom, left, right, slots, value, end, max, x, y};
  }
  return {curve, plot};
}
