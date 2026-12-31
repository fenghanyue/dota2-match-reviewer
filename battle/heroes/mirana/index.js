register('mirana', {}, ({validKey, finite}) => {
  const recommended = new Set(['mirana_arrow']);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  function stateCategory(k, flags) {
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
    if (
      /stun|bashed|shackle|freeze|hexed|sheepstick|cyclone|duel$|tornado$|nightmare$|sleep$|taunt|fear$|knockback/.test(
        k
      )
    )
      return 'stun';
    if (/_silence($|_)|disarm/.test(k)) return 'silence';
    if (/root|ensnare|overgrowth|frostbite|entangle/.test(k)) return 'root';
    return /enrage$|_rage$/.test(k) ? 'buff' : 'other';
  }
  function open({
    slot,
    visible,
    known,
    frames,
    same,
    millis,
    enhanced,
    data,
    index,
    castKey,
    b,
    allowedKey,
    stateAllowed,
    showCast,
    hero,
    p,
    allowed,
    sourceKnown,
    priority,
    cfg,
    facts,
    worldPoint,
    own,
    decode,
    last,
    sample
  }) {
    const castDuration = () => 760;
    const switchEnds = new Map();
    const firstLaunch = new Map();
    const targetVisibleUntil = new WeakMap();
    function seenTrackingFlight(row, side, t) {
      const target = row[4],
        from = row[0];
      if (!slot(target) || !visible(row[14], side) || !known(target, from, side) || !known(target, t, side))
        return false;
      if (!targetVisibleUntil.has(row)) {
        let limit = row[1];
        for (let i = Replay.frameIndex(frames, from / 1000) + 1; i < frames.length && frames[i][1] * 1000 <= limit; i++)
          if (
            !same(target, side) &&
            (Replay.visible(frames[i][2]?.[target], side) !== true || !known(target, millis(frames[i][1]), side))
          ) {
            limit = millis(frames[i][1]);
            break;
          }
        targetVisibleUntil.set(row, limit); // only ever queried by the caster's team
      }
      return t < targetVisibleUntil.get(row);
    }
    const trackCache = new WeakMap();
    function onStatuses(s) {
      const from = millis(s.from);
      if (enhanced && validKey(s.kind)) {
        const end = millis(finite(s.end) ? s.end : data.duration);
        index.add('state', s, Math.max(0, from), end, 0);
        if (s.switchCast != null) {
          switchEnds.set(s.switchCast, end);
          index.add('toggle', s, from + castDuration(s.skill), end, s.switchCast);
        } else if (s.openingSwitch) index.add('toggle', s, 0, end, null);
        if (s.purged && !s.quietPurge && finite(s.removed))
          index.add('purge', s, millis(s.removed), millis(s.removed) + 450);
      }
    }
    function onCasts(c, i) {
      if (!Array.isArray(c) || !castKey(c)) return;
      const at = c[0];
      index.add('cast', c, at, at + castDuration(castKey(c)), i);
    }
    function onActions(a) {
      index.add('action', a, a[0], a[0] + 760);
    }
    function onFlights(r) {
      index.add('flights', r, r[0], r[1]);
      if (r[5] === 1 && r[6] >= 0) {
        const c = b.casts[r[6]];
        if (
          c[3] < 0 &&
          c[16] === 3 &&
          c[6] > 0 &&
          c[6] < 16777215 &&
          r[7] === c[5] &&
          r[16] === c[6] &&
          r[2] === c[1] &&
          Math.abs(r[0] - c[0]) <= 70
        ) {
          const first = firstLaunch.get(c);
          if (!first || r[0] < first.time)
            firstLaunch.set(c, {
              time: r[0],
              matches: r[8] === c[7]
            });
          else if (r[0] === first.time && r[8] === c[7]) first.matches = true;
        }
      }
    }
    function onHits(r) {
      index.add('hits', r, r[0], r[0] + 360);
    }
    function onMoves(r) {
      const hold = 1450;
      const end = Math.max(r[0], r[1]) + hold;
      index.add('moves', r, r[0], end);
    }
    function paintToggle(ev, frame) {
      const {row: r, extra} = ev;
      const {out, t, side, items} = frame;
      const key = r.skill,
        actor = r.target,
        item = key.startsWith('item_');
      if (!allowedKey(key) || !stateAllowed(r, side, t) || (!r.openingSwitch && !showCast(b.casts[extra], side, t)))
        return;
      const point = hero(actor, t, side);
      if (!point) return;
      if (item) items.add(actor + ':' + key);
      out.toggles.push({
        key,
        actor,
        point,
        item,
        cast: extra
      });
    }
    function paintState(ev, frame) {
      const {kind, row: r} = ev;
      const {out, t, side} = frame;
      if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
      if (kind === 'purge') {
        if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
        return;
      }
      const reveal = sourceKnown(r, side, t);
      const pr = priority(r.kind, r.flags);
      let holder = out.badges.get(r.target);
      if (!holder) {
        holder = [];
        out.badges.set(r.target, holder);
      }
      const mark = {
        key: reveal ? r.kind : null,
        skill: reveal ? r.skill : null,
        rank: pr,
        benefit: r.benefit
      };
      holder.push(mark);
    }
    function paintAction(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      // Keep autocast and passive triggers private, even if the hero is visible.
      const key = cfg(r[1]),
        actor = r[2];
      if (!allowedKey(key) || (side !== 'all' && !same(actor, side))) return;
      const point = hero(actor, t, side);
      if (point)
        out.actions.push({
          key,
          actor,
          point,
          at: from,
          type: r[5]
        });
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
            const first = firstLaunch.get(c);
            if (!first || (first.matches && first.time <= t)) aim = c.slice(17, 19);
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
    function paintFlights(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      const k = cfg(r[2]),
        attack = r[5] === 0;
      const reflected = facts.reflectedFlight?.(r);
      if (
        !p.layers.flights ||
        !(attack ? p.layers.attacks : allowedKey(reflected || k, r[3], reflected ? null : b.casts[r[6]]))
      )
        return;
      const ownTracked =
        side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
      if (side !== 'all' && !ownTracked) return;
      const elapsed = (t - from) / 1000;
      let head, tail, cone;
      if (r[5] === 2) {
        const line = s => {
          const v = Math.hypot(r[12], r[13]),
            acc = Math.hypot(r[14], r[15]);
          let dt = s;
          if (acc > 0 && r[17] > 0) dt = Math.min(s, Math.max(0, (r[17] - v) / acc));
          const x = r[12] * s + r[14] * dt * (s - dt / 2),
            y = r[13] * s + r[15] * dt * (s - dt / 2);
          const f = r[16] > 0 ? Math.min(1, r[16] / (Math.hypot(x, y) || 1)) : 1;
          return [r[10] + x * f, r[11] + y * f];
        };
        head = line(elapsed);
        tail = line(Math.max(0, elapsed - 0.24));
        if (p.layers.areas && r[18] > 0 && r[19] > 0 && r[16] > 0) {
          const fraction = Math.min(1, Math.hypot(head[0] - r[10], head[1] - r[11]) / r[16]);
          cone = [r[10], r[11], r[18], r[18] + (r[19] - r[18]) * fraction];
        }
      } else {
        if (!trackCache.has(r)) trackCache.set(r, decode(r[13]));
        const path = trackCache.get(r);
        const follow = at => {
          const i = ownTracked && path ? last(path, at, 4) : -1;
          if (i >= 0 && i + 4 < path.length && !known(r[4], path[i + 4], side)) return [path[i + 1], path[i + 2]];
          return sample(path, at);
        };
        head = follow(t);
        tail = follow(Math.max(from, t - (attack ? 95 : 180)));
      }
      if (head && tail && head.every(finite) && tail.every(finite)) {
        const entry = {
          key: k,
          actor: r[3],
          target: r[4],
          attack,
          head,
          tail,
          cone,
          cast: r[6],
          handle: r[9],
          from,
          targetHandle: r[5] !== 2 && r[4] < 0 ? r[8] : 0,
          ...(reflected
            ? {
                reflected: true
              }
            : {})
        };
        out.flights.push(entry);
      }
    }
    function paintHits(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const named = cfg(r[1]),
        k = named;
      const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
      if (reflected !== undefined) {
        if (reflected) out.hits.push(reflected);
        return;
      }
      if (!allowedKey(k) || !visible(r[4], side) || !known(r[3], from, side) || !known(r[3], t, side)) return;
      if (side !== 'all' && (!known(r[2], from, side) || !known(r[2], t, side))) return;
      out.hits.push({
        key: k,
        actor: r[2],
        at: from,
        target: r[3],
        point: r.slice(5, 7),
        phase: (t - from) / (end - from)
      });
    }
    function paintMoves(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (!showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2];
      {
        if (!known(r[3], from, side) || !known(r[3], t, side)) return;
        if (side !== 'all') {
          if (!same(r[3], side) || !same(actor, side)) return;
        }
        const dest = t < r[1] ? hero(r[3], t, side) : r.slice(6, 8);
        if (dest)
          out.moves.push({
            key: k,
            cast: r[2],
            origin: r.slice(4, 6),
            dest,
            actor: r[3],
            ended: t >= r[1],
            ally: slot(actor) && slot(r[3]) && data.teams?.[actor] === data.teams?.[r[3]]
          });
      }
    }
    return {
      on: {
        statuses: onStatuses,
        casts: onCasts,
        actions: onActions,
        flights: onFlights,
        hits: onHits,
        moves: onMoves
      },
      paint: {
        toggle: paintToggle,
        state: paintState,
        purge: paintState,
        action: paintAction,
        cast: paintCast,
        flights: paintFlights,
        hits: paintHits,
        moves: paintMoves
      }
    };
  }
  return {
    defaultSkill,
    stateCategory,
    open
  };
});
