register(
  'dazzle',
  {
    fields: ['dazzleProjection'],
    outputs: [
      [59, 'dazzleSpirits', 'list'],
      [60, 'dazzleStates', 'map']
    ]
  },
  ({validKey, finite}) => {
    const dzPoison = 'dazzle_poison_touch';
    const dzGrave = 'dazzle_shallow_grave';
    const dzWave = 'dazzle_shadow_wave';
    const dzSpirit = 'dazzle_nothl_projection';
    const dzEnd = dzSpirit + '_end';
    const dzRealm = 'dazzle_through_the_realm';
    const dzPoisonMod = 'modifier_' + dzPoison;
    const dzGraveMod = 'modifier_' + dzGrave;
    const dzHex = 'modifier_hexxed';
    const dzHeal = 1 << 20;
    const dzTouch = 1 << 21;
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.dazzleProjection !== undefined) {
        const field = 'dazzleProjection',
          rows = raw[field];
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 8 || !r.slice(0, 7).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, actor, body, soul, phase, normal, path] = r;
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            !ref(actor, raw.life) ||
            body <= 0 ||
            body >= 16777215 ||
            soul <= 0 ||
            soul >= 16777215 ||
            body === soul ||
            phase < 0 ||
            phase > 2 ||
            normal <= 0 ||
            normal > 86500000 ||
            !track(path, 7) ||
            !path.length ||
            path[0] !== from
          )
            fail(field, i);
          for (let j = 0; j < path.length; j += 7)
            if (
              path[j] >= end ||
              !path.slice(j + 1, j + 7).every(Number.isSafeInteger) ||
              [path[j + 1], path[j + 2], path[j + 4], path[j + 5]].some(n => n <= 0 || n >= 32768) ||
              path[j + 3] < 0 ||
              path[j + 3] > 15 ||
              path[j + 6] < 0 ||
              path[j + 6] > 15
            )
              fail(field, i);
        }
      }
    }
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return BattleCatalog.recommended.has(k);
    }
    function stateCategory(k, flags) {
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (['modifier_dazzle_shallow_grave', 'dazzle_shallow_grave'].includes(k)) return 'buff';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (/shallow_grave/.test(k)) return 'buff';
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
      Intervals,
      index,
      last,
      own,
      visible,
      rows,
      castKey,
      known,
      frames,
      same,
      millis,
      enhanced,
      allowedKey,
      p,
      alive,
      stateAllowed,
      showCast,
      hero,
      allowed,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      cfg,
      decode,
      sample
    }) {
      const dazzle = j => slot(j) && Replay.key(data.heroNames[j]) === 'dazzle';
      const projectionTracks = new Map(),
        realms = new Map();
      for (const row of b?.dazzleProjection || []) {
        const [from, end, actor, body, soul, phase] = row;
        if (!dazzle(actor)) continue;
        const id = actor + ':' + soul;
        if (!projectionTracks.has(id)) projectionTracks.set(id, new Intervals());
        projectionTracks.get(id).add('dazzleProjection', row, from, end);
        index.before('statuses', 40, 'dazzleProjection', row, from, end);
        if (phase === 2) {
          if (!realms.has(actor)) realms.set(actor, new Intervals());
          realms.get(actor).add('realm', row, from - 70, end + 70);
        }
      }
      function dzSample(row, t, offset, lerp = true) {
        const path = row[7],
          i = last(path, t, 7);
        if (i < 0 || t >= row[1]) return null;
        const xy = path.slice(i + offset, i + offset + 2),
          mask = path[i + offset + 2];
        if (lerp && i + 7 < path.length && path[i + offset + 9] === mask && path[i + 7] - path[i] <= 100) {
          const next = path.slice(i + offset + 7, i + offset + 9),
            f = (t - path[i]) / (path[i + 7] - path[i]);
          if (Math.hypot(next[0] - xy[0], next[1] - xy[1]) < 180)
            return {
              point: xy.map((x, k) => x + (next[k] - x) * f),
              mask
            };
        }
        return {
          point: xy,
          mask
        };
      }
      const trackSpirit = (actor, soul, t) =>
        projectionTracks
          .get(actor + ':' + soul)
          ?.at(t)
          .find(e => e.row[5] !== 1)?.row ?? null;
      const spiritSeen = (row, t, side) => own(row[2], side) || visible(dzSample(row, t, 4, false)?.mask, side);
      const realmCasts = new Map();
      for (const c of rows.casts)
        if (castKey(c) === dzRealm && dazzle(c[2])) {
          const phase = realms
            .get(c[2])
            ?.at(c[0])
            .find(e => [e.row[3], e.row[4]].includes(c[5]));
          if (phase) {
            const old = realmCasts.get(phase.row);
            if (!old || c[0] < old[0]) realmCasts.set(phase.row, c);
          }
        }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      // Undefined means an ordinary cast. A false result hides the cue.
      function projectedCast(c, from, t, side) {
        if (!dazzle(c?.[2])) return;
        if (c[10] & (1 << 19)) return false;
        const spirit = trackSpirit(c[2], c[5], from);
        if (!spirit) return;
        return (
          spiritSeen(spirit, from, side) && (own(c[2], side) || (visible(c[4], side) && spiritSeen(spirit, t, side)))
        );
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
      function paintDazzleProjection(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const [, , actor, body, soul, phase, normal] = r;
        const key = phase === 2 ? dzRealm : dzSpirit;
        if (!allowedKey(key, actor) || !(phase === 0 ? p.layers.states : p.layers.flights) || !alive(actor, t)) return;
        // The travelling return has no world-vision stream. Enemies may
        // see a native spirit while it's independently visible, not its path
        // to an unseen body, or an observer-only endpoint.
        if (!own(actor, side) && (phase !== 0 || !spiritSeen(r, t, side))) return;
        const anchor = dzSample(r, t, 1),
          ghost = dzSample(r, t, 4);
        if (!ghost || !anchor) return;
        const bodyPoint =
          own(actor, side) || (visible(anchor.mask, side) && known(actor, t, side)) ? anchor.point : null;
        const offset = phase === 1 ? 4 : 1,
          start = phase === 0 ? null : dzSample(r, from, offset, false)?.point;
        const trail = [];
        if (phase !== 0) {
          for (let i = 0; i < r[7].length && r[7][i] <= t; i += 7) {
            const point = r[7].slice(i + offset, i + offset + 2),
              prev = trail.at(-1);
            if (!prev || point[0] !== prev[0] || point[1] !== prev[1]) trail.push(point);
          }
          const head = phase === 1 ? ghost.point : anchor.point,
            prev = trail.at(-1);
          if (!prev || head[0] !== prev[0] || head[1] !== prev[1]) trail.push(head);
        }
        out.dazzleSpirits.push({
          actor,
          soul,
          phase,
          key,
          point: ghost.point,
          body: bodyPoint,
          start,
          trail,
          remaining: phase === 0 ? Math.max(0, normal - (t - from)) : 0,
          from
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
        if (
          !r.stolen &&
          Replay.key(r.actor) === 'dazzle' &&
          (r.kind === dzGraveMod || (r.kind === dzHex && r.skill === dzPoison))
        ) {
          if (
            kind !== 'state' ||
            !p.layers.states ||
            !allowedKey(r.skill) ||
            !allowed(p, 'state', r.kind, r.flags) ||
            !stateAllowed(r, side, t)
          )
            return;
          const key = r.skill,
            mode = key === dzGrave ? 'grave' : 'hex',
            id = r.target + ':' + mode;
          const since = millis(r.from),
            prior = out.dazzleStates.get(id);
          if (!prior || prior.since <= since)
            out.dazzleStates.set(id, {
              target: r.target,
              key,
              mode,
              since,
              remaining: finite(r.expectedEnd) ? Math.max(0, millis(r.expectedEnd) - t) : 0
            });
          return;
        }
        if (
          !r.stolen &&
          Replay.key(r.actor) === 'dazzle' &&
          (r.kind.startsWith('modifier_' + dzSpirit) ||
            r.kind === dzPoisonMod ||
            r.kind === 'modifier_' + dzRealm ||
            r.kind === dzPoisonMod + '_self' ||
            r.skill === 'dazzle_innate_weave')
        )
          return;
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
      function paintCast(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const c = r,
          k = castKey(c);
        const spiritCast = facts.projectedCast?.(c, from, t, side);
        if (k === dzRealm && dazzle(c[2])) {
          const phase = realms
            .get(c[2])
            ?.at(from)
            .find(e => [e.row[3], e.row[4]].includes(c[5]));
          if (b.dazzleProjection && (!phase || realmCasts.get(phase.row) !== c || !own(c[2], side))) return;
        }
        if (spiritCast === false) return;
        if (k === dzEnd && dazzle(c[2]) && b.dazzleProjection) return;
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
          (dazzle(r[3]) && [dzWave, dzSpirit, dzRealm].includes(k)) ||
          !p.layers.flights ||
          !(attack ? p.layers.attacks : allowedKey(reflected || k, r[3], reflected ? null : b.casts[r[6]]))
        )
          return;
        const ownTracked =
          side !== 'all' &&
          r[5] === 1 &&
          (reflected || (k === dzPoison && dazzle(r[3]))) &&
          same(r[3], side) &&
          seenTrackingFlight(r, side, t);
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
        if (dazzle(r[2]) && [dzPoison, dzWave, dzGrave, dzSpirit].includes(k)) {
          const heal = !!(r[12] & dzHeal),
            touch = !!(r[12] & dzTouch),
            target = r[3];
          if (
            k === dzSpirit ||
            (k === dzPoison && !touch) ||
            (k === dzGrave && !heal) ||
            (k !== dzPoison && !(r[9] > 0)) ||
            !slot(target) ||
            !!(r[12] & (1 | 32 | 128)) ||
            !p.layers.areas ||
            !allowedKey(k, r[2]) ||
            heal !== (data.teams[r[2]] === data.teams[target]) ||
            (side !== 'all' &&
              !same(target, side) &&
              (!visible(r[4], side) || !known(target, from, side) || !known(target, t, side)))
          )
            return;
          if (
            !out.hits.some(
              h => h.key === k && h.target === target && h.actor === r[2] && h.at === from && !!h.heal === heal
            )
          )
            out.hits.push({
              key: k,
              actor: r[2],
              at: from,
              target,
              point: r.slice(5, 7),
              phase: (t - from) / (end - from),
              heal,
              dazzle: true
            });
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
      return {
        on: {
          statuses: onStatuses,
          casts: onCasts,
          flights: onFlights,
          hits: onHits
        },
        paint: {
          dazzleProjection: paintDazzleProjection,
          toggle: paintToggle,
          state: paintState,
          purge: paintState,
          cast: paintCast,
          flights: paintFlights,
          hits: paintHits
        },
        queries: {
          projectedCast
        }
      };
    }
    return {
      validateEvidence,
      defaultSkill,
      stateCategory,
      open
    };
  }
);
