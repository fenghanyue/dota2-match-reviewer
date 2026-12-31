// Shared safety floor for the raw team masks.
const BattleVisibility = (() => {
  'use strict';
  function visible(mask, side) {
    if (side === 'all') return true;
    const both = side === 'rad' ? 5 : 10;
    return Number.isInteger(mask) && (mask & both) === both;
  }

  const {last, sample, Intervals, millis} = BattleTimeline,
    {owner, profile} = BattleSources;
  const finite = Number.isFinite;
  const worldPoint = point => point.every(n => finite(n) && n > 0 && n < 32768);
  function open({data, b, paths}) {
    const frames = data.frames;
    const slot = j => Number.isInteger(j) && j >= 0 && j < data.heroNames.length;
    const same = (j, side) => slot(j) && data.teams?.[j] === (side === 'rad' ? 2 : 3);
    const own = (j, side) => side === 'all' || ((side === 'rad' || side === 'dire') && same(j, side));
    const rowAt = (j, t) => frames[Replay.frameIndex(frames, t / 1000)]?.[2]?.[j];
    const privateTimes = new Map(),
      masked = new Map(),
      obscured = new Map(),
      missing = new Map();
    const hiddenPins = new Map(),
      markers = new Map(),
      casterRules = new Map(),
      stateRules = new Map(),
      originRules = new Map();
    function interval(store, j, from, end, extra) {
      if (!slot(j)) return;
      if (!store.has(j)) store.set(j, new Intervals());
      store.get(j).add('mask', j, from, end, extra);
    }
    function disguiseStart(j, t, side) {
      if (own(j, side)) return null;
      const spans = privateTimes.get(j)?.at(t);
      if (!spans?.length) return null;
      let active = spans[0];
      for (const span of spans) if (span.extra < active.extra) active = span;
      return active.from;
    }
    const occluded = (j, t) => !!masked.get(j)?.at(t).length;
    const hiddenFade = (j, t, side) =>
      !own(j, side) &&
      obscured
        .get(j)
        ?.at(t)
        .some(e => !visible(e.extra, side));
    const vanished = (j, t) => !!missing.get(j)?.at(t).length;
    const known = (j, t, side) =>
      own(j, side) ||
      (slot(j) &&
        !occluded(j, t) &&
        Replay.visible(rowAt(j, t), side) === true &&
        disguiseStart(j, t, side) === null &&
        !ambiguous(j, t, side) &&
        !hiddenFade(j, t, side) &&
        !vanished(j, t));
    function knownDuring(j, from, to, side) {
      if (own(j, side)) return true;
      if (!known(j, from, side) || !known(j, to, side)) return false;
      for (
        let n = Replay.frameIndex(frames, from / 1000) + 1, last = Replay.frameIndex(frames, to / 1000);
        n <= last;
        n++
      )
        if (!known(j, millis(frames[n][1]), side)) return false;
      return true;
    }
    function alive(j, t) {
      const log = b?.life[j];
      if (Array.isArray(log)) {
        const i = last(log, t);
        if (i >= 0) return log[i + 1] === 1;
      }
      return rowAt(j, t)?.[2] > 0;
    }
    const replicaLives = new Intervals(),
      twinModels = new Set();
    for (const r of b?.replicas || []) {
      replicaLives.add('replica', r, r[0], r[1]);
      twinModels.add(r[2]);
    }
    function replicaPoint(row, t, side) {
      const path = row[10],
        i = last(path, t, 4);
      if (i < 0 || path[i + 3] & 16 || (!own(row[3], side) && !visible(path[i + 3], side))) return null;
      const point = path.slice(i + 1, i + 3);
      // Never interpolate into a hidden interval or an instantaneous move.
      if (
        i + 4 < path.length &&
        path[i + 4] - path[i] <= 100 &&
        ((path[i + 7] ^ path[i + 3]) & 31) === 0 &&
        Math.hypot(point[0] - path[i + 5], point[1] - path[i + 6]) < 90
      ) {
        const part = (t - path[i]) / (path[i + 4] - path[i]);
        point[0] += (path[i + 5] - point[0]) * part;
        point[1] += (path[i + 6] - point[1]) * part;
      }
      return {point, hp: path[i + 3] >> 5};
    }
    // In fog all indistinguishable visible units, including the selected
    // hero, enter the same anonymous pin list. Never lock the camera to one.
    function ambiguous(j, t, side) {
      return (
        twinModels.has(j) &&
        !own(j, side) &&
        replicaLives.at(t).some(({row}) => row[2] === j && !own(row[3], side) && replicaPoint(row, t, side))
      );
    }
    function appendReplicas(out, t, side, render) {
      for (const {row: r, from} of replicaLives.at(t)) {
        const value = replicaPoint(r, t, side);
        if (!value) continue;
        const model = r[2],
          owner = r[3];
        if (!own(owner, side)) {
          out.anonymous.add(model);
          out.replicas.push({...value, model, anonymous: true});
        } else render(r, from, value);
      }
      for (const j of out.anonymous) {
        const r = rowAt(j, t);
        if (
          !alive(j, t) ||
          vanished(j, t) ||
          hiddenFade(j, t, side) ||
          Replay.visible(r, side) !== true ||
          occluded(j, t)
        )
          continue;
        const point = sample(paths[j], t);
        if (point)
          out.replicas.push({
            model: j,
            point,
            hp: r[3] > 0 ? Math.max(1, Math.round((100 * r[2]) / r[3])) : 0,
            anonymous: true
          });
      }
      if (out.anonymous.size)
        out.replicas.sort(
          (a, b) => a.model - b.model || a.point[0] - b.point[0] || a.point[1] - b.point[1]
        );
    }
    function locate(j, t, side) {
      if (
        !slot(j) ||
        !known(j, t, side) ||
        !alive(j, t) ||
        occluded(j, t) ||
        vanished(j, t) ||
        hiddenPins.get(j)?.at(t).length
      )
        return null;
      const row = rowAt(j, t);
      const replace = markers.get(j)?.read(j, t, side);
      if (replace !== undefined) return replace;
      const path = paths?.[j];
      // The portrait and attached effects must stop together at fog. Never
      // blend with a concealed landing or resume from a hidden departure.
      if (path?.length && !own(j, side)) {
        const i = last(path, t, 4);
        if (i >= 0 && path[i] < t) {
          if (!known(j, path[i], side)) return row && worldPoint(row.slice(0, 2)) ? row.slice(0, 2) : null;
          if (i + 4 < path.length && !path[i + 7] && !knownDuring(j, t, path[i + 4], side))
            return [path[i + 1], path[i + 2]];
        }
      }
      return sample(path, t) ?? (row && finite(row[0]) && finite(row[1]) ? row.slice(0, 2) : null);
    }
    function hero(j, t, side) {
      if (!profile?.enabled) return locate(j, t, side);
      const token = profile.enter('index.visibility');
      try {
        return locate(j, t, side);
      } finally {
        profile.leave(token);
      }
    }
    function showCast(c, side, t) {
      if (!c || c[0] > t) return false;
      const check = casterRules.get(data.heroNames[c[24]]);
      const override = check?.read(c, side, t);
      if (override !== undefined) return override;
      return (
        side === 'all' ||
        (slot(c[2]) &&
          (same(c[2], side) || (visible(c[4], side) && known(c[2], c[0], side) && known(c[2], t, side))))
      );
    }
    function stateAllowed(s, side, t) {
      const check =
        stateRules.get(owner(s.sourceKey)) ||
        stateRules.get(owner(s.kind)) ||
        stateRules.get(owner(s.skill));
      if (check && !check.read(s, side, t)) return false;
      return (
        alive(s.target, t) &&
        known(s.target, t, side) &&
        (side === 'all' ||
          same(s.target, side) ||
          (visible(s.mask, side) && known(s.target, millis(s.from), side)))
      );
    }
    // A visible control may have a hidden source. Only the target badge
    // crosses that boundary, never the owner's direction, loadout or location.
    function sourceKnown(s, side, t) {
      const actor = data.heroNames.indexOf(Replay.key(s.actor));
      const rule =
        originRules.get(owner(s.sourceKey)) ||
        originRules.get(owner(s.skill)) ||
        originRules.get(owner(s.kind));
      const result = rule?.read(s, actor, side, t);
      if (result !== undefined) return result;
      const source = originRules.get(data.heroNames[actor]);
      if (source && source !== rule) {
        const override = source.read(s, actor, side, t);
        if (override !== undefined) return override;
      }
      return (
        side === 'all' ||
        (slot(actor) &&
          (same(actor, side) ||
            (visible(s.mask, side) && known(actor, millis(s.from), side) && known(actor, t, side))))
      );
    }
    function policy(id) {
      const bind = fn => Object.defineProperty({}, 'read', BattleSources.callback(id, 'visibility', fn));
      return Object.freeze({
        conceal: (j, from, end, priority = 0) => interval(privateTimes, j, from, end, priority),
        exclude: (j, from, end) => interval(masked, j, from, end),
        obscure: (j, from, end, mask) => interval(obscured, j, from, end, mask),
        vanish: (j, from, end) => interval(missing, j, from, end),
        hideMarker: (j, from, end) => interval(hiddenPins, j, from, end),
        marker: fn => {
          for (const [j, name] of data.heroNames.entries()) if (name === id) markers.set(j, bind(fn));
        },
        caster: fn => casterRules.set(id, bind(fn)),
        status: fn => stateRules.set(id, bind(fn)),
        source: fn => originRules.set(id, bind(fn))
      });
    }
    const replicaFor = (handle, t) => replicaLives.at(t).find(e => e.row[5] === handle)?.row;
    return Object.freeze({
      policy,
      replicaFor,
      appendReplicas,
      slot,
      own,
      same,
      rowAt,
      alive,
      known,
      knownDuring,
      hero,
      replicaPoint,
      occluded,
      showCast,
      disguiseStart,
      stateAllowed,
      sourceKnown
    });
  }
  return Object.freeze({open, visible, worldPoint});
})();
