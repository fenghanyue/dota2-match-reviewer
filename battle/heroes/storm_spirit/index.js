register('storm_spirit', {}, ({validKey, finite}) => {
  const amBlink = 'antimage_blink';
  const walk = 'faceless_void_time_walk';
  const reverse = 'faceless_void_time_walk_reverse';
  const ball = 'storm_spirit_ball_lightning';
  const remnant = 'storm_spirit_static_remnant';
  const vortex = 'storm_spirit_electric_vortex';
  const pull = 'modifier_' + vortex + '_pull';
  const overload = 'storm_spirit_overload';
  const recommended = new Set([
    'storm_spirit_ball_lightning',
    'storm_spirit_electric_vortex',
    'storm_spirit_overload',
    'storm_spirit_static_remnant'
  ]);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
  function stateCategory(k, flags) {
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    if (k === 'modifier_storm_spirit_electric_vortex_pull') return 'stun';
    if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
    if (/vortex_pull/.test(k)) return 'stun';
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
    data,
    stolen,
    castKey,
    Intervals,
    b,
    worldPoint,
    own,
    visible,
    showCast,
    paths,
    same,
    sample,
    last,
    known,
    frames,
    millis,
    allowedKey,
    enhanced,
    index,
    stateAllowed,
    hero,
    p,
    allowed,
    sourceKnown,
    priority,
    cfg,
    facts,
    decode,
    alive,
    bearer
  }) {
    const stormImmune = new Map();
    const storm = j => slot(j) && Replay.key(data.heroNames[j]) === 'storm_spirit';
    const stormCast = c => storm(c?.[2]) || (stolen(c) && (castKey(c) === ball || castKey(c) === remnant));
    const faceless = j => slot(j) && Replay.key(data.heroNames[j]) === 'faceless_void';
    // Treat overlapping out/return/next-out arrows as one passage. A new
    // observed movement supersedes an older arrow only at its own start.
    const walks = new Map(),
      untilNextWalk = new WeakMap();
    const ballFlights = new Intervals(),
      ballCasts = new Set();
    for (const r of b?.moves || []) {
      const k = castKey(b.casts[r[2]]);
      if (k === ball) {
        const c = b.casts[r[2]];
        if (!stormCast(c) || r[3] !== c[2] || r[0] < c[0] || r[0] >= r[1] || ballCasts.has(r[2])) continue;
        ballCasts.add(r[2]);
        ballFlights.add('ball', r, r[0], r[1]);
      } else if (k !== amBlink && (!faceless(r[3]) || (k !== walk && k !== reverse))) continue;
      if (!walks.has(r[3])) walks.set(r[3], []);
      walks.get(r[3]).push(r);
    }
    for (const records of walks.values()) {
      records.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
      for (let i = 1; i < records.length; i++) untilNextWalk.set(records[i - 1], records[i][0]);
    }
    const castDuration = () => 760;
    const switchEnds = new Map();
    const firstLaunch = new Map();
    function endedEarly([from, end, id, normal, handle, , , source]) {
      return source !== -3 && end - from < normal - 80;
    }
    function castsInFlight(c, actor, from, side, t) {
      return (
        (storm(actor) || data.heroNames[actor] === 'rubick') &&
        worldPoint(c.slice(13, 15)) &&
        ballFlights
          .at(from)
          .some(
            ({row: r}) =>
              r[3] === actor && (own(actor, side) || (visible(r[8], side) && showCast(b.casts[r[2]], side, t)))
          )
      );
    }
    function windTrails(j, start, now, side) {
      const path = paths?.[j];
      if (!path?.length || (side !== 'all' && !same(j, side))) return [];
      const at = sample(path, start),
        trails = at ? [[at]] : [];
      for (let i = last(path, start, 4) + 4; i < path.length && path[i] <= now; i += 4) {
        if (path[i + 3] || !trails.length) trails.push([]);
        trails.at(-1).push([path[i + 1], path[i + 2]]);
      }
      if (trails.length && path[last(path, now, 4)] < now) trails.at(-1).push(sample(path, now));
      return trails;
    }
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
    function acceptChannel(r, side) {
      const c = b.casts[r[2]];
      return allowedKey(castKey(c), c[2], c) && showCast(c, side, r[0]);
    }
    function onStatuses(s) {
      const from = millis(s.from);
      if (s.stormImmunity) stormImmune.set(s.target, s.stormImmunity);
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
    function onRegions(r) {
      if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
      index.add('regions', r, r[0], r[1]);
      // A terminal particle proves an effect at a point; it does not
      // prolong the warning or identify any particular victim.
      if (r[9] & 2048) {
        index.add('impact', r, r[0], r[0] + 275);
      } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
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
      let hold = 1450;
      const c = b.casts[r[2]],
        key = castKey(c);
      if (key === ball || key === vortex) {
        if (
          !stormCast(c) ||
          !slot(r[3]) ||
          r[0] < c[0] ||
          r[1] <= r[0] ||
          !worldPoint(r.slice(4, 6)) ||
          !worldPoint(r.slice(6, 8)) ||
          (key === ball) !== (r[3] === c[2])
        )
          return;
        hold = key === ball ? 320 : 0;
      }
      const end = Math.min(Math.max(r[0], r[1]) + hold, untilNextWalk.get(r) ?? Infinity);
      index.add('moves', r, r[0], end);
    }
    function onChannels(r) {
      const end = r[1];
      index.add('channels', r, r[0], end);
      if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
        if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
      }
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
      const pulling = r.kind === pull && r.skill === vortex && !r.stolen && Replay.key(r.actor) === 'storm_spirit';
      if (pulling && !allowedKey(vortex)) return;
      if (
        !pulling &&
        !r.stolen &&
        r.kind.startsWith('modifier_storm_spirit_') &&
        p.stateMode === 'default' &&
        !p.overrides['state:' + r.kind]
      )
        return;
      if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
      if (kind === 'purge') {
        if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
        return;
      }
      const reveal = (pulling && own(r.target, side)) || sourceKnown(r, side, t);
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
      if (pulling && reveal) {
        // 7.42 keeps the debuff attached through BKB. Show its timer but
        // distinguish an inactive application from actual displacement.
        const idle = r.stormImmunity?.find(([a, b]) => a <= t && t < b);
        if (idle && !known(r.target, idle[0], side)) return;
        mark.detail = idle ? 'storm-immune' : 'storm-pull';
        mark.label = idle ? '电子涡流 · 减益免疫' : '电子涡流 · 牵引';
        if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
          mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
        const previous = holder.findIndex(m => m.detail === mark.detail);
        if (previous < 0) holder.push(mark);
        else holder[previous] = mark;
      } else holder.push(mark);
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
      if (
        stormCast(c) &&
        ((k === remnant && storm(c[2])) ||
          (k === ball && (ballCasts.has(extra) || ballFlights.at(from).some(({row: r}) => r[3] === c[2]))) ||
          (k === overload && (!(c[10] & 4) || c[10] & (1 | 32 | 256))))
      )
        return;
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
        if ((k !== vortex || !storm(actor)) && t >= aimAt && actor !== target) {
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
    function paintFlights(ev, frame) {
      const {row: r, from} = ev;
      const {out, t, side} = frame;
      const k = cfg(r[2]),
        attack = r[5] === 0;
      if (k === overload && (r[3] === -1 || storm(r[3])) && p.skillMode === 'default' && !p.overrides['skill:' + k])
        return;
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
      if ((k === overload && !(r[12] & 1)) || (k === vortex && storm(r[2]))) return;
      if ((k === ball || k === remnant) && storm(r[2])) {
        if (
          !slot(r[3]) ||
          !(r[9] > 0) ||
          r[12] & (32 | 128) ||
          !worldPoint(r.slice(5, 7)) ||
          !(k === ball ? p.layers.flights : p.layers.areas) ||
          out.hits.some(h => h.key === k && h.at === from && h.target === r[3] && h.actor === r[2])
        )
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
        if (k === ball) {
          if (!p.layers.flights || !alive(actor, t) || (!own(actor, side) && !visible(r[8], side))) return;
          const ended = t >= r[1],
            now = Math.min(t, r[1]),
            dest = ended ? r.slice(6, 8) : hero(actor, t, side);
          if (!dest || (ended && !own(actor, side) && !known(actor, now, side))) return;
          const tail = windTrails(actor, Math.max(from, now - 380), now, side).at(-1) || [];
          out.moves.push({
            key: k,
            cast: r[2],
            actor,
            origin: r.slice(4, 6),
            dest,
            ended,
            trail: tail,
            elapsed: t - from,
            fade: ended ? (t - r[1]) / 320 : 0
          });
          return;
        }
        if (k === vortex) {
          if (
            !p.layers.flights ||
            !p.layers.states ||
            !allowed(p, 'state', pull) ||
            (!visible(r[8], side) && !own(r[3], side))
          )
            return;
          let since = from;
          for (const [, end] of stormImmune.get(r[3]) || []) if (end > since && end <= t) since = end;
          const origin = since === from ? r.slice(4, 6) : hero(r[3], since, side);
          const dest = hero(r[3], t, side);
          if (dest && origin) {
            index.request(frame, 'finish');
            out.moves.push({
              key: k,
              cast: r[2],
              actor: r[3],
              origin,
              dest,
              ended: false
            });
          }
          return;
        }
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
    function paintRegions(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        k = castKey(c);
      if (stormCast(c) && (k === remnant || k === ball || k === vortex)) {
        const key = k === vortex ? vortex : remnant,
          actor = c[2];
        return;
        out.areas.push({
          key,
          actor,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          radius: r[6],
          impact: true,
          from,
          phase: (t - from) / (end - from)
        });
        return;
      }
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
      if (stormCast(c) && (k === remnant || k === ball || k === vortex)) {
        const key = k === vortex ? vortex : remnant,
          actor = c[2];
        if (
          !(r[9] & 8) ||
          !p.layers.areas ||
          !allowedKey(key) ||
          !showCast(c, side, t) ||
          !worldPoint(r.slice(4, 6)) ||
          !(r[6] > 0 && r[6] <= 4000) ||
          (key === vortex ? !(c[10] & 2) : cfg(r[25]) !== 'npc_dota_stormspirit_remnant') ||
          (!own(actor, side) && (!visible(r[8], side) || !known(actor, from, side)))
        )
          return;
        out.areas.push({
          key,
          actor,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          radius: r[6],
          impact: true,
          from,
          phase: (t - from) / (end - from)
        });
        return;
      }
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
    function finish(frame) {
      const {out} = frame;
      if (out.moves.some(m => m.key === vortex))
        out.moves = out.moves.filter(
          m => m.key !== vortex || out.badges.get(m.actor)?.some(mark => mark.detail === 'storm-pull')
        );
    }
    return {
      on: {
        statuses: onStatuses,
        casts: onCasts,
        actions: onActions,
        regions: onRegions,
        flights: onFlights,
        hits: onHits,
        moves: onMoves,
        channels: onChannels
      },
      paint: {
        toggle: paintToggle,
        state: paintState,
        purge: paintState,
        action: paintAction,
        cast: paintCast,
        channels: paintChannels,
        interrupted: paintInterrupted,
        flights: paintFlights,
        hits: paintHits,
        moves: paintMoves,
        regions: paintRegions,
        impact: paintImpact
      },
      finish,
      missed: {
        channels: acceptChannel
      },
      queries: {
        castsInFlight
      }
    };
  }
  return {
    defaultSkill,
    defaultState,
    stateCategory,
    open
  };
});
