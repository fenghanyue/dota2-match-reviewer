// Pure time conversion, sample decoding, interpolation and time buckets.
const BattleTimeline = (() => {
  'use strict';
  const finite = Number.isFinite;
  const millis = t => Math.floor(t * 1000 + 0.000001);
  function last(list, time, stride = 2) {
    let lo = 0,
      hi = Math.floor(list.length / stride);
    while (lo < hi) {
      const m = (lo + hi) >>> 1;
      if (list[m * stride] <= time) lo = m + 1;
      else hi = m;
    }
    return (lo - 1) * stride;
  }
  function decode(raw) {
    if (!Array.isArray(raw) || raw.length % 3 !== 0) return null;
    const result = new Int32Array((raw.length / 3) * 4);
    let t = 0,
      x = 0,
      y = 0;
    for (let i = 0, j = 0; i < raw.length; i += 3, j += 4) {
      const dt = raw[i];
      if (!Number.isInteger(dt) || !Number.isInteger(raw[i + 1]) || !Number.isInteger(raw[i + 2]))
        return null;
      result[j] = t += dt < 0 ? -dt - 1 : dt;
      result[j + 1] = x += raw[i + 1];
      result[j + 2] = y += raw[i + 2];
      result[j + 3] = +(dt < 0);
      if (x < 0 || x > 32768 || y < 0 || y > 32768 || t > 86401000) return null;
    }
    return result;
  }
  function sample(path, time) {
    if (!path) return null;
    const i = last(path, time, 4);
    if (i < 0) return null;
    let x = path[i + 1],
      y = path[i + 2];
    if (i + 4 < path.length && !path[i + 7] && path[i + 4] > path[i]) {
      const f = (time - path[i]) / (path[i + 4] - path[i]);
      x += (path[i + 5] - x) * f;
      y += (path[i + 6] - y) * f;
    }
    return [x, y];
  }
  // Small immutable time buckets avoid replaying all casts after a drag.
  // Cap fan-out for long-lived wards and reject invalid interval endpoints.
  class Intervals {
    constructor() {
      this.bySecond = new Map();
      this.long = [];
    }
    add(kind, row, from, end, extra, paint, source, accept) {
      if (
        !Number.isSafeInteger(from) ||
        !Number.isSafeInteger(end) ||
        end <= from ||
        from < 0 ||
        end > 86500000
      )
        return;
      const event = {kind, row, from, end, extra, paint, source, accept};
      if (end - from > 16000) {
        this.long.push(event);
        return;
      }
      for (let i = Math.floor(from / 1000); i <= Math.floor((end - 1) / 1000); i++) {
        if (!this.bySecond.has(i)) this.bySecond.set(i, []);
        this.bySecond.get(i).push(event);
      }
    }
    // A source may request one original frame for a completely missed span.
    missed(from, to, side, check) {
      if (to <= from || to - from > 1000) return null;
      let selected = null;
      for (let i = Math.floor(from / 1000); i <= Math.floor(to / 1000); i++) {
        for (const e of this.bySecond.get(i) || [])
          if (
            e.accept &&
            e.from > from &&
            e.end <= to &&
            (selected === null || e.from < selected) &&
            (check ? check(e, side) : e.accept(e.row, side))
          )
            selected = e.from;
      }
      return selected;
    }
    at(time) {
      const live = e => e.from <= time && time < e.end;
      return (this.bySecond.get(Math.floor(time / 1000)) || []).filter(live).concat(this.long.filter(live));
    }
  }
  return Object.freeze({millis, last, decode, sample, Intervals});
})();
