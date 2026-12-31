register(
  'antimage',
  {
    outputs: [
      [54, 'shields', 'map'],
      [55, 'reflections', 'list']
    ]
  },
  ({validKey, finite}) => {
    const laguna = 'lina_laguna_blade';
    const amBlink = 'antimage_blink';
    const counter = 'antimage_counterspell';
    const manaVoid = 'antimage_mana_void';
    const walk = 'faceless_void_time_walk';
    const reverse = 'faceless_void_time_walk_reverse';
    const ball = 'storm_spirit_ball_lightning';
    const recommended = new Set(['antimage_blink', 'antimage_counterspell', 'antimage_mana_void']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_antimage_counterspell') return 'buff';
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
      data,
      b,
      castKey,
      stolen,
      Intervals,
      rows,
      cfg,
      statuses,
      millis,
      p,
      allowedKey,
      visible,
      known,
      frames,
      same,
      showCast,
      replicaKey,
      facts,
      enhanced,
      index,
      stateAllowed,
      hero,
      allowed,
      sourceKnown,
      priority,
      worldPoint,
      own,
      decode,
      last,
      sample,
      bearer
    }) {
      const faceless = j => slot(j) && Replay.key(data.heroNames[j]) === 'faceless_void';
      // Treat overlapping out/return/next-out arrows as one passage. A new
      // observed movement supersedes an older arrow only at its own start.
      const walks = new Map(),
        untilNextWalk = new WeakMap();
      const seen = new Set();
      for (const r of b?.moves || []) {
        const k = castKey(b.casts[r[2]]);
        if (k === ball) {
          const c = b.casts[r[2]];
          if (
            !(Replay.key(data.heroNames[c?.[2]]) === 'storm_spirit' || stolen(c)) ||
            r[3] !== c[2] ||
            r[0] < c[0] ||
            r[0] >= r[1] ||
            seen.has(r[2])
          )
            continue;
          seen.add(r[2]);
        } else if (k !== amBlink && (!faceless(r[3]) || (k !== walk && k !== reverse))) continue;
        if (!walks.has(r[3])) walks.set(r[3], []);
        walks.get(r[3]).push(r);
      }
      for (const records of walks.values()) {
        records.sort((a, b) => a[0] - b[0] || a[2] - b[2]);
        for (let i = 1; i < records.length; i++) untilNextWalk.set(records[i - 1], records[i][0]);
      }
      // Only an actual trigger (bit 8) can reverse a spell. Match the
      // reversed recipient, not a nearby incoming cast. A projectile can
      // arrive much later, or an extra multicast can have no new cast log.
      const returns = new Map(),
        returnFlights = new Map(),
        returnHits = new Map(),
        voidPackets = new Set();
      const am = data.heroNames.indexOf('antimage');
      if (am >= 0 && b) {
        const triggers = new Intervals(),
          impacts = new Intervals();
        for (const c of rows.casts) {
          if (castKey(c) === manaVoid) voidPackets.add(c[8]);
          if (c[2] !== am || castKey(c) !== counter || !(c[10] & 256) || !slot(c[3]) || c[10] & (32 | 128)) continue;
          triggers.add('trigger', c, c[0], c[0] + 71);
          returns.set(c, {
            keys: new Set(),
            flight: null
          });
        }
        const trigger = (at, target) => {
          const match = triggers.at(at).filter(v => v.row[3] === target);
          return match.length === 1 ? match[0].row : null;
        };
        for (const f of b.flights) {
          if (f[3] !== am || f[5] !== 1 || f[6] !== -1) continue;
          const c = trigger(f[0], f[4]);
          if (!c || c[5] !== f[7] || c[7] !== f[8]) continue;
          const info = returns.get(c);
          info.keys.add(cfg(f[2]));
          info.flight = f;
          returnFlights.set(f, c);
          impacts.add('arrival', f, Math.max(f[0], f[1] - 180), f[1] + 71);
        }
        for (const list of statuses)
          for (const m of list) {
            if (m.actor !== 'antimage' || !m.skill || m.skill.startsWith('antimage_')) continue;
            const c = trigger(millis(m.from), m.target);
            if (c && millis(m.from) === c[0]) returns.get(c).keys.add(m.skill);
          }
        for (const h of b.hits) {
          const k = cfg(h[1]);
          if (h[2] !== am || !slot(h[3]) || k.startsWith('antimage_') || h[12] & (32 | 128)) continue;
          const c = trigger(h[0], h[3]);
          if (c && h[7] === c[8] && h[8] === c[7]) {
            returns.get(c).keys.add(k);
            returnHits.set(h, c);
          } else {
            const f = impacts.at(h[0]).find(e => e.row[2] === h[1] && e.row[8] === h[8]);
            if (f) returnHits.set(h, returnFlights.get(f.row));
          }
        }
      }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source]) {
        return source !== -3 && end - from < normal - 80;
      }
      function reflectedHit(r, k, side, t, from, end, hits) {
        if (!returnHits.has(r)) return;
        if (
          !p.layers.areas ||
          !allowedKey(counter) ||
          !slot(r[3]) ||
          r[9] <= 0 ||
          r[12] & (32 | 128) ||
          !visible(r[4], side) ||
          !known(r[2], from, side) ||
          !known(r[2], t, side) ||
          !known(r[3], from, side) ||
          !known(r[3], t, side) ||
          hits.some(h => h.key === k && h.actor === r[2] && h.target === r[3] && h.at === from)
        )
          return null;
        return {
          key: k,
          actor: r[2],
          target: r[3],
          at: from,
          point: r.slice(5, 7),
          amount: r[9],
          countered: true,
          phase: (t - from) / (end - from)
        };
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
        if (key === amBlink) hold = 600;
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
        if (r.kind === 'modifier_' + counter && r.skill === counter) {
          if (
            kind === 'state' &&
            p.layers.states &&
            allowedKey(counter) &&
            allowed(p, 'state', r.kind, r.flags) &&
            stateAllowed(r, side, t)
          ) {
            const since = millis(r.from),
              until = finite(r.expectedEnd) ? millis(r.expectedEnd) : since + 1300;
            if ((out.shields.get(r.target)?.since ?? -1) <= since)
              out.shields.set(r.target, {
                since,
                remaining: Math.max(0, until - t)
              });
          }
          return;
        }
        if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
        if (kind === 'purge') {
          if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
          return;
        }
        const reveal = sourceKnown(r, side, t);
        if (reveal && r.skill === manaVoid && !allowedKey(manaVoid)) return;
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
          if (k === amBlink) return;
          if (k === counter && actor === am) {
            const info = returns.get(c);
            if (info && t - from < 430 && (p.layers.states || p.layers.flights)) {
              const visiblePair = visible(c[4], side) && known(target, from, side) && known(target, t, side);
              const spell =
                visiblePair && p.layers.flights && info.keys.size === 1 && (!info.flight || t >= info.flight[0])
                  ? [...info.keys][0]
                  : null;
              const aim =
                spell && spell !== laguna && !info.flight && worldPoint(c.slice(17, 19)) && worldPoint(c.slice(13, 15));
              out.reflections.push({
                actor,
                at: from,
                cast: extra,
                spell,
                flash: p.layers.states,
                target: aim ? target : null,
                origin: aim ? c.slice(13, 15) : null,
                aim: aim ? c.slice(17, 19) : null
              });
            }
            return;
          }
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
        if (k === manaVoid) {
          if (
            !p.layers.areas ||
            !allowedKey(k) ||
            !slot(r[3]) ||
            r[9] <= 0 ||
            r[12] & (32 | 128) ||
            !voidPackets.has(r[7]) ||
            !visible(r[4], side) ||
            !known(r[2], from, side) ||
            !known(r[2], t, side) ||
            !known(r[3], from, side) ||
            !known(r[3], t, side) ||
            out.hits.some(h => h.key === k && h.actor === r[2] && h.target === r[3] && h.at === from)
          )
            return;
          out.hits.push({
            key: k,
            actor: r[2],
            target: r[3],
            at: from,
            point: r.slice(5, 7),
            amount: r[9],
            countered: false,
            phase: (t - from) / (end - from)
          });
          return;
        }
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
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (k === amBlink && !p.layers.flights) return;
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          if (!known(r[3], from, side) || !known(r[3], t, side)) return;
          if (side !== 'all') {
            if (!same(r[3], side) || !same(actor, side)) return;
          }
          const dest = k !== amBlink && t < r[1] ? hero(r[3], t, side) : r.slice(6, 8);
          if (dest)
            out.moves.push({
              key: k,
              ...(k === amBlink
                ? {
                    phase: (t - from) / (end - from)
                  }
                : {}),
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
        const actor = c[2],
          target = c[3];
        if (k === manaVoid) {
          if (
            p.layers.areas &&
            (r[9] & 2056) === 2056 &&
            worldPoint(r.slice(4, 6)) &&
            r[6] >= 400 &&
            r[6] <= 1200 &&
            (side === 'all' || (visible(r[8], side) && known(target, from, side) && known(target, t, side)))
          )
            out.areas.push({
              key: k,
              actor,
              cast: r[2],
              owner: r[3],
              point: r.slice(4, 6),
              radius: r[6],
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
        },
        replica,
        queries: {
          reflectedFlight: r => (returnFlights.has(r) ? counter : null),
          reflectedHit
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
