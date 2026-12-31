register('item_ward_dispenser', {}, ({finite}) => {
  function open({
    castKey,
    index,
    facts,
    showCast,
    allowedKey,
    worldPoint,
    own,
    hero,
    slot,
    known,
    same,
    bearer,
    b,
    cfg,
    p,
    allowed,
    last,
    visible
  }) {
    const castDuration = () => 1450;
    const switchEnds = new Map();
    function onCasts(c, i) {
      if (!Array.isArray(c) || !castKey(c)) return;
      const at = c[0];
      index.add('cast', c, at, at + castDuration(castKey(c)), i);
    }
    function onRegions(r) {
      if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
      index.add('regions', r, r[0], r[1]);
      // A terminal particle proves an effect at a point; it does not
      // prolong the warning or identify any particular victim.
      if (r[9] & 2048) {
        index.add('impact', r, r[0], r[0] + 275);
      } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
    }
    function paintCast(ev, frame) {
      const {row: r, from, extra} = ev;
      const {out, t, side, items} = frame;
      const c = r,
        k = castKey(c);
      const spiritCast = facts.projectedCast?.(c, from, t, side);
      if (spiritCast === false) return;
      if (!spiritCast && !showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      const carrier = facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null;
      {
        const projectionPoint = spiritCast && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null;
        const inFlight = facts.castsInFlight?.(c, actor, from, side, t);
        const duringFist = facts.duringDash?.(actor, from);
        const point =
          carrier?.point ??
          projectionPoint ??
          (duringFist && own(actor, side) && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null) ??
          (inFlight ? c.slice(13, 15) : hero(actor, t, side)) ??
          (side === 'all' && c[13] > 0 ? c.slice(13, 15) : null);
        if (!point) return;
        items.add(actor + ':' + k);
        const aimAt = c[19] ?? from;
        let aim = null;
        if (t >= aimAt && actor !== target) {
          if (slot(target) && known(target, aimAt, side) && known(target, t, side))
            aim = c[17] > 0 && c[18] > 0 ? c.slice(17, 19) : hero(target, aimAt, side);
          else if (side === 'all' && c[16] > 0 && c[17] > 0 && c[18] > 0) {
            aim = c.slice(17, 19);
          }
        }
        const switchWard = k === 'item_ward_dispenser' && c[11] === 9 && (side === 'all' || same(actor, side));
        const stat = c[20];
        out.casts.push({
          key: k,
          item: true,
          actor,
          point,
          aim,
          origin: c.slice(13, 15),
          at: from,
          cast: extra,
          ...(inFlight
            ? {
                inFlight: true
              }
            : {}),
          ...(projectionPoint
            ? {
                spirit: true
              }
            : {}),
          bearer: actor < 0 ? bearer(c) : '',
          toggle: c[10] & 24,
          stat,
          charges: c[21],
          trigger: !!(c[10] & 256),
          switchWard
        });
        if (t >= switchEnds.get(extra)) out.casts.at(-1).superseded = true;
        if (c[10] & 24 && c[5] > 0 && c[6] > 0) {
          if (!frame.shownSwitches) frame.shownSwitches = new Map();
          const id = c[5] + ':' + c[6],
            current = out.casts.at(-1),
            prev = frame.shownSwitches.get(id);
          if (prev && (prev.at > from || (prev.at === from && prev.cast > extra))) current.superseded = true;
          else {
            if (prev) prev.superseded = true;
            frame.shownSwitches.set(id, current);
          }
        }
      }
    }
    function paintRegions(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      const replica = r[9] & 32768 ? cfg(r[25]) : null;
      if (!showCast(c, side, t)) return;
      if (replica) {
        if (!p.layers.states || side !== 'all' || !allowed(p, 'state', replica)) return;
      } else if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      {
        if ((!replica && !p.layers.areas) || t < r[14]) return;
        const unitKey = r[9] & 16 ? cfg(r[25]) : null;
        if (side !== 'all' && !same(actor, side) && k.startsWith('item_ward_')) return;
        const change = last(r[11], t, 4);
        const mask = change < 0 ? r[8] : r[11][change + 3];
        if (side !== 'all' && !same(actor, side) && (!visible(mask, side) || !visible(r[8], side))) return;
        if (side !== 'all' && r[9] & 32 && (!known(target, from, side) || !known(target, t, side))) return;
        const wave = last(r[12], t, 4);
        const freshWave = wave >= 0 && (change < 0 || r[12][wave] >= r[11][change]);
        const point = freshWave
          ? r[12].slice(wave + 1, wave + 3)
          : change >= 0
            ? r[11].slice(change + 1, change + 3)
            : r.slice(4, 6);
        if (r[9] & 1024 && t >= r[18]) return;
        const radius = wave >= 0 ? r[12][wave + 3] : t < (r[18] ?? from) ? 0 : r[6];
        if (!point?.every(finite) || !finite(radius) || radius < 0 || radius > 4000) return;
        out.areas.push({
          key: k,
          actor,
          cast: r[2],
          owner: r[3],
          point,
          radius: radius,
          replica,
          bearer: replica ? bearer(c) : null,
          warning: t < r[10],
          shape: r[13],
          unit: !!(r[9] & 16),
          unitKey,
          axis: r[16] > 0 && r[17] > 0 ? r.slice(16, 18) : null,
          secondary: !!(r[9] & 256),
          thread: !!(r[9] & 131072),
          reflected: false,
          formation: r[9] & 8192 ? Math.max(0, t - r[10]) * 0.6 : null,
          phase: wave >= 0 ? (t - r[12][wave]) / 1000 : (t - from) / 1000,
          normal: r[7],
          from
        });
      }
    }
    function paintImpact(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (!showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2];
      {
        if (!p.layers.areas) return;
        if (side !== 'all' && !same(actor, side)) {
          return;
        }
        const mark = {
          key: k,
          actor,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          radius: r[6],
          impact: true,
          phase: (t - from) / (end - from)
        };
        if (r[9] & 512 && r[9] & 2048) {
          if (
            r[13] !== 3 ||
            ![r[4], r[5], r[16], r[17]].every(x => finite(x) && x > 0 && x < 32768) ||
            !finite(r[6]) ||
            r[6] < 0 ||
            r[6] > 4000
          )
            return;
          mark.axis = r.slice(16, 18);
          mark.shape = r[13];
        }
        out.areas.push(mark);
      }
    }
    return {
      on: {
        casts: onCasts,
        regions: onRegions
      },
      paint: {
        cast: paintCast,
        regions: paintRegions,
        impact: paintImpact
      }
    };
  }
  return {
    open
  };
});
