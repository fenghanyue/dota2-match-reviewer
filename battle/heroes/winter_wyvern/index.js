register(
  'winter_wyvern',
  {
    outputs: [
      [75, 'iceRings', 'list'],
      [76, 'curseLines', 'list']
    ]
  },
  ({finite, validKey}) => {
    const wyvern = 'winter_wyvern_';
    const burn = wyvern + 'arctic_burn';
    const ice = wyvern + 'cold_embrace';
    const curse = wyvern + 'winters_curse';
    const splinter = wyvern + 'splinter_blast';
    const forced = 'modifier_' + curse;
    const frozen = forced + '_aura';
    const recommended = new Set([
      'winter_wyvern_arctic_burn',
      'winter_wyvern_cold_embrace',
      'winter_wyvern_splinter_blast',
      'winter_wyvern_winters_curse'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_winter_wyvern_arctic_burn_flight', 'modifier_winter_wyvern_cold_embrace'].includes(k))
        return 'buff';
      if (['modifier_winter_wyvern_winters_curse', 'modifier_winter_wyvern_winters_curse_aura'].includes(k))
        return 'control';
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
    const statusClocks = new Map([
      ['modifier_winter_wyvern_arctic_burn_flight', ['winter_wyvern_arctic_burn', '飞行', 'buff']],
      ['modifier_winter_wyvern_cold_embrace', ['winter_wyvern_cold_embrace', '物免', 'buff']]
    ]);
    function open({
      rows,
      castKey,
      slot,
      cfg,
      statuses,
      data,
      millis,
      index,
      b,
      worldPoint,
      visible,
      known,
      frames,
      same,
      allowedKey,
      showCast,
      enhanced,
      allowed,
      p,
      hero,
      own,
      creeps,
      decode,
      last,
      sample,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      bearer
    }) {
      // The aura's own serial survives a duration update. Its nearby victims
      // carry the primary handle, not a cast target of their own.
      const winterCasts = [],
        winterRows = [],
        winterStates = new Set();
      for (const c of rows.casts) if (castKey(c) === curse && slot(c[3])) winterCasts.push(c);
      for (const r of rows.links) {
        const kind = cfg(r[2]);
        if (
          cfg(r[8]) !== curse ||
          (kind !== forced && kind !== frozen) ||
          !slot(r[1]) ||
          !slot(r[3]) ||
          ![r[6], r[7], r[11]].every(h => Number.isInteger(h) && h > 0 && h < 16777215)
        )
          continue;
        const primary = kind === frozen;
        const c = winterCasts.findLast(
          c =>
            c[5] === r[7] &&
            c[6] === r[11] &&
            c[2] === r[3] &&
            c[7] === (primary ? r[6] : r[4]) &&
            (primary ? c[3] === r[1] : c[3] !== r[1]) &&
            c[0] <= r[0] + 70 &&
            r[0] - c[0] < 6500
        );
        if (!c) continue;
        const state = statuses[r[1]]?.find(
          s =>
            s.kind === kind &&
            s.skill === curse &&
            Replay.key(s.actor) === Replay.key(data.heroNames[r[3]]) &&
            Math.abs(millis(s.from) - (primary ? c[0] : r[0])) <= 70
        );
        const start = Math.max(c[0], r[0], state ? millis(state.from) : 0);
        let stop = r[9] < 0 ? millis(data.duration) + 1 : r[9];
        if (finite(state?.removed) && Math.abs(millis(state.removed) - stop) <= 70) stop = millis(state.removed);
        if (stop <= start) continue;
        winterRows.push({
          r,
          start,
          stop,
          primary,
          c,
          state
        });
        if (state) winterStates.add(state);
      }
      for (const q of winterRows) index.before('statuses', 70, 'winter', q, q.start, q.stop);
      // Only group projectile handles bound to the same cast. A shard's
      // native source is a location. It is never the caster's current pin.
      const balls = new Map(),
        shards = new Map(),
        iceHits = new Map();
      for (const h of rows.hits)
        if (cfg(h[1]) === splinter && h[2] !== h[3] && slot(h[3]) && h[9] > 0 && !(h[12] & (32 | 128))) {
          const id = h[2] + ':' + h[8];
          if (!iceHits.has(id)) iceHits.set(id, []);
          iceHits.get(id).push(h);
        }
      for (const r of rows.flights)
        if (cfg(r[2]) === splinter && r[5] === 1) {
          const c = b.casts[r[6]];
          if (!c || c[1] !== r[2] || r[3] !== c[2] || !worldPoint(r.slice(10, 12)) || !r[8]) continue;
          // A queued second click can name a different creep before the first
          // cast finishes. The native launch still names the actual unit.
          if (
            r[7] === c[5] &&
            r[16] === c[6] &&
            Math.abs(r[0] - c[0]) <= 100 &&
            (!c[7] || r[8] === c[7] || (c[3] === -1 && r[4] === -1))
          )
            balls.set(r[6], r);
          else if (!r[7] && !r[16]) {
            if (!shards.has(r[6])) shards.set(r[6], []);
            shards.get(r[6]).push(r);
          }
        }
      for (const [id, ball] of balls) {
        const group = (shards.get(id) || []).filter(f => f[0] >= ball[0] && f[0] - ball[0] <= 1800 && f[8] !== ball[8]);
        const split = group[0],
          point = split?.slice(10, 12);
        const grouped = split && group.every(f => f[0] === split[0] && f[10] === point[0] && f[11] === point[1]);
        const stop = grouped ? split[0] : ball[1];
        if (stop > ball[0])
          index.before('regions', 210, 'snow', ball, ball[0], stop, {
            ball,
            point: grouped ? point : null
          });
        if (!grouped) continue;
        index.before('regions', 210, 'burst', ball, stop, stop + 300, {
          ball,
          point
        });
        for (const f of group)
          if (slot(f[4])) {
            const hit = iceHits
              .get(f[3] + ':' + f[8])
              ?.find(h => h[3] === f[4] && h[0] >= stop && Math.abs(h[0] - f[1]) <= 200);
            const end = hit && f[15] !== 2 && f[15] !== 3 ? hit[0] : f[1];
            if (end > stop)
              index.before('regions', 210, 'snow', f, stop, end, {
                ball
              });
          }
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
          index.add('impact', r, r[0], r[0] + 275);
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onFlights(r) {
        if (cfg(r[2]) === splinter) return;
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
      function onChannels(r) {
        const end = r[1];
        index.add('channels', r, r[0], end);
        if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
          if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      const affected = Symbol('curse recipients');
      function paintWinter(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const {c, primary, r: link, state} = r,
          target = link[1],
          key = primary ? frozen : forced;
        if (
          !allowedKey(curse) ||
          !allowed(p, 'state', key) ||
          !hero(target, t, side) ||
          (!own(target, side) && (!visible(link[12] ?? state?.mask, side) || !known(target, from, side)))
        )
          return;
        const {primaries, attackers} = frame[affected] ??= {primaries: new Map(), attackers: []};
        index.request(frame, 'finish');
        if (primary) {
          primaries.set(c, target);
          if (p.layers.areas)
            out.iceRings.push({
              key: curse,
              target,
              point: hero(target, t, side),
              radius: link[13] >= 525 && link[13] <= 2000 ? link[13] : 525
            });
        } else
          attackers.push({
            c,
            target
          });
        if (p.layers.states)
          out.skillTimers.set(target + ':' + key, {
            key: curse,
            target,
            from,
            caption: true,
            label: primary ? '冰冻' : '强攻',
            remaining: primary && link[10] > 0 ? Math.max(1, c[0] + link[10] - t) : 0
          });
      }
      function paintSnow(ev, frame) {
        const {kind, row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const {ball, point} = extra,
          c = b.casts[ball[6]],
          first = r === ball,
          actor = c[2],
          target = r[4];
        if (!allowedKey(splinter) || !p.layers.flights || !own(actor, side) || !showCast(c, side, t)) return;
        const moving = first && kind === 'snow',
          atPivot = moving ? t : from;
        let current;
        if (side !== 'all') {
          if (slot(ball[4])) {
            if (!seenTrackingFlight(ball, side, Math.min(atPivot, ball[1] - 1))) return;
            current = hero(ball[4], atPivot, side);
          } else {
            const u = creeps?.(atPivot, p.layers, null, [ball[0], 0, 0, ball[8]])?.[0];
            if (u) current = [u.x, u.y];
          }
          if (!current || (!first && (!seenTrackingFlight(r, side, Math.min(t, r[1] - 1)) || !known(target, t, side))))
            return;
        }
        if (kind === 'burst') {
          if (p.layers.areas)
            out.iceRings.push({
              key: splinter,
              actor,
              cast: ball[6],
              handle: ball[9],
              point,
              phase: (t - from) / (end - from),
              radius: ball[17] >= 500 && ball[17] <= 2000 ? ball[17] : 500
            });
          return;
        }
        if (!trackCache.has(r)) trackCache.set(r, decode(r[13]));
        const path = trackCache.get(r),
          origin = r.slice(10, 12);
        const follow = when => {
          const progress = (when - from) / (end - from);
          // In team views aim only at the currently observed pivot. Observer
          // paths retain their native curvature and meet the actual split.
          if (first && current) return origin.map((x, i) => x + (current[i] - x) * progress);
          const at = from + progress * (r[1] - from),
            i = last(path, at, 4);
          if (first && point) {
            const pos = sample(path, at),
              lastPoint = sample(path, r[1]);
            if (pos && lastPoint) return pos.map((x, i) => x + (point[i] - lastPoint[i]) * progress);
          }
          if (side !== 'all' && i >= 0 && i + 4 < path.length && slot(target) && !known(target, path[i + 4], side))
            return path.slice(i + 1, i + 3);
          return sample(path, at);
        };
        const head = path && follow(t),
          tail = path && follow(Math.max(from, t - 150));
        if (head && tail)
          out.flights.push({
            key: splinter,
            actor,
            target,
            from,
            origin,
            head,
            tail,
            cast: r[6],
            handle: r[9],
            targetHandle: slot(target) ? 0 : r[8],
            shard: !first,
            attack: false
          });
      }
      function paintToggle(ev, frame) {
        const {row: r, extra} = ev;
        const {out, t, side, items} = frame;
        if (r.skill === burn) return;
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
        if (kind === 'state' && r.skill === splinter) {
          if (
            r.kind === 'modifier_stunned' &&
            p.layers.states &&
            allowedKey(splinter) &&
            allowed(p, 'state', r.kind, r.flags) &&
            stateAllowed(r, side, t) &&
            (own(r.target, side) || sourceKnown(r, side, t))
          )
            out.skillTimers.set(r.target + ':' + splinter, {
              key: splinter,
              label: '眩晕',
              caption: true,
              target: r.target,
              from,
              remaining: finite(r.expectedEnd) ? Math.max(1, millis(r.expectedEnd) - t) : 0
            });
          return;
        }
        if (
          kind === 'state' &&
          (winterStates.has(r) ||
            (r.skill === burn && r.kind !== 'modifier_' + burn + '_flight') ||
            (r.skill === ice && r.kind !== 'modifier_' + ice))
        )
          return;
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
        if (k === ice || k === burn || k === curse || (k === splinter && balls.has(extra))) return;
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
        if (
          k === ice ||
          k === burn ||
          k === curse ||
          (k === splinter &&
            (!p.layers.flights ||
              r[2] === r[3] ||
              !slot(r[3]) ||
              r[9] <= 0 ||
              r[12] & (32 | 128) ||
              out.hits.some(h => h.key === k && h.target === r[3] && h.at === from)))
        )
          return;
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
      function finish(frame) {
        const {primaries, attackers} = frame[affected];
        const {out, t, side} = frame;
        if (p.layers.states && p.layers.flights)
          for (const {c, target} of attackers) {
            const primary = primaries.get(c);
            if (primary !== undefined)
              out.curseLines.push({
                source: target,
                target: primary,
                origin: hero(target, t, side),
                dest: hero(primary, t, side)
              });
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
          channels: onChannels
        },
        paint: {
          winter: paintWinter,
          snow: paintSnow,
          burst: paintSnow,
          toggle: paintToggle,
          state: paintState,
          purge: paintState,
          action: paintAction,
          cast: paintCast,
          channels: paintChannels,
          interrupted: paintInterrupted,
          flights: paintFlights,
          hits: paintHits,
          regions: paintRegions,
          impact: paintImpact
        },
        finish,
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
