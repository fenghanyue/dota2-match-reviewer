// Transport guarantees precede dispatch. Each owner validates the
// additional fields it reads against the same bounded file budgets.
const BattleEvidence = (() => {
  'use strict';
  const {owner, definition, namedStream, extendedRegion, validKey, profile} = BattleSources;
  const finite = Number.isFinite;
  // Mirror the library's limits for files served by a desktop player.
  // A damaged reference must not silently select another ability or cast.
  function inspect(raw, players, duration) {
    const fail = (field, i) => {
      throw Error('战斗数据 ' + field + (i == null ? '' : ' 第 ' + (i + 1) + ' 条') + ' 损坏，请重新解析');
    };
    const widths = {
      casts: [16, 25],
      actions: [9, 9],
      innates: [9, 9],
      regions: [16, 27],
      flights: [17, 22],
      moves: [9, 12],
      channels: [7, 12],
      hits: [8, 14],
      links: [9, 14],
      globals: [6, 8],
      connections: [10, 10]
    };
    for (const field of ['names', 'paths', 'life', ...Object.keys(widths)]) {
      if (['actions', 'innates', 'connections'].includes(field) && raw[field] === undefined) continue;
      if (!Array.isArray(raw[field])) fail(field);
    }
    if (raw.names.length > 16384 || raw.names.some(k => !validKey(k))) fail('names');
    if (raw.paths.length !== players || raw.life.length !== players) fail('paths');
    const ref = (id, rows) => Number.isInteger(id) && id >= 0 && id < rows.length;
    const stamp = t => Number.isInteger(t) && t >= 0 && t <= 86500000;
    let count = 0,
      points = 0;
    function track(a, stride) {
      if (!Array.isArray(a) || a.length % stride || (points += a.length / stride) > 2600000) return false;
      if (stride === 3) return true; // Coordinate deltas are checked by decode().
      for (let j = 0; j < a.length; j += stride) {
        if (!stamp(a[j]) || (j && a[j] < a[j - stride])) return false;
        if (
          stride === 2
            ? a[j + 1] !== 0 && a[j + 1] !== 1
            : !(
                a[j + 1] >= 0 &&
                a[j + 1] <= 32768 &&
                a[j + 2] >= 0 &&
                a[j + 2] <= 32768 &&
                finite(a[j + 3])
              )
        )
          return false;
      }
      return true;
    }
    for (let i = 0; i < players; i++) {
      if (!track(raw.life[i], 2)) fail('life', i);
      if (!track(raw.paths[i], 3)) fail('paths', i);
    }
    const records = rows => Array.isArray(rows) && (count += rows.length) <= 350000;
    const reserve = n => (points += n) <= 2600000;
    const evidence = {raw, duration, players, fail, records, reserve, ref, stamp, track};
    const tracing = profile?.enabled;
    function measured(id, read, ...args) {
      const token = profile.owner(id, 'validate');
      try {
        return read(...args);
      } finally {
        profile.leave(token);
      }
    }
    function validConnection(key, row) {
      const id = owner(key),
        check = definition(id)?.validConnection;
      return check && (tracing ? measured(id, check, key, row) : check(key, row));
    }
    for (const [field, [min, max]] of Object.entries(widths)) {
      const rows = raw[field] || [];
      if ((count += rows.length) > 350000) fail(field);
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (!Array.isArray(r) || r.length < min || r.length > max || !stamp(r[0])) fail(field, i);
        if (field === 'innates') {
          if (
            !r.every(x => x === (x | 0)) ||
            !stamp(r[1]) ||
            r[1] <= r[0] ||
            !ref(r[2], raw.life) ||
            r[3] <= 0 ||
            r[3] >= 16777215 ||
            r[4] <= 0 ||
            r[4] >= 16777215 ||
            !ref(r[5], raw.names) ||
            !ref(r[6], raw.names) ||
            r[7] < 0
          )
            fail(field, i);
        } else if (field === 'actions') {
          if (
            !r.every(Number.isInteger) ||
            !ref(r[1], raw.names) ||
            !ref(r[2], raw.life) ||
            r[5] < 0 ||
            r[5] > 3 ||
            (r[6] !== -1 && !ref(r[6], raw.life))
          )
            fail(field, i);
        } else if (field === 'casts' || field === 'hits') {
          if (!ref(r[1], raw.names)) fail(field, i);
          if (field === 'hits' && r[13] != null && r[13] !== -1 && !ref(r[13], raw.casts)) fail(field, i);
        } else if (field === 'connections') {
          const c = raw.casts[r[2]],
            k = raw.names[c?.[1]];
          if (
            !r.every(x => x === (x | 0)) ||
            !stamp(r[1]) ||
            r[0] >= r[1] ||
            !ref(r[2], raw.casts) ||
            r[0] < c[0] ||
            !ref(c[2], raw.life) ||
            r[3] <= 0 ||
            r[3] >= 16777215 ||
            r[3] === c[5] ||
            r[4] === c[2] ||
            (r[4] !== -1 && !ref(r[4], raw.life)) ||
            r[5] < 0 ||
            r[7] < c[8] ||
            r[7] > 500000 ||
            r[8] < 0 ||
            r[9] < 0 ||
            r[9] > 1 ||
            !validConnection(k, r)
          )
            fail(field, i);
        } else if (field === 'regions' || field === 'channels' || field === 'moves') {
          if (!ref(r[2], raw.casts) || !stamp(r[1])) fail(field, i);
          if (field === 'channels') {
            const k = raw.names[raw.casts[r[2]]?.[1]],
              id = owner(k),
              check = definition(id)?.validateChannel;
            if (check) {
              if (tracing) measured(id, check, k, r, i, evidence);
              else check(k, r, i, evidence);
            }
          }
          const region = field === 'regions' && extendedRegion(r.length);
          if (region) {
            const check = definition(region).validateRegion;
            if (tracing) measured(region, check, r, i, evidence);
            else check(r, i, evidence);
          }
          if (
            field === 'regions' &&
            (!track(r[11], 4) ||
              !track(r[12], 4) ||
              ((r[9] & 32768 || r.length > 25) && !ref(r[25], raw.names)))
          )
            fail(field, i);
        } else if (field === 'flights') {
          if (
            !stamp(r[1]) ||
            ![0, 1, 2].includes(r[5]) ||
            (r[5] !== 0 && !ref(r[2], raw.names)) ||
            (r[6] !== -1 && !ref(r[6], raw.casts)) ||
            (r[5] === 2 ? r.length < 18 : !track(r[13], 3))
          )
            fail(field, i);
        } else if (field === 'links' && !ref(r[2], raw.names)) fail(field, i);
      }
    }
    for (const field of ['replicas', 'phases']) {
      const rows = raw[field],
        copies = field === 'replicas',
        width = copies ? 10 : 13;
      if (rows === undefined) continue;
      if (!Array.isArray(rows) || (count += rows.length) > 350000) fail(field);
      for (const [i, r] of rows.entries()) {
        if (
          !Array.isArray(r) ||
          r.length !== (copies ? 11 : 13) ||
          !r.slice(0, width).every(Number.isSafeInteger) ||
          !stamp(r[0]) ||
          !stamp(r[1]) ||
          r[1] <= r[0] ||
          r[1] > Math.round(duration * 1000) + 1 ||
          !ref(r[2], raw.life)
        )
          fail(field, i);
        if (copies) {
          if (
            !ref(r[3], raw.life) ||
            r[5] <= 0 ||
            r[5] >= 16777215 ||
            r[6] <= 0 ||
            (r[7] !== -1 && !ref(r[7], raw.names)) ||
            !track(r[10], 4) ||
            r[10][0] !== r[0]
          )
            fail(field, i);
          const a = r[10];
          for (let n = 0; n < a.length; n += 4)
            if (
              a[n] >= r[1] ||
              (n && a[n] <= a[n - 4]) ||
              !Number.isInteger(a[n + 3]) ||
              a[n + 3] < 0 ||
              a[n + 3] > 3231
            )
              fail(field, i);
        } else if (
          !ref(r[3], raw.names) ||
          r[4] <= 0 ||
          r[4] >= 16777215 ||
          (r[5] !== -1 && !ref(r[5], raw.life)) ||
          r.slice(6, 10).some(v => v < 0 || v > 32768) ||
          r[10] < 0 ||
          r[10] > 15
        )
          fail(field, i);
      }
    }
    // Validate only extension streams in this recording. Empty arrays need
    // no owner initialization. A malformed container must still be rejected.
    const sources = new Set();
    for (const field of Object.keys(raw)) {
      const id = namedStream(field);
      if (id && raw[field] !== undefined && (!Array.isArray(raw[field]) || raw[field].length))
        sources.add(id);
    }
    for (const id of sources) {
      const module = definition(id);
      const token = profile?.enabled ? profile.owner(id, 'validate') : null;
      try {
        module.validateEvidence?.(evidence);
        module.validate?.(raw, players, duration, fail, track);
      } finally {
        if (token) profile.leave(token);
      }
    }
  }
  function validate(raw, players, duration) {
    if (!profile?.enabled) return inspect(raw, players, duration);
    const token = profile.enter('index.validate');
    try {
      return inspect(raw, players, duration);
    } finally {
      profile.leave(token);
    }
  }
  return Object.freeze({validate});
})();
