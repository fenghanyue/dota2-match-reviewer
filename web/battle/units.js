// Recorded creep lifetimes, positions, health samples and handle lookup.
const BattleUnits = (() => {
  'use strict';
  const {last} = BattleTimeline,
    {validKey} = BattleSources,
    finite = Number.isFinite;
  // Only lane creeps and wild neutral units are public in every view. Their
  // tracks never participate in hero visibility or spell attribution.
  function creepIndex(raw, duration) {
    const fail = () => {
      throw Error('兵线或野怪数据损坏，请重新解析');
    };
    if (
      raw.version !== 1 ||
      !Array.isArray(raw.names) ||
      !Array.isArray(raw.tracks) ||
      raw.names.length > 1024 ||
      raw.names.some(k => !validKey(k)) ||
      raw.tracks.length > 50000 ||
      !finite(duration)
    )
      fail();
    const bins = new Map(),
      ends = new Map(),
      span = 15000,
      limit = Math.round(duration * 1000) + 1;
    let samples = 0,
      refs = 0;
    for (const r of raw.tracks) {
      if (
        !Array.isArray(r) ||
        r.length < 9 ||
        (r.length - 5) % 4 ||
        (samples += (r.length - 5) / 4) > 1200000 ||
        !r.every(Number.isSafeInteger)
      )
        fail();
      const [handle, index, kind, team, end, from] = r;
      if (
        handle <= 0 ||
        handle >= 16777215 ||
        index < 0 ||
        index >= raw.names.length ||
        kind < 0 ||
        kind > 7 ||
        (kind < 4 ? team !== 2 && team !== 3 : team !== 4) ||
        from < 0 ||
        from >= end ||
        end > limit ||
        end > 86400001 ||
        from < (ends.get(handle) ?? 0)
      )
        fail();
      ends.set(handle, end);
      const path = new Int32Array(r.length - 5);
      let t = 0,
        x = 0,
        y = 0;
      for (let i = 5; i < r.length; i += 4) {
        const dt = r[i],
          hp = r[i + 3];
        t += Math.abs(dt);
        x += r[i + 1];
        y += r[i + 2];
        if (
          t >= end ||
          (i > 5 && dt === 0) ||
          x <= 0 ||
          x >= 32768 ||
          y <= 0 ||
          y >= 32768 ||
          hp < 1 ||
          hp > 100
        )
          fail();
        path[i - 5] = t;
        path[i - 4] = x;
        path[i - 3] = y;
        path[i - 2] = dt < 0 ? -hp : hp;
      }
      const unit = {handle, key: raw.names[index], kind, team, from, end, path};
      for (let i = Math.floor(from / span); i <= Math.floor((end - 1) / span); i++) {
        if (++refs > 250000) fail();
        if (!bins.has(i)) bins.set(i, []);
        bins.get(i).push(unit);
      }
    }
    return (t, layers, flights, connection) => {
      const result = [];
      for (const u of bins.get(Math.floor(t / span)) || []) {
        // A connection names a particular lifetime of a creep, just like a
        // projectile does. Do not reacquire it after conversion or respawn.
        if (connection && (connection[3] !== u.handle || connection[0] < u.from)) continue;
        if (t < u.from || t >= u.end || !(u.kind < 4 ? layers.lanes : layers.neutrals)) continue;
        const {handle, key, kind, team, path} = u,
          i = last(path, t, 4);
        let x = path[i + 1],
          y = path[i + 2];
        // Health changes are steps. A negative next health marks a jump.
        if (i + 4 < path.length && path[i + 7] > 0) {
          const f = (t - path[i]) / (path[i + 4] - path[i]);
          x += (path[i + 5] - x) * f;
          y += (path[i + 6] - y) * f;
        }
        // Only a visible projectile with the full handle can mark a target.
        // A later lifetime of the same handle must never inherit its ring.
        const targeted = flights?.some(f => f.targetHandle === handle && f.from >= u.from) ?? false;
        result.push({handle, key, kind, team, x, y, hp: Math.abs(path[i + 3]), targeted});
      }
      return result;
    };
  }
  return Object.freeze({creepIndex});
})();
