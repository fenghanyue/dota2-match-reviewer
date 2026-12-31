register(
  'sniper',
  {
    outputs: [
      [48, 'aimBars', 'list'],
      [49, 'crosshairs', 'list'],
      [50, 'copyDisarms', 'list']
    ]
  },
  ({finite, validKey}) => {
    const shrapnel = 'sniper_shrapnel';
    const assassinate = 'sniper_assassinate';
    const grenade = 'sniper_concussive_grenade';
    const lock = 'modifier_' + assassinate;
    const grenadeSlow = 'modifier_' + grenade + '_slow';
    const knock = 'modifier_knockback';
    const recommended = new Set(['sniper_assassinate', 'sniper_concussive_grenade', 'sniper_shrapnel']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const preferredState = k => k === 'modifier_sniper_concussive_grenade_slow';
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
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
      policy,
      own,
      data,
      rows,
      cfg,
      slot,
      millis,
      statuses,
      b,
      index,
      visible,
      known,
      frames,
      same,
      allowedKey,
      castKey,
      showCast,
      enhanced,
      p,
      alive,
      hero,
      last,
      allowed,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      decode,
      sample,
      bearer
    }) {
      policy.status((s, side) => s.kind !== lock || own(data.heroNames.indexOf(Replay.key(s.actor)), side));
      // The same target may be acquired again after a cancellation. Match
      // only the flight emitted within this serial, by all three handles.
      const bullets = rows.flights.filter(f => Array.isArray(f) && f[5] === 1 && cfg(f[2]) === assassinate);
      for (const r of rows.links) {
        if (!Array.isArray(r)) continue;
        const kind = cfg(r[2]),
          skill = cfg(r[8]),
          target = r[1],
          actor = r[3];
        if (
          (skill !== assassinate && skill !== grenade) ||
          !slot(target) ||
          !slot(actor) ||
          ![r[6], r[7], r[11]].every(h => Number.isInteger(h) && h > 0 && h < 16777215)
        )
          continue;
        const end = r[9] === -1 ? millis(data.duration) + 1 : r[9];
        if (!(end > r[0])) continue;
        if (kind === lock && skill === assassinate && [500, 2000].includes(r[13])) {
          const shot = bullets.find(
            f =>
              f[3] === actor &&
              f[4] === target &&
              f[7] === r[7] &&
              f[8] === r[6] &&
              f[16] === r[11] &&
              f[0] >= r[0] &&
              f[0] < end
          );
          // Combat timestamps resolve consecutive actions in a single packet.
          const state = statuses[target]?.find(
            s =>
              s.kind === lock &&
              s.skill === assassinate &&
              data.heroNames[actor] === Replay.key(s.actor) &&
              Math.abs(millis(s.from) - r[0]) <= 70
          );
          const start = state ? millis(state.from) : r[0];
          const stop =
            finite(state?.removed) && Math.abs(millis(state.removed) - end) <= 70 ? millis(state.removed) : end;
          const cast = shot && b.casts[shot[6]],
            release =
              cast && cast[1] === r[8] && cast[6] === r[11] && cast[0] >= start && Math.abs(cast[0] - shot[0]) <= 70
                ? Math.min(cast[0], shot[0])
                : shot?.[0];
          index.before('statuses', 50, 'sight', r, start, stop, release ?? start + r[13]);
        } else if (kind === grenadeSlow && skill === grenade) {
          const c = b.casts[r[13]];
          if (
            c &&
            c[1] === r[8] &&
            c[5] === r[7] &&
            c[6] === r[11] &&
            c[2] === actor &&
            target !== actor &&
            data.teams[target] !== data.teams[actor] &&
            r[0] >= c[0] &&
            r[10] > 0
          )
            index.before('statuses', 50, 'disarmed', r, r[0], end, c);
        }
      }
      const lastRain = new Map();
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
          for (
            let i = Replay.frameIndex(frames, from / 1000) + 1;
            i < frames.length && frames[i][1] * 1000 <= limit;
            i++
          )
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
        if (castKey(b.casts[r[2]]) === assassinate && cfg(r[25]) === lock) {
          const c = b.casts[r[2]];
          if (
            c[3] === -1 &&
            c[7] === r[3] &&
            r[3] > 0 &&
            r[15] > 0 &&
            Array.isArray(r[11]) &&
            (r[9] & 9) === 9 &&
            [500, 2000].includes(r[7]) &&
            r[0] <= c[0] &&
            c[0] < r[1]
          )
            index.add('sightCopy', r, r[0], r[1], c);
          return;
        }
        if (castKey(b.casts[r[2]]) === grenade && !(r[9] & 2048)) {
          const name = cfg(r[25]);
          if (
            (name === knock || name === grenadeSlow) &&
            Array.isArray(r[11]) &&
            r[3] > 0 &&
            r[15] > 0 &&
            (r[9] & 9) === 9 &&
            r[1] > r[0]
          )
            index.add('grenadeCopy', r, r[0], r[1] + (name === knock ? 360 : 0), name);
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
        if (cfg(r[1]) === shrapnel) {
          const id = r[2] + ':' + r[8] + ':' + r[13],
            prev = lastRain.get(id);
          lastRain.set(id, r[0]);
          if (r[0] - prev <= 1100) return;
        }
        // Combat-log damage rows for Meepos all name the selected hero.
        // Each confirmed copy instead gets its own track and disarm.
        if (cfg(r[1]) === grenade && data.heroNames[r[3]] === 'meepo') return;
        index.add('hits', r, r[0], r[0] + 360);
      }
      function onMoves(r) {
        let hold = 1450;
        const c = b.casts[r[2]],
          key = castKey(c);
        if (key === grenade) hold = 360;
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
      function paintSight(ev, frame) {
        const {kind, row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const copy = kind === 'sightCopy',
          actor = copy ? extra[2] : r[3],
          target = r[1];
        if (!allowedKey(assassinate) || !p.layers.states || (!copy && !alive(target, t))) return;
        if (t < (copy ? extra[0] : extra) && known(actor, from, side) && hero(actor, t, side))
          out.aimBars.push({
            key: assassinate,
            actor,
            from,
            elapsed: t - from,
            normal: copy ? r[7] : r[13]
          });
        if (copy) {
          const track = r[11],
            i = last(track, t, 4);
          if (own(actor, side) && visible(r[8], side) && (i < 0 || visible(track[i + 3], side)))
            out.crosshairs.push({
              key: assassinate,
              actor,
              target: -1,
              handle: r[3],
              from,
              point: i < 0 ? r.slice(4, 6) : track.slice(i + 1, i + 3)
            });
          return;
        }
        if (own(actor, side) && visible(r[12], side) && known(target, from, side) && hero(target, t, side))
          out.crosshairs.push({
            key: assassinate,
            actor,
            target,
            from,
            point: hero(target, t, side)
          });
      }
      function paintDisarmed(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const target = r[1];
        if (
          allowedKey(grenade) &&
          p.layers.states &&
          allowed(p, 'state', grenadeSlow) &&
          (own(target, side) || (visible(r[12], side) && known(target, from, side))) &&
          hero(target, t, side)
        )
          out.skillTimers.set(target + ':' + grenade, {
            key: grenade,
            target,
            from,
            label: '缴械',
            caption: true,
            remaining: Math.max(1, from + r[10] - t)
          });
      }
      function paintGrenadeCopy(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          track = r[11],
          i = last(track, t, 4);
        if (
          !allowedKey(grenade) ||
          !showCast(c, side, t) ||
          !visible(r[8], side) ||
          (i >= 0 && !visible(track[i + 3], side))
        )
          return;
        const point = i < 0 ? r.slice(4, 6) : track.slice(i + 1, i + 3);
        if (extra === knock && p.layers.flights && i >= 0 && side === 'all')
          out.moves.push({
            key: grenade,
            actor: -1,
            handle: r[3],
            cast: r[2],
            origin: r.slice(4, 6),
            dest: point,
            ended: t >= r[1]
          });
        if (extra === grenadeSlow && p.layers.states && allowed(p, 'state', grenadeSlow))
          out.copyDisarms.push({
            key: grenade,
            handle: r[3],
            point,
            label: '缴械',
            remaining: Math.max(1, from + r[7] - t)
          });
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
        if (
          (kind === 'state' || kind === 'purge') &&
          (r.kind === lock || (r.skill === grenade && (r.kind === knock || r.kind === grenadeSlow)))
        )
          return;
        if (kind === 'state' && r.skill === assassinate && r.kind === 'modifier_stunned') {
          if (
            !p.layers.states ||
            !allowedKey(assassinate) ||
            !allowed(p, 'state', r.kind, r.flags) ||
            !stateAllowed(r, side, t) ||
            (!own(r.target, side) && !sourceKnown(r, side, t))
          )
            return;
          const id = r.target + ':' + assassinate,
            remaining = finite(r.expectedEnd) ? Math.max(1, millis(r.expectedEnd) - t) : 0;
          if (!out.skillTimers.has(id) || out.skillTimers.get(id).remaining < remaining)
            out.skillTimers.set(id, {
              key: assassinate,
              target: r.target,
              from,
              label: '眩晕',
              caption: true,
              remaining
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
          if (k !== assassinate && k !== grenade && t >= aimAt && actor !== target) {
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
        const ownTracked =
          side !== 'all' &&
          r[5] === 1 &&
          (reflected || k === assassinate) &&
          same(r[3], side) &&
          seenTrackingFlight(r, side, t);
        const clockShot =
          k === grenade &&
          r[5] === 2 &&
          castKey(b.casts[r[6]]) === k &&
          r[7] === b.casts[r[6]][5] &&
          r[3] === b.casts[r[6]][2] &&
          own(r[3], side) &&
          showCast(b.casts[r[6]], side, t);
        if (side !== 'all' && !clockShot && !ownTracked) return;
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
          if (clockShot) {
            entry.origin = r.slice(10, 12);
            entry.target = -1;
          }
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
        if (
          k === assassinate &&
          out.hits.some(
            h =>
              h.key === k &&
              h.actor === r[2] &&
              h.target === r[3] &&
              (h.at === from || (r[13] >= 0 && h.cast === r[13]))
          )
        )
          return;
        out.hits.push({
          key: k,
          actor: r[2],
          at: from,
          target: r[3],
          ...(k === assassinate
            ? {
                cast: r[13]
              }
            : {}),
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
          if (k === grenade && !p.layers.flights) return;
          if (side !== 'all') {
            if (k === grenade) {
              if (
                !visible(r[8], side) ||
                !showCast(c, side, from) ||
                !showCast(c, side, t) ||
                (t >= r[1] && !known(r[3], r[1], side))
              )
                return;
            } else if (!same(r[3], side) || !same(actor, side)) return;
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
              ...(k === grenade
                ? {
                    handle: r[11]
                  }
                : {}),
              ally: slot(actor) && slot(r[3]) && data.teams?.[actor] === data.teams?.[r[3]]
            });
        }
      }
      function paintRegions(ev, frame) {
        const {row: r, from, end} = ev;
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
          const armed = k === shrapnel && r[9] & 16384 && r[14] === r[22] && r[14] - from <= 70;
          if ((!replica && !p.layers.areas) || (t < r[14] && !armed)) return;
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
            ...(k === shrapnel
              ? {
                  remaining: Math.max(0, (t < r[10] ? r[10] : r[9] & 4096 ? from + r[7] : end) - t)
                }
              : {}),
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
          sight: paintSight,
          sightCopy: paintSight,
          disarmed: paintDisarmed,
          grenadeCopy: paintGrenadeCopy,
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
      open
    };
  }
);
