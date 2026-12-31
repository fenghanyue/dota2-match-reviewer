register('item_power_treads', {}, () => {
  function open({castKey, index, facts, showCast, allowedKey, worldPoint, own, hero, slot, known, bearer}) {
    // A packet can contain several successful Power Treads uses and just
    // one final m_iStat. Never label an earlier use with that later value.
    const treadPackets = new Map(),
      treadPacket = c => c[8] + ':' + c[5] + ':' + c[6];
    const castDuration = () => 1450;
    const switchEnds = new Map();
    function onCasts(c, i) {
      if (!Array.isArray(c) || !castKey(c)) return;
      const at = c[0];
      if (castKey(c) === 'item_power_treads' && c[6] > 0) {
        const id = treadPacket(c),
          prev = treadPackets.get(id);
        if (!prev || prev[0] <= at) treadPackets.set(id, c);
      }
      index.add('cast', c, at, at + castDuration(castKey(c)), i);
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
        const treads = k === 'item_power_treads' && c[6] > 0;
        const stat = treads && treadPackets.get(treadPacket(c)) !== c ? -1 : c[20];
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
          switchWard: false
        });
        if (t >= switchEnds.get(extra)) out.casts.at(-1).superseded = true;
        if (treads || (c[10] & 24 && c[5] > 0 && c[6] > 0)) {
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
    return {
      on: {
        casts: onCasts
      },
      paint: {
        cast: paintCast
      }
    };
  }
  return {
    open
  };
});
