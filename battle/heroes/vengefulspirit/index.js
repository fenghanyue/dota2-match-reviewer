register('vengefulspirit', {}, ({validKey, finite}) => {
  const vsMissile = 'vengefulspirit_magic_missile';
  const vsWave = 'vengefulspirit_wave_of_terror';
  const vsSwap = 'vengefulspirit_nether_swap';
  const vsShade = 'vengefulspirit_command_aura';
  const vsControl = k => k === 'modifier_stunned' || k === 'modifier_' + vsMissile;
  const recommended = new Set([
    'vengefulspirit_command_aura',
    'vengefulspirit_magic_missile',
    'vengefulspirit_nether_swap',
    'vengefulspirit_wave_of_terror'
  ]);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
  function stateCategory(k, flags) {
    if (k === 'modifier_vengefulspirit_magic_missile') return 'stun';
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
  function timedState(skill, kind) {
    if (skill === vsMissile && vsControl(kind))
      return {
        detail: 'venge-stun',
        label: '魔法箭 · 眩晕',
        stun: true
      };
    return kind === undefined ? undefined : null;
  }
  function open({
    rows,
    cfg,
    data,
    Intervals,
    castKey,
    own,
    visible,
    replicaPoint,
    policy,
    millis,
    b,
    slot,
    worldPoint,
    index,
    known,
    frames,
    same,
    allowedKey,
    showCast,
    replicaKey,
    p,
    facts,
    enhanced,
    stateAllowed,
    hero,
    allowed,
    sourceKnown,
    priority,
    knownDuring,
    decode,
    last,
    sample,
    bearer
  }) {
    const vengeReplicas = new Map();
    for (const r of rows.replicas) {
      if (cfg(r[7]) === vsShade && r[2] === r[3] && data.heroNames[r[3]] === 'vengefulspirit') {
        if (!vengeReplicas.has(r[5])) vengeReplicas.set(r[5], new Intervals());
        vengeReplicas.get(r[5]).add('shade', r, r[0], r[1]);
      }
    }
    const vengeShadeAt = (handle, t) => vengeReplicas.get(handle)?.at(t)[0]?.row;
    const vengeShadeCast = c => {
      const k = castKey(c);
      if (c?.[2] !== -1 || !(c[10] & 32) || ![vsMissile, vsWave, vsSwap].includes(k)) return null;
      const row = vengeShadeAt(c[5], c[0]);
      return row?.[3] === c[24] ? row : null;
    };
    const shadeVisible = (c, side, t) => {
      const row = vengeShadeCast(c);
      return (
        !!row &&
        (own(row[3], side) ||
          (visible(c[4], side) && !!replicaPoint(row, c[0], side) && t < row[1] && !!replicaPoint(row, t, side)))
      );
    };
    policy.caster((c, side, t) => (vengeShadeCast(c) ? shadeVisible(c, side, t) : undefined));
    policy.source((s, actor, side, t) => {
      if (s.vengeSource && side !== 'all' && !own(actor, side)) {
        const shadow = vengeShadeAt(s.vengeSource, millis(s.from));
        if (shadow)
          return (
            visible(s.mask, side) &&
            !!replicaPoint(shadow, millis(s.from), side) &&
            t < shadow[1] &&
            !!replicaPoint(shadow, t, side)
          );
      }
    });
    const vengePrimary = new Map();
    for (const r of rows.flights) {
      const c = b.casts[r[6]];
      if (r[5] === 1 && castKey(c) === vsMissile && r[7] === c[5] && r[8] === c[7] && r[16] === c[6])
        vengePrimary.set(r[6], r);
    }
    const vengeSwaps = new Map(),
      pendingVenge = new Map();
    for (const r of rows.moves) {
      const c = b.casts[r[2]];
      if (castKey(c) !== vsSwap) continue;
      if (!pendingVenge.has(r[2])) pendingVenge.set(r[2], []);
      pendingVenge.get(r[2]).push(r);
    }
    for (const [id, pair] of pendingVenge) {
      const c = b.casts[id],
        shade = vengeShadeCast(c),
        owner = shade?.[3] ?? c[2];
      if (
        pair.length !== 2 ||
        data.heroNames[owner] !== 'vengefulspirit' ||
        !slot(c[3]) ||
        c[5] === c[7] ||
        c[10] & (1 | 128 | 256)
      )
        continue;
      const a = pair.find(r => r[9] === c[5] && r[3] === c[2]),
        q = pair.find(r => r[9] === c[7] && r[3] === c[3]);
      const distance = (x, y) => Math.hypot(x[0] - y[0], x[1] - y[1]);
      if (
        !a ||
        !q ||
        a[0] !== q[0] ||
        a[0] !== a[1] ||
        q[0] !== q[1] ||
        a[0] < c[0] ||
        a[0] - c[0] > 100 ||
        a[8] !== q[8] ||
        a[8] < 0 ||
        a[8] > 15 ||
        ![a, q].every(r => worldPoint(r.slice(4, 8))) ||
        distance(a.slice(4, 6), q.slice(4, 6)) < 24 ||
        distance(a.slice(4, 6), q.slice(6, 8)) > 72 ||
        distance(q.slice(4, 6), a.slice(6, 8)) > 72
      )
        continue;
      vengeSwaps.set(id, [a, q]);
      index.before('regions', 160, 'vengeSwap', a, a[0], a[0] + 650, q);
    }
    const castDuration = () => 760;
    const switchEnds = new Map();
    const firstLaunch = new Map();
    function endedEarly([from, end, id, normal, handle, , , source]) {
      return source !== -3 && end - from < normal - 80;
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
    function replica(r, from, value, out, t, side) {
      const key = cfg(r[7]),
        model = r[2],
        owner = r[3];
      const skill = key || replicaKey(data.heroNames[owner]) || replicaKey('events_replicas');
      if (!p.layers.areas || !allowedKey(skill)) return;
      const meta = facts.replicaTag?.(r, from, t);
      out.replicas.push({
        ...value,
        model,
        owner,
        handle: r[5],
        serial: r[6],
        key,
        variant: r[9],
        from,
        ...(meta
          ? {
              meta
            }
          : {})
      });
    }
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
      if (key === vsSwap) return;
      const end = Math.max(r[0], r[1]) + hold;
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
      if (r.skill === vsWave || (r.skill === vsSwap && r.kind.startsWith('modifier_' + vsSwap))) return;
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
      const timed = timedState(r.skill, r.kind);
      if (timed) {
        if (!allowedKey(r.skill) || (!reveal && !timed.stun)) return;
        mark.label = !reveal ? '眩晕' : timed.label;
        mark.detail = timed.detail;
        if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
          mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
        const old = holder.findIndex(m => m.detail === mark.detail);
        if (old < 0) holder.push(mark);
        else if (Number(mark.remaining || 0) >= Number(holder[old].remaining || 0)) holder[old] = mark;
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
    function paintVengeSwap(ev, frame) {
      const {row: r, from, end, extra} = ev;
      const {out, t, side} = frame;
      const c = b.casts[r[2]],
        shade = vengeShadeCast(c),
        owner = shade?.[3] ?? c[2],
        target = c[3];
      // A paired arrow encodes four points, not just the currently visible
      // endpoint. Require the combined pre/post packet mask for both sides.
      if (
        !p.layers.flights ||
        !allowedKey(vsSwap, owner, c) ||
        !visible(r[8], side) ||
        !knownDuring(target, Math.max(0, from - 1), t, side) ||
        !(shade ? shadeVisible(c, side, t) : knownDuring(owner, Math.max(0, from - 1), t, side))
      )
        return;
      for (const leg of [r, extra])
        out.moves.push({
          key: vsSwap,
          actor: leg[3],
          cast: r[2],
          origin: leg.slice(4, 6),
          dest: leg.slice(6, 8),
          from,
          ended: true,
          ally: data.teams[owner] === data.teams[target],
          phase: (t - from) / (end - from)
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
        const shade = vengeShadeCast(c);
        const shadeOrigin = shade && shadeVisible(c, side, t) && worldPoint(c.slice(13, 15)) ? c.slice(13, 15) : null;
        const point =
          carrier?.point ??
          projectionPoint ??
          shadeOrigin ??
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
        if (k === vsSwap && vengeSwaps.has(extra)) aim = null;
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
      const reflected = facts.reflectedFlight?.(r);
      if (
        !p.layers.flights ||
        !(attack ? p.layers.attacks : allowedKey(reflected || k, r[3], reflected ? null : b.casts[r[6]]))
      )
        return;
      const vengeCast = b.casts[r[6]],
        vengeOwner = vengeShadeCast(vengeCast)?.[3] ?? vengeCast?.[2];
      const ourVenge =
        ((k === vsWave && r[5] === 2) || (k === vsMissile && r[5] === 1)) &&
        data.heroNames[vengeOwner] === 'vengefulspirit' &&
        same(vengeOwner, side) &&
        castKey(vengeCast) === k &&
        vengeCast[0] <= t &&
        showCast(vengeCast, side, t) &&
        (k === vsWave
          ? r[7] === vengeCast[5]
          : seenTrackingFlight(r, side, t) &&
            (r[7] === vengeCast[5] ||
              (() => {
                const pivot = vengePrimary.get(r[6]);
                return pivot?.[8] === r[7] && pivot[1] === from && slot(pivot[4]) && known(pivot[4], from, side);
              })()));
      const ownTracked =
        side !== 'all' &&
        r[5] === 1 &&
        ((k === vsMissile && ourVenge) || (reflected && same(r[3], side) && seenTrackingFlight(r, side, t)));
      if (side !== 'all' && !ourVenge && !ownTracked) return;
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
        vengeSwap: paintVengeSwap,
        cast: paintCast,
        channels: paintChannels,
        interrupted: paintInterrupted,
        flights: paintFlights,
        hits: paintHits,
        moves: paintMoves,
        regions: paintRegions,
        impact: paintImpact
      },
      missed: {
        channels: acceptChannel
      },
      replica
    };
  }
  return {
    defaultSkill,
    defaultState,
    stateCategory,
    timedState,
    open
  };
});
