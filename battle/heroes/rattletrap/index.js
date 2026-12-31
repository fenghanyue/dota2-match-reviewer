register(
  'rattletrap',
  {
    outputs: [[70, 'clockStates', 'map']]
  },
  ({validKey, finite}) => {
    const cg = 'rattletrap_';
    const cgHook = cg + 'hookshot';
    const cgCogs = cg + 'power_cogs';
    const cgFlare = cg + 'rocket_flare';
    const cgJet = cg + 'jetpack';
    const cgOver = cg + 'overclocking';
    const cgBattery = cg + 'battery_assault';
    const clockMarks = new Map([
      ['modifier_' + cgJet, [cgJet, '喷气背包', 'buff']],
      ['modifier_' + cgOver, [cgOver, '超速运转', 'buff']],
      ['modifier_rattletrap_overheated', [cgOver, '过热', 'other']],
      ['modifier_' + cgBattery, [cgBattery, '弹幕冲击', 'buff']],
      ['modifier_rattletrap_cog_push', [cgCogs, '齿轮击退', 'stun']],
      ['modifier_stunned', [cgHook, '钩爪眩晕', 'stun']],
      ['modifier_' + cgFlare + '_slow', [cgFlare, '火箭减速', 'other']]
    ]);
    const recommended = new Set([
      'rattletrap_battery_assault',
      'rattletrap_hookshot',
      'rattletrap_jetpack',
      'rattletrap_overclocking',
      'rattletrap_power_cogs',
      'rattletrap_rocket_flare'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (
        [
          'modifier_rattletrap_battery_assault',
          'modifier_rattletrap_jetpack',
          'modifier_rattletrap_overclocking'
        ].includes(k)
      )
        return 'buff';
      if (k === 'modifier_rattletrap_cog_push') return 'stun';
      if (['modifier_rattletrap_overheated', 'modifier_rattletrap_rocket_flare_slow'].includes(k)) return 'other';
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
    const preferredState = k => ['modifier_rattletrap_overheated', 'modifier_rattletrap_rocket_flare_slow'].includes(k);
    const hideButton = k => k === cgJet + '_toggle' || k === cg + 'junk_mail';
    function open({
      rows,
      castKey,
      b,
      cfg,
      data,
      slot,
      index,
      visible,
      known,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      p,
      allowed,
      hero,
      own,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      decode,
      last,
      sample,
      creeps,
      bearer
    }) {
      const clockLinks = new Set(),
        latches = new Map(),
        pullEnds = new Map();
      for (const r of rows.moves) if (castKey(b.casts[r[2]]) === cgHook) pullEnds.set(r[2], r[1]);
      for (const r of rows.links) {
        const kind = cfg(r[2]),
          spec = clockMarks.get(kind),
          key = cfg(r[8]),
          actor = r[3],
          target = r[1];
        if (
          !spec ||
          spec[0] !== key ||
          data.heroNames[actor] !== 'rattletrap' ||
          !slot(target) ||
          !Number.isInteger(r[12]) ||
          ![r[6], r[7], r[11]].every(h => Number.isInteger(h) && h > 0 && h < 16777215) ||
          ((spec[2] === 'buff' || key === cgOver) && (target !== actor || r[6] !== r[7]))
        )
          continue;
        const end = r[9] === -1 ? Math.round(data.duration * 1000) + 1 : r[9];
        if (!Number.isInteger(end) || end <= r[0]) continue;
        clockLinks.add(target + ':' + kind + ':' + key);
        index.before('statuses', 120, 'clockStatus', r, r[0], end, kind);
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
        if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
        index.add('regions', r, r[0], r[1]);
        // A terminal particle proves an effect at a point; it does not
        // prolong the warning or identify any particular victim.
        if (r[9] & 2048) {
          const rk = castKey(b.casts[r[2]]);
          const latch = rk === cgHook && r[6] === 0;
          index.add('impact', r, r[0], Math.max(r[0] + 275, latch ? pullEnds.get(r[2]) || 0 : 0));
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onFlights(r) {
        index.add('flights', r, r[0], r[1]);
        if (cfg(r[2]) === cgHook && r[5] === 2) latches.set(r[6], r);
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
        if (key === cgHook || key === cgCogs) hold = 360;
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
      function paintClockStatus(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const target = r[1],
          actor = r[3],
          [key, label] = clockMarks.get(extra);
        if (
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', extra) ||
          !hero(target, t, side) ||
          (!own(target, side) && (!visible(r[12], side) || !known(target, from, side)))
        )
          return;
        const reveal = own(actor, side) || (visible(r[12], side) && known(actor, from, side) && known(actor, t, side));
        if (!reveal && target === actor) return;
        const id = target + ':' + (reveal ? key : 'control'),
          old = out.clockStates.get(id);
        if (!old || old.from <= from)
          out.clockStates.set(id, {
            key: reveal ? key : null,
            target,
            from,
            label: reveal ? label : '受控',
            remaining: Math.max(0, r[10] - (t - from)),
            hot: extra === 'modifier_rattletrap_overheated'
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
        const {kind, row: r} = ev;
        const {out, t, side} = frame;
        if (kind === 'state' && Replay.key(r.actor) === 'rattletrap' && !r.stolen) {
          const spec = clockMarks.get(r.kind);
          if (
            (r.skill === cgBattery && r.kind === 'modifier_stunned') ||
            (r.kind.startsWith('modifier_rattletrap_') && !spec) ||
            (spec &&
              r.skill === spec[0] &&
              (clockLinks.has(r.target + ':' + r.kind + ':' + r.skill) || !allowedKey(r.skill)))
          )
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
        if (k === cgJet && clockLinks.has(c[2] + ':modifier_' + cgJet + ':' + cgJet)) return;
        if ([cgJet + '_toggle', cg + 'armor_power', cg + 'junk_mail'].includes(k)) return;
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
          if (k !== cgHook && k !== cgFlare && t >= aimAt && actor !== target) {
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
          side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
        const clockShot =
          (k === cgHook || k === cgFlare) &&
          r[5] === 2 &&
          castKey(b.casts[r[6]]) === k &&
          r[7] === b.casts[r[6]][5] &&
          r[3] === b.casts[r[6]][2] &&
          own(r[3], side) &&
          showCast(b.casts[r[6]], side, t);
        if ((k === cgHook || k === cgFlare) && !clockShot) return;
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
        if (k === cgBattery || (k === cgHook && (!p.layers.areas || r[9] <= 0 || r[12] & (32 | 128)))) return;
        if (!allowedKey(k) || !visible(r[4], side) || !known(r[3], from, side) || !known(r[3], t, side)) return;
        if (side !== 'all' && (!known(r[2], from, side) || !known(r[2], t, side))) return;
        if (k === cgHook) {
          if (!slot(r[3]) && creeps && !creeps(t, p.layers, null, [from, end, 0, r[8]]).length) return;
          out.hits.push({
            key: k,
            actor: r[2],
            at: from,
            target: r[3],
            point: r.slice(5, 7),
            phase: (t - from) / (end - from),
            amount: r[9],
            handle: r[8],
            collision: !!(r[12] & (1 << 22)),
            arrival: !!(r[12] & (1 << 23))
          });
          return;
        }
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
          if ((k === cgHook || k === cgCogs) && !p.layers.flights) return;
          if (side !== 'all') {
            if (k === cgCogs) {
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
              ally: slot(actor) && slot(r[3]) && data.teams?.[actor] === data.teams?.[r[3]]
            });
        }
      }
      function paintRegions(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (k === cgFlare && (!(r[9] & 8) || !own(c[2], side))) return;
        if (k === cgCogs && !(r[9] & 16) && !(r[9] & 8)) return;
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
          if (k === cgCogs || k === cgHook) {
            const unit = !!(r[9] & 16);
            if (
              !unit &&
              (!(r[9] & 8) ||
                !p.layers.states ||
                !allowed(p, 'state', k === cgHook ? 'modifier_stunned' : 'modifier_rattletrap_cog_push'))
            )
              return;
            if (!unit && (!visible(mask, side) || !visible(r[8], side))) return;
            const copy = !unit && k === cgCogs && data.heroNames.includes(cfg(r[25]));
            if (copy ? side !== 'all' : !unit && creeps && !creeps(t, p.layers, null, r).length) return;
            const point = change < 0 ? r.slice(4, 6) : r[11].slice(change + 1, change + 3),
              wave = last(r[12], t, 4);
            if (!worldPoint(point)) return;
            const recent = change >= 0 && own(actor, side) && t - r[11][change] < 120 && p.layers.flights;
            const prev = recent ? last(r[11], t - 220, 4) : -1;
            const trail = recent ? (prev < 0 ? r.slice(4, 6) : r[11].slice(prev + 1, prev + 3)) : null;
            out.areas.push({
              key: k,
              actor,
              cast: r[2],
              owner: r[3],
              from,
              point,
              radius: 0,
              unit,
              unitKey,
              charged: wave >= 0 ? r[12][wave + 3] > 0 : null,
              enhanced: wave >= 0 && r[12][3] === 115,
              shape: r[13],
              trail,
              remaining: Math.max(0, r[7] - (t - from))
            });
            return;
          }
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
        if (k === cgHook && r[6] === 0) {
          if (!p.layers.flights || !p.layers.areas || !own(actor, side)) return;
          const row = latches.get(r[2]),
            j = row?.[4] ?? -1;
          if (!row || row[1] !== from || row[8] !== r[3] || !worldPoint(r.slice(4, 6))) return;
          const unit = cfg(r[25]),
            ally = slot(j) && data.teams[j] === data.teams[actor];
          if (slot(j) && (!known(j, from, side) || !known(j, t, side))) return;
          if (r[3] > 0 && !slot(j) && side !== 'all' && !creeps?.(t, p.layers, null, r)?.length) return;
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            from,
            owner: r[3],
            point: r.slice(4, 6),
            radius: 0,
            impact: true,
            latch: true,
            target: j,
            ally,
            unitKey: unit,
            phase: (t - from) / (end - from)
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
          clockStatus: paintClockStatus,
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
      stateCategory,
      defaultState,
      open
    };
  }
);
