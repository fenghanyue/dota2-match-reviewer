register('kunkka', {}, ({validKey, finite}) => {
  const torrent = 'kunkka_torrent';
  const xMark = 'kunkka_x_marks_the_spot';
  const ship = 'kunkka_ghostship';
  const tidal = 'kunkka_tidal_wave';
  const recommended = new Set(['kunkka_ghostship', 'kunkka_tidal_wave', 'kunkka_torrent', 'kunkka_x_marks_the_spot']);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
  function stateCategory(k, flags) {
    if (k === 'modifier_kunkka_torrent') return 'stun';
    if (k === 'modifier_kunkka_x_marks_the_spot') return 'control';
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
  const timersBySkill = new Map([
    [
      'kunkka_torrent',
      {
        kind: 'modifier_kunkka_torrent',
        label: '升空',
        stun: true
      }
    ],
    [
      'kunkka_x_marks_the_spot',
      {
        kind: 'modifier_kunkka_x_marks_the_spot',
        label: 'X 标记'
      }
    ],
    [
      'kunkka_tidal_wave',
      {
        kind: 'modifier_knockback',
        label: '卷走',
        stun: true
      }
    ]
  ]);
  function timedState(skill, kind) {
    const spec = timersBySkill.get(skill);
    return spec?.kind === kind ? spec : null;
  }
  const hideButton = k => k === 'kunkka_return';
  const statusClocks = new Map([
    ['modifier_kunkka_torrent', ['kunkka_torrent', '升空', 'stun']],
    ['modifier_kunkka_x_marks_the_spot', ['kunkka_x_marks_the_spot', '标记', 'control']]
  ]);
  function open({
    rows,
    cfg,
    b,
    slot,
    worldPoint,
    visible,
    known,
    frames,
    same,
    millis,
    allowedKey,
    castKey,
    showCast,
    enhanced,
    data,
    index,
    stateAllowed,
    hero,
    p,
    allowed,
    own,
    sourceKnown,
    priority,
    facts,
    decode,
    last,
    sample,
    bearer
  }) {
    // Both broadsides and forward cannonballs use the Ghostship skill
    // name. Filter before indexing so no display preference can revive them.
    // Older exports already have unambiguous 7.42 kinematics for the hull.
    const hulls = new Map(),
      anchors = new Map(),
      waveStarts = new Map();
    for (const f of rows.flights)
      if (cfg(f[2]) === ship && f[5] === 2 && f[4] === -1 && f[9] > 0) {
        const c = b.casts[f[6]],
          speed = Math.hypot(f[12], f[13]);
        if (
          c &&
          c[1] === f[2] &&
          c[2] === f[3] &&
          slot(c[2]) &&
          c[5] === f[7] &&
          c[5] > 0 &&
          c[5] < 16777215 &&
          c[6] > 0 &&
          c[6] < 16777215 &&
          f[1] > f[0] &&
          worldPoint(f.slice(10, 12)) &&
          Math.abs(f[16] - 2000) < 1 &&
          Math.abs(speed - 650) < 1 &&
          !f[14] &&
          !f[15]
        )
          hulls.set(f[6] + ':' + f[9], f);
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
      if (castKey(b.casts[r[2]]) === xMark) {
        const c = b.casts[r[2]];
        if (
          !slot(c[3]) ||
          !(c[7] > 0 && c[7] < 16777215) ||
          c[7] !== r[3] ||
          !(r[15] > 0) ||
          (r[9] & 11) !== 11 ||
          !worldPoint(r.slice(4, 6))
        )
          return;
        anchors.set(r[2], r);
      }
      if (castKey(b.casts[r[2]]) === ship) {
        const hull = hulls.get(r[2] + ':' + r[3]);
        if (
          !hull ||
          hull[20] & 4096 ||
          hull[1] !== r[0] ||
          (r[9] & 2062) !== 2062 ||
          !worldPoint(r.slice(4, 6)) ||
          !(r[6] >= 450 && r[6] < 2000)
        )
          return;
      }
      if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
      index.add('regions', r, r[0], r[1]);
      // A terminal particle proves an effect at a point; it does not
      // prolong the warning or identify any particular victim.
      if (r[9] & 2048) {
        index.add('impact', r, r[0], r[0] + 275);
      } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
    }
    function onFlights(r) {
      if (cfg(r[2]) === ship && hulls.get(r[6] + ':' + r[9]) !== r) return;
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
      if (key === tidal) {
        // A later blink or another motion controller can move the hero on
        // removal. Keep only displacement along this wave, never the disarm.
        const wave = rows.flights.find(
          f => f[6] === r[2] && f[5] === 2 && f[7] === c[5] && f[0] <= r[0] && r[0] <= f[1]
        );
        const push = rows.links.find(
          l =>
            l[1] === r[3] &&
            l[7] === c[5] &&
            l[11] === c[6] &&
            cfg(l[8]) === tidal &&
            cfg(l[2]) === 'modifier_knockback' &&
            Math.abs(l[0] - r[0]) <= 80 &&
            Math.abs(l[9] - r[1]) <= 80
        );
        const dx = r[6] - r[4],
          dy = r[7] - r[5];
        if (
          !wave ||
          !push ||
          r[1] <= r[0] ||
          dx * wave[12] + dy * wave[13] <= 0 ||
          Math.abs(dx * wave[13] - dy * wave[12]) > 32 * Math.hypot(wave[12], wave[13])
        )
          return;
        waveStarts.set(r, push[12]);
      }
      if (key === xMark || key === tidal) hold = 650;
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
      const {kind, row: r, from} = ev;
      const {out, t, side} = frame;
      if (kind === 'state' && r.skill === tidal && r.kind === 'modifier_knockback') {
        if (
          p.layers.states &&
          allowedKey(tidal) &&
          allowed(p, 'state', r.kind, r.flags) &&
          stateAllowed(r, side, t) &&
          (own(r.target, side) || sourceKnown(r, side, t))
        )
          out.skillTimers.set(r.target + ':' + tidal, {
            key: tidal,
            label: '卷走',
            target: r.target,
            from,
            caption: true,
            remaining: finite(r.expectedEnd) ? Math.max(0, millis(r.expectedEnd) - t) : 0
          });
        return;
      }
      if (kind === 'state' && statusClocks.has(r.kind)) {
        const [key, label] = statusClocks.get(r.kind);
        if (
          key !== r.skill ||
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', r.kind, r.flags) ||
          !stateAllowed(r, side, t) ||
          (!own(r.target, side) && !sourceKnown(r, side, t))
        )
          return;
        const remaining = finite(r.expectedEnd) ? Math.max(1, millis(r.expectedEnd) - t) : 0;
        out.skillTimers.set(r.target + ':' + r.kind, {
          key,
          label,
          target: r.target,
          from,
          remaining,
          caption: true
        });
        return;
      }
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
    function paintCast(ev, frame) {
      const {row: r, from, extra} = ev;
      const {out, t, side} = frame;
      const c = r,
        k = castKey(c);
      if (k === ship || k === tidal || k === torrent || k === 'kunkka_return') return;
      const spiritCast = facts.projectedCast?.(c, from, t, side);
      if (spiritCast === false) return;
      if (!spiritCast && !showCast(c, side, t)) return;
      if (!allowedKey(k, c[2], c)) return;
      const actor = c[2],
        target = c[3];
      const carrier = facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null;
      {
        if (k === xMark && anchors.has(extra)) return;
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
      const naval = k === ship || k === tidal;
      const launchCast = naval ? b.casts[r[6]] : null;
      if (
        naval &&
        (!launchCast ||
          launchCast[1] !== r[2] ||
          r[5] !== 2 ||
          r[4] !== -1 ||
          launchCast[2] !== r[3] ||
          launchCast[5] !== r[7] ||
          !own(r[3], side) ||
          launchCast[0] > r[0] + 70 ||
          !worldPoint(r.slice(10, 12)) ||
          !(Math.hypot(r[12], r[13]) > 0 && r[16] > 0))
      )
        return;
      const ownTracked =
        side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
      if (side !== 'all' && !naval && !ownTracked) return;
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
        if (!naval && p.layers.areas && r[18] > 0 && r[19] > 0 && r[16] > 0) {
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
        if (naval) {
          entry.stolen = !!(launchCast[10] & 1);
          entry.origin = r.slice(10, 12);
          entry.dest = [
            r[10] + (r[12] * r[16]) / Math.hypot(r[12], r[13]),
            r[11] + (r[13] * r[16]) / Math.hypot(r[12], r[13])
          ];
          if (k === tidal && p.layers.areas && r[18] === r[19] && r[18] >= 750 && r[18] < 2000) entry.width = r[18];
        }
        out.flights.push(entry);
      }
    }
    function paintHits(ev, frame) {
      const {row: r, from, end} = ev;
      const {out, t, side} = frame;
      const named = cfg(r[1]),
        k = named;
      if (k === ship || k === torrent || k === tidal || k === 'kunkka_tidebringer') return;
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
      if (k === xMark || k === tidal) {
        const target = r[3],
          ended = t >= r[1],
          anchor = anchors.get(r[2]);
        if (
          !p.layers.flights ||
          !allowedKey(k) ||
          !showCast(c, side, t) ||
          !slot(target) ||
          !known(target, from, side) ||
          !hero(target, t, side) ||
          !worldPoint(r.slice(4, 6)) ||
          !worldPoint(r.slice(6, 8)) ||
          (k === xMark &&
            (target !== c[3] ||
              r[0] !== r[1] ||
              !anchor ||
              anchor[15] !== r[9] ||
              anchor[1] !== r[0] ||
              !known(target, anchor[0], side) ||
              (!own(target, side) && !visible(anchor[8], side)))) ||
          (k === tidal && !own(target, side) && !visible(waveStarts.get(r), side)) ||
          (!own(target, side) && ended && (!visible(r[8], side) || !known(target, r[1], side)))
        )
          return;
        const button = k === xMark ? b.casts[r[10]] : null;
        const manual = castKey(button) === 'kunkka_return' && button[5] === c[5] && showCast(button, side, t);
        out.moves.push({
          key: k,
          actor: target,
          cast: r[2],
          origin: r.slice(4, 6),
          dest: ended ? r.slice(6, 8) : hero(target, t, side),
          ended,
          manual
        });
        return;
      }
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
      if (k === xMark) {
        const dest = hero(target, t, side);
        if (p.layers.areas && dest && known(target, from, side) && (own(target, side) || visible(r[8], side)))
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            target,
            point: r.slice(4, 6),
            radius: 0,
            dest: p.layers.flights ? dest : null,
            from
          });
        return;
      }
      {
        if ((!replica && !p.layers.areas) || t < r[14]) return;
        const unitKey = r[9] & 16 ? cfg(r[25]) : null;
        const change = last(r[11], t, 4);
        const mask = change < 0 ? r[8] : r[11][change + 3];
        if (side !== 'all' && !same(actor, side) && (!visible(mask, side) || !visible(r[8], side))) return;
        if (k === torrent) {
          const measured = (r[9] & 74) === 74 && r[10] > from && r[10] < r[1],
            start = measured ? r[10] : from + 1600,
            warning = t < start;
          if ((!measured && !warning) || (warning && !own(actor, side)) || !worldPoint(r.slice(4, 6))) return;
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            point: r.slice(4, 6),
            from,
            warning,
            stolen: !!(c[10] & 1),
            radius: r[6] > 0 && r[6] < 2000 ? r[6] : 0,
            remaining: warning ? start - t : 0
          });
          return;
        }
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
      if (k === ship) {
        if (p.layers.areas && own(actor, side))
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            point: r.slice(4, 6),
            radius: r[6],
            stolen: !!(c[10] & 1),
            impact: true,
            phase: (t - from) / (end - from),
            from
          });
        return;
      }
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
      hideButton,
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
      missed: {
        channels: acceptChannel
      }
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
