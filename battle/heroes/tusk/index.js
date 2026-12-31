register(
  'tusk',
  {
    staticEffects: [
      [70, 'modifier_tusk_walrus_punch_air_time', ['击飞', 'tusk_walrus_punch', false]],
      [70, 'modifier_tusk_walrus_kick_air_time', ['飞踢', 'tusk_walrus_kick', false]]
    ],
    outputs: [
      [42, 'snowballs', 'list'],
      [43, 'tuskCreeps', 'list']
    ]
  },
  ({finite, validKey}) => {
    const snow = 'tusk_snowball';
    const launchSnow = 'tusk_launch_snowball';
    const roll = 'modifier_' + snow + '_movement';
    const rider = roll + '_friendly';
    const snowTarget = 'modifier_' + snow + '_target';
    const iceShards = 'tusk_ice_shards';
    const walrusPunch = 'tusk_walrus_punch';
    const kick = 'tusk_walrus_kick';
    const buddies = 'tusk_drinking_buddies';
    const recommended = new Set([
      'tusk_drinking_buddies',
      'tusk_ice_shards',
      'tusk_snowball',
      'tusk_walrus_kick',
      'tusk_walrus_punch'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_tusk_walrus_punch_air_time', 'modifier_tusk_walrus_kick_air_time'].includes(k)) return 'stun';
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
    const hideButton = (k, c, hasEvidence) => k === launchSnow && hasEvidence(c);
    function open({
      millis,
      data,
      statuses,
      cfg,
      rows,
      slot,
      b,
      castKey,
      index,
      policy,
      worldPoint,
      paths,
      same,
      sample,
      last,
      visible,
      known,
      frames,
      allowedKey,
      showCast,
      enhanced,
      p,
      hero,
      own,
      alive,
      rowAt,
      allowed,
      creeps,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      decode,
      bearer
    }) {
      // The launcher button is optional. Only a movement serial on the caster
      // creates a ball, and only a friendly serial on that same cast adds a rider.
      const snowCasts = new Map(),
        snowLaunches = new Set(),
        tuskStates = new WeakSet(),
        tuskMotions = new Map();
      const exactTusk = (r, c) => c && r[8] === c[1] && r[3] === c[2] && c[5] === r[7] && c[6] === r[11];
      const tuskInterval = r => {
        const from = r[0],
          end = r[9] < 0 ? Math.min(from + r[10], millis(data.duration) + 1) : r[9];
        // Combat time and the entity packet can be one tick apart. Keep
        // each hero's own log boundary when the same serial is corroborated.
        const state = statuses[r[1]]?.find(
          s =>
            s.kind === cfg(r[2]) &&
            s.skill === cfg(r[8]) &&
            Replay.key(s.actor) === Replay.key(data.heroNames[r[3]]) &&
            Math.abs(millis(s.from) - from) <= 70
        );
        if (state) tuskStates.add(state);
        return {
          from: state ? millis(state.from) : from,
          end: finite(state?.removed) && Math.abs(millis(state.removed) - end) <= 70 ? millis(state.removed) : end
        };
      };
      const tuskLinks = rows.links.filter(
        r =>
          r.length === 14 &&
          slot(r[3]) &&
          [snow, walrusPunch, kick, buddies].includes(cfg(r[8])) &&
          r[10] > 0 &&
          r[10] <= 10000 &&
          [r[5], r[6], r[7], r[11]].every(h => Number.isInteger(h) && h > 0 && h < 16777215)
      );
      const snowStarts = [];
      for (const r of tuskLinks) {
        const mod = cfg(r[2]),
          key = cfg(r[8]),
          {from, end} = tuskInterval(r);
        if (end <= from) continue;
        if (key === snow && mod === roll && r[6] === r[7] && r[1] === r[3]) {
          const cast = rows.castEntries.find(([, c]) => exactTusk(r, c) && Math.abs(c[0] - r[0]) <= 150)?.[0] ?? -1;
          if (cast < 0) continue;
          const c = b.casts[cast],
            start = Math.max(c[0], from);
          const button = rows.casts.find(
            a => castKey(a) === launchSnow && a[5] === r[7] && a[0] >= start && a[0] <= end
          );
          if (button) snowLaunches.add(button);
          const launched = button?.[0] ?? (r[13] >= start && r[13] <= end ? r[13] : null);
          const ball = {
            cast,
            c,
            actor: r[3],
            mask: r[12],
            from: start,
            end,
            launched,
            riders: [],
            victim: null
          };
          snowCasts.set(cast, ball);
        } else if (key === snow && (mod === rider || mod === snowTarget))
          snowStarts.push({
            r,
            mod,
            from,
            end
          });
        else if (
          ((key === walrusPunch || key === kick) && mod === 'modifier_' + key + '_air_time') ||
          (key === snow && mod === 'modifier_stunned')
        ) {
          if (slot(r[1]) && r[1] === r[3]) continue;
          index.before('regions', 70, 'tuskControl', r, from, end, key);
          if (key === kick)
            tuskMotions.set(r[5], {
              r,
              from,
              end
            });
        } else if (key === buddies && mod === 'modifier_' + buddies + '_pull')
          tuskMotions.set(r[5], {
            r,
            from,
            end
          });
      }
      for (const {r, mod, from, end} of snowStarts) {
        const ball = snowCasts.get(r[13]);
        if (!ball || !exactTusk(r, ball.c) || r[6] === r[7] || from >= ball.end || end <= ball.from) continue;
        const copy = r[1] === -1,
          target = copy ? data.heroNames.indexOf('meepo') : r[1];
        const seat = {
          from: Math.max(ball.from, from),
          end: Math.min(ball.end, end),
          target,
          copy,
          handle: r[6],
          mask: r[12]
        };
        if (mod === snowTarget) {
          if (!copy && slot(target) && ball.c[7] === r[6] && ball.c[3] === target) ball.victim = seat;
        } else if (slot(target) && data.teams[target] === data.teams[ball.actor]) {
          // The passenger's release can be logged one tick after the ball
          // breaks. Keep their seat for that tick without extending the roll.
          if (end > ball.end && end - ball.end <= 70) seat.end = end;
          ball.riders.push(seat);
          if (!copy) {
            policy.exclude(target, seat.from, seat.end);
          }
        }
      }
      for (const ball of snowCasts.values())
        index.before('regions', 70, 'snowball', ball, ball.from, Math.max(ball.end, ...ball.riders.map(m => m.end)));
      const twinPulls = new Map();
      for (const r of rows.moves) {
        const c = b.casts[r[2]],
          key = castKey(c);
        if (key !== kick && key !== buddies) continue;
        const m = tuskMotions.get(r[11]);
        if (
          !m ||
          !exactTusk(m.r, c) ||
          m.r[13] !== r[2] ||
          m.r[6] !== r[9] ||
          m.r[1] !== r[3] ||
          !worldPoint(r.slice(4, 6)) ||
          !worldPoint(r.slice(6, 8)) ||
          Math.abs(m.end - r[1]) > 70 ||
          Math.abs(m.from - r[0]) > 70
        )
          continue;
        const start = Math.max(c[0], m.from),
          row = [start, m.end, ...r.slice(2)];
        if (m.end <= start) continue;
        if (key === kick) {
          // The kick can kill a creep on contact. Keep its air-time trace
          // independent of the public creep layer's live health and position.
          if (r[3] === -1) {
            const trace = rows.regions.find(
              z =>
                z[2] === r[2] &&
                z[3] === r[9] &&
                z[15] === r[11] &&
                z[0] === r[0] &&
                z[1] === r[1] &&
                z[9] === 9 &&
                z[13] === 3 &&
                z[11].length
            );
            const life = trace && data.creeps?.tracks?.find(a => a[0] === r[9] && a[5] <= r[0] && a[4] >= r[0] - 70);
            if (life)
              m.trace = {
                path: trace[11],
                layer: life[2] < 4 ? 'lanes' : 'neutrals'
              };
          }
          index.before('regions', 70, 'tuskMove', row, start, m.end + 360, m.r);
        } else if (slot(r[3]) && data.teams[r[3]] === data.teams[c[2]]) {
          if (!twinPulls.has(r[2])) twinPulls.set(r[2], []);
          twinPulls.get(r[2]).push({
            row,
            link: m.r
          });
        }
      }
      for (const [id, pair] of twinPulls) {
        const c = b.casts[id];
        if (
          pair.length !== 2 ||
          !pair.some(x => x.row[9] === c[5]) ||
          !pair.some(x => x.row[9] === c[7]) ||
          c[5] === c[7]
        )
          continue;
        for (const {row, link} of pair) index.before('regions', 70, 'tuskMove', row, row[0], row[1] + 360, link);
      }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source]) {
        return source !== -3 && end - from < normal - 80;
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
        if (castKey(b.casts[r[2]]) === kick) return;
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
        if (key === kick || key === buddies) return;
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
      function paintSnowball(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const {actor, c, cast, launched, victim} = r,
          rolling = launched != null && launched <= t;
        if (
          !allowedKey(snow) ||
          !p.layers.flights ||
          !showCast(c, side, t) ||
          !hero(actor, t, side) ||
          (!own(actor, side) && !visible(r.mask, side))
        )
          return;
        const active = m => m && m.from <= t && t < m.end;
        const passengers = [
          {
            target: actor,
            handle: c[5]
          }
        ];
        for (const m of r.riders) {
          if (!active(m) || passengers.some(v => v.handle === m.handle) || (!m.copy && !alive(m.target, t))) continue;
          if (
            !own(m.target, side) &&
            (m.copy ||
              !visible(m.mask, side) ||
              !Replay.visible(rowAt(m.target, m.from), side) ||
              !Replay.visible(rowAt(m.target, t), side))
          )
            continue;
          passengers.push({
            target: m.target,
            handle: m.handle,
            copy: m.copy
          });
        }
        const target =
          active(victim) &&
          known(victim.target, victim.from, side) &&
          (own(victim.target, side) || visible(victim.mask, side)) &&
          hero(victim.target, t, side)
            ? victim.target
            : null;
        out.snowballs.push({
          key: snow,
          actor,
          cast,
          passengers,
          rolling,
          breaking: t >= r.end,
          target,
          point: hero(actor, t, side),
          remaining: Math.max(0, 3000 - (t - (rolling ? launched : from))),
          trails: rolling ? windTrails(actor, Math.max(launched, t - 450), t, side) : []
        });
      }
      function paintTuskControl(ev, frame) {
        const {row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const key = extra,
          actor = r[3],
          target = r[1],
          mod = cfg(r[2]);
        if (
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', mod) ||
          (!own(actor, side) && (!visible(r[12], side) || !known(actor, from, side) || !known(actor, t, side)))
        )
          return;
        const label = key === kick ? '飞踢' : key === walrusPunch ? '击飞' : '撞晕',
          remaining = Math.max(0, r[10] - (t - from));
        if (slot(target)) {
          if (!hero(target, t, side) || (!own(target, side) && (!visible(r[12], side) || !known(target, from, side))))
            return;
          out.skillTimers.set(target + ':' + key, {
            key,
            target,
            from,
            label,
            caption: true,
            remaining
          });
        } else if (
          creeps &&
          (side === 'all' || (visible(r[12], side) && own(actor, side))) &&
          creeps(t, p.layers, null, [from, end, 0, r[6]]).length
        )
          out.tuskCreeps.push({
            key,
            handle: r[6],
            label,
            remaining
          });
      }
      function paintTuskMove(ev, frame) {
        const {row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          key = castKey(c),
          actor = r[3],
          ended = t >= r[1];
        if (!allowedKey(key) || !showCast(c, side, t)) return;
        const unit = slot(actor)
          ? hero(actor, t, side)
          : creeps?.(Math.min(t, r[1] - 1), p.layers, null, [from, end, 0, r[9]])[0];
        const trace = !unit && side === 'all' && tuskMotions.get(r[11])?.trace;
        if (!unit && (!trace || !p.layers[trace.layer])) return;
        if (
          side !== 'all' &&
          (!slot(actor) ||
            !visible(extra[12], side) ||
            !known(actor, from, side) ||
            !known(actor, extra[0], side) ||
            (ended && (!visible(r[8], side) || !known(actor, r[1], side) || !known(actor, extra[9], side))))
        )
          return;
        const sample = trace ? last(trace.path, t, 4) : -1;
        const dest = ended
          ? r.slice(6, 8)
          : slot(actor)
            ? unit
            : unit
              ? [unit.x, unit.y]
              : sample < 0
                ? r.slice(4, 6)
                : trace.path.slice(sample + 1, sample + 3);
        if (p.layers.flights)
          out.moves.push({
            key,
            actor,
            cast: r[2],
            origin: r.slice(4, 6),
            dest,
            ended,
            handle: r[9],
            ...(trace && !ended
              ? {
                  airborne: true,
                  remaining: Math.max(0, extra[10] - (t - from))
                }
              : {})
          });
        if (ended && key === kick && p.layers.areas && r[10] > 0 && r[10] <= 1000)
          out.areas.push({
            key,
            actor: c[2],
            cast: r[2],
            owner: r[9],
            point: dest,
            radius: r[10],
            impact: true,
            from: r[1],
            phase: (t - r[1]) / 360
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
        if (kind === 'state' && tuskStates.has(r)) return;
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
        if (snowLaunches.has(c) || (k === snow && snowCasts.has(extra))) return;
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
        if (k === snow && snowCasts.has(r[6])) return;
        const reflected = facts.reflectedFlight?.(r);
        if (
          !p.layers.flights ||
          !(attack ? p.layers.attacks : allowedKey(reflected || k, r[3], reflected ? null : b.casts[r[6]]))
        )
          return;
        const ownTracked =
          side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
        const clockShot =
          k === iceShards &&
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
        if (
          ((k === snow || k === iceShards) && !p.layers.flights) ||
          (k === kick && !p.layers.areas) ||
          ((k === snow || k === iceShards || k === kick || k === walrusPunch) &&
            (!slot(r[3]) ||
              r[12] & (32 | 128) ||
              out.hits.some(h => h.key === k && h.actor === r[2] && h.target === r[3] && h.at === from)))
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
        if (k === iceShards) {
          if (
            !p.layers.areas ||
            !allowedKey(k) ||
            !own(c[2], side) ||
            c[0] > from + 70 ||
            r[13] !== 2 ||
            (r[9] & 10) !== 10 ||
            r[12].length !== 28 ||
            !(r[7] > 0 && r[7] <= 15000)
          )
            return;
          const stones = [];
          for (let i = 0; i < 28; i += 4)
            if (r[12][i] === from && worldPoint(r[12].slice(i + 1, i + 3))) stones.push(r[12].slice(i + 1, i + 3));
          if (stones.length === 7)
            out.areas.push({
              key: k,
              actor: c[2],
              cast: r[2],
              owner: r[15],
              point: stones[3],
              radius: 0,
              stones,
              from,
              remaining: Math.max(0, r[7] - (t - from))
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
          snowball: paintSnowball,
          tuskControl: paintTuskControl,
          tuskMove: paintTuskMove,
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
        queries: {
          buttonEvidence: c => snowLaunches.has(c)
        }
      };
    }
    return {
      defaultSkill,
      defaultState,
      stateCategory,
      hideButton,
      open
    };
  }
);
