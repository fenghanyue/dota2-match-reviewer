register('enraged_wildkin_tornado', {}, () => {
  function stateCategory(k, flags) {
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    if (['enraged_wildkin_tornado', 'modifier_enraged_wildkin_tornado'].includes(k)) return 'stun';
  }
  function open({b, allowedKey, castKey, showCast, index, facts, worldPoint, own, hero, slot, known, same, p}) {
    const castDuration = () => 760;
    const switchEnds = new Map();
    function endedEarly([from, end, id, normal, handle, , , source]) {
      return source !== -3 && end - from < normal - 80;
    }
    function acceptChannel(r, side) {
      const c = b.casts[r[2]];
      return allowedKey(castKey(c), c[2], c) && showCast(c, side, r[0]);
    }
    function onCasts(c, i) {
      if (!Array.isArray(c) || !castKey(c)) return;
      const at = c[0];
      index.add('cast', c, at, at + castDuration(castKey(c)), i);
    }
    function onChannels(r) {
      const end = r[1];
      index.add('channels', r, r[0], end);
      if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
        if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
      }
    }
    function paintCast(ev, frame) {
      const {row: r, from, extra} = ev;
      const {out, t, side} = frame;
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
        const aimAt = c[19] ?? from;
        let aim = null;
        if (t >= aimAt && actor !== target) {
          if (slot(target) && known(target, aimAt, side) && known(target, t, side))
            aim = c[17] > 0 && c[18] > 0 ? c.slice(17, 19) : hero(target, aimAt, side);
          else if (side === 'all' && c[16] > 0 && c[17] > 0 && c[18] > 0) {
            aim = c.slice(17, 19);
          }
        }
        const stat = c[20];
        out.casts.push({
          key: k,
          item: false,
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
          bearer: '',
          toggle: c[10] & 24,
          stat,
          charges: c[21],
          trigger: !!(c[10] & 256),
          switchWard: false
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
    function paintChannels(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (!showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2];
      {
        const place = (side === 'all' || same(actor, side)) && r[5] > 0 ? r.slice(5, 7) : null;
        const dest = r[7] > 0 ? null : place;
        if (r[7] > 0 && place && p.layers.areas && t >= r[8])
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            point: place,
            radius: r[7],
            warning: true,
            phase: (t - from) / 1000
          });
        const cue = {
          key: k,
          actor,
          cast: r[2],
          dest,
          elapsed: t - from,
          normal: r[3]
        };
        if (r[7] === -3 && t === end - 1) cue.truncated = true;
        out.channels.push(cue);
      }
    }
    function paintInterrupted(ev, frame) {
      const {row: r} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (!showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2];
      {
        const cue = {
          key: k,
          actor,
          cast: r[2],
          interrupted: true
        };
        out.channels.push(cue);
      }
    }
    return {
      on: {
        casts: onCasts,
        channels: onChannels
      },
      paint: {
        cast: paintCast,
        channels: paintChannels,
        interrupted: paintInterrupted
      },
      missed: {
        channels: acceptChannel
      }
    };
  }
  return {
    stateCategory,
    open
  };
});
