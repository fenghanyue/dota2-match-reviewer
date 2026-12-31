register(
  'brewmaster',
  {
    fields: ['brewSpirits', 'brewPulls', 'brewStates'],
    staticEffects: [
      [20, 'modifier_brewmaster_storm_cyclone', ['龙卷风 · 滞空', 'brewmaster_storm_cyclone', false], 'actor']
    ],
    outputs: [
      [27, 'brewSpirits', 'list'],
      [28, 'brewCasts', 'list'],
      [29, 'brewControls', 'list'],
      [30, 'brewDrags', 'list'],
      [69, 'brewStates', 'map']
    ]
  },
  ({validKey, finite}) => {
    const brewSplit = 'brewmaster_primal_split';
    const brewRock = 'brewmaster_earth_hurl_boulder';
    const brewCyclone = 'brewmaster_storm_cyclone';
    const brewPull = 'brewmaster_fire_pull';
    const brewActions = new Map([
      [brewRock, 'earth'],
      [brewCyclone, 'storm'],
      [brewPull, 'fire']
    ]);
    const cinder = 'brewmaster_cinder_brew';
    const clap = 'brewmaster_thunder_clap';
    const wet = 'modifier_' + cinder;
    function validateEvidence({raw, duration, fail, records, reserve, ref, stamp, track}) {
      for (const field of ['brewSpirits', 'brewPulls'])
        if (raw[field] !== undefined) {
          const rows = raw[field],
            pull = field === 'brewPulls',
            seen = new Set();
          if (!records(rows)) fail(field);
          for (const [i, r] of rows.entries()) {
            if (!Array.isArray(r) || r.length !== (pull ? 12 : 6) || !r.slice(0, -1).every(Number.isInteger))
              fail(field, i);
            const [from, end, id, a, b] = r,
              c = raw.casts[id],
              path = r.at(-1),
              stride = pull ? 7 : 2;
            if (
              !stamp(from) ||
              !stamp(end) ||
              end <= from ||
              end > Math.round(duration * 1000) + 1 ||
              !ref(id, raw.casts) ||
              from < c[0] ||
              raw.names[c[1]] !== (pull ? brewPull : brewSplit) ||
              !Array.isArray(path) ||
              path[0] !== from ||
              path.length % stride ||
              !reserve(path.length / stride) ||
              !path.every(Number.isSafeInteger)
            )
              fail(field, i);
            const token = pull ? id : id + ':' + a;
            if (seen.has(token)) fail(field, i);
            seen.add(token);
            if (pull) {
              if (
                c[2] !== -1 ||
                from !== c[0] ||
                a <= 0 ||
                b <= 0 ||
                a === b ||
                r[5] < 0 ||
                r[5] > 1 ||
                r[10] < 0 ||
                r[10] > 15 ||
                r.slice(6, 10).some(v => v < 0 || v >= 32768) ||
                !r[6] !== !r[7] ||
                !r[8] !== !r[9]
              )
                fail(field, i);
            } else if (!ref(c[2], raw.life) || a <= 0 || a >= 16777215 || b < 0 || b > 3) fail(field, i);
            for (let n = 0; n < path.length; n += stride) {
              if ((n && path[n] <= path[n - stride]) || path[n] >= end) fail(field, i);
              if (pull) {
                for (const j of [n + 1, n + 4])
                  if (
                    path[j] <= 0 ||
                    path[j] >= 32768 ||
                    path[j + 1] <= 0 ||
                    path[j + 1] >= 32768 ||
                    path[j + 2] < 0 ||
                    path[j + 2] > 15
                  )
                    fail(field, i);
              } else if (path[n + 1] <= 0 || path[n + 1] > 100) fail(field, i);
            }
          }
        }
      if (raw.brewStates !== undefined) {
        const field = 'brewStates',
          rows = raw[field];
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 12 || !r.slice(0, 11).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, kind, target, actor, handle, serial, normal, tm, sm, copy, samples] = r;
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            kind < 0 ||
            kind > 2 ||
            !ref(target, raw.life) ||
            !ref(actor, raw.life) ||
            target === actor ||
            handle <= 0 ||
            handle >= 16777215 ||
            serial < 0 ||
            normal < -1 ||
            normal > 86500000 ||
            tm < 0 ||
            tm > 15 ||
            sm < 0 ||
            sm > 15 ||
            (copy !== 0 && copy !== 1) ||
            !track(samples, 4) ||
            Boolean(samples.length) !== Boolean(copy)
          )
            fail(field, i);
          for (let j = 0; j < samples.length; j += 4)
            if (
              samples[j] < from ||
              samples[j] >= end ||
              !samples.slice(j + 1, j + 4).every(Number.isInteger) ||
              samples[j + 1] <= 0 ||
              samples[j + 1] >= 32768 ||
              samples[j + 2] <= 0 ||
              samples[j + 2] >= 32768 ||
              samples[j + 3] < 0 ||
              samples[j + 3] > 15
            )
              fail(field, i);
        }
      }
    }
    const recommended = new Set([
      'brewmaster_cinder_brew',
      'brewmaster_earth_hurl_boulder',
      'brewmaster_fire_pull',
      'brewmaster_primal_split',
      'brewmaster_storm_cyclone',
      'brewmaster_thunder_clap'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_brewmaster_storm_cyclone') return 'stun';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'brewmaster_storm_cyclone') return 'stun';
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
    const preferredState = k => k === 'modifier_brewmaster_cinder_brew';
    function panel(keys) {
      for (const key of brewActions.keys()) keys.add(key);
    }
    function open({
      b,
      rows,
      cfg,
      castKey,
      slot,
      millis,
      data,
      policy,
      index,
      statuses,
      last,
      own,
      visible,
      p,
      allowedKey,
      known,
      hero,
      allowed,
      alive,
      frames,
      same,
      showCast,
      enhanced,
      stateAllowed,
      sourceKnown,
      priority,
      occluded,
      worldPoint,
      facts,
      decode,
      sample,
      bearer
    }) {
      // A Split belongs to the caster, each action to one living Brewling.
      // The owner can be invisible while one of the units is in plain sight.
      const brewLives = new Map(),
        brewGroups = new Map(),
        brewCast = new Map(),
        brewStops = new Map();
      const brewHealth = new Map((b?.brewSpirits || []).map(r => [r[2] + ':' + r[3], r]));
      const brewDetails = new Set(),
        brewBodies = new Map();
      for (const z of rows.regions) {
        const c = b.casts[z[2]],
          kind = /^npc_dota_brewmaster_(earth|storm|fire)_[1-4]$/.exec(cfg(z[25]))?.[1];
        if (
          !kind ||
          castKey(c) !== brewSplit ||
          !slot(c[2]) ||
          (z[9] & 17) !== 17 ||
          z[0] < c[0] ||
          z[0] >= z[1] ||
          !Array.isArray(z[11]) ||
          z[3] <= 0 ||
          z[3] >= 16777215
        )
          continue;
        const row = brewHealth.get(z[2] + ':' + z[3]),
          life = row?.[0] === z[0] && row[1] === z[1] ? row : null;
        const unit = {
          z,
          kind,
          life,
          owner: c[2]
        };
        if (!brewLives.has(z[3])) brewLives.set(z[3], []);
        brewLives.get(z[3]).push(unit);
        if (!brewGroups.has(z[2])) brewGroups.set(z[2], []);
        brewGroups.get(z[2]).push(unit);
      }
      if (brewGroups.size) {
        for (const r of rows.links) {
          const c = b.casts[r[13]];
          if (
            castKey(c) === brewSplit &&
            r[2] >= 0 &&
            cfg(r[2]) === 'modifier_' + brewSplit &&
            r[6] === c[5] &&
            r[7] === c[5] &&
            r[1] === c[2] &&
            r[8] === c[1] &&
            r[11] === c[6] &&
            r[0] >= c[0] &&
            r[10] > 0
          )
            brewBodies.set(r[13], r);
        }
        for (const [cast, group] of brewGroups) {
          const state = brewBodies.get(cast),
            owner = group[0].owner;
          // Keep portrait priority independent of the future order of deaths.
          const order = ['earth', 'storm', 'fire'];
          group.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
          const start = state?.[0] ?? Math.min(...group.map(u => u.z[0]));
          const end = state
            ? state[9] === -1
              ? millis(data.duration) + 1
              : state[9]
            : Math.max(...group.map(u => u.z[1]));
          if (end <= start) continue;
          policy.exclude(owner, start, end);
          const normal = state?.[10] ?? group[0].z[7];
          index.before('statuses', 20, 'splitUnits', group, start, end, {
            cast,
            normal
          });
          const cancel = group.some(u => u.life?.[4] === 3 && u.z[1] === end);
          if (state && group.some(u => u.life?.[4] >= 2 && u.z[1] === end))
            index.before('statuses', 20, 'splitReturn', owner, end, end + 650, cancel);
        }
        for (const [id, c] of rows.castEntries) {
          const kind = brewActions.get(castKey(c));
          if (!kind || c[2] !== -1 || !slot(c[24])) continue;
          const unit = brewLives
            .get(c[5])
            ?.find(
              u =>
                u.kind === kind && u.owner === c[24] && u.z[0] <= c[0] && c[0] < u.z[1] && cfg(u.z[25]) === cfg(c[23])
            );
          if (unit) brewCast.set(id, unit);
        }
        // The combat clock can differ from the packet by one tick. Require
        // the same spell, target, source and matching application or removal.
        const logs = new Map();
        for (const list of statuses)
          for (const s of list)
            if (brewActions.has(s.skill)) {
              if (!logs.has(s.skill)) logs.set(s.skill, []);
              logs.get(s.skill).push(s);
            }
        function timed(c, from, end) {
          const matches = logs
            .get(castKey(c))
            ?.filter(s => s.target === c[3] && s.actor === cfg(c[23]) && Math.abs(millis(s.from) - from) <= 70);
          if (matches?.length === 1) {
            const s = matches[0];
            brewDetails.add(s);
            return [
              Math.max(c[0], millis(s.from)),
              s.end > s.from && Math.abs(millis(s.end) - end) <= 70 ? millis(s.end) : end
            ];
          }
          return [Math.max(c[0], from), end];
        }
        for (const r of rows.links) {
          const id = r[13],
            c = b.casts[id],
            k = castKey(c);
          if (
            !brewCast.has(id) ||
            !slot(r[1]) ||
            r[1] !== c[3] ||
            r[6] !== c[7] ||
            r[7] !== c[5] ||
            r[8] !== c[1] ||
            r[11] !== c[6] ||
            r[10] <= 0 ||
            !(
              (k === brewRock && cfg(r[2]) === 'modifier_stunned') ||
              (k === brewCyclone && cfg(r[2]) === 'modifier_' + brewCyclone)
            )
          )
            continue;
          const [from, end] = timed(c, r[0], r[9] === -1 ? millis(data.duration) + 1 : r[9]);
          if (k === brewRock) brewStops.set(id, from);
          index.before('statuses', 20, 'brewControl', r, from, end, {
            unit: brewCast.get(id),
            c,
            mask: r[12]
          });
        }
        // A verified tracking shot can outlive or lack the cast event.
        // Bind such a stun only if the independent projectile, modifier
        // and log all agree. Keep the cast count and source slot intact.
        const loose = rows.flights.filter(f => f[6] === -1 && f[5] === 1 && cfg(f[2]) === brewRock && slot(f[4]));
        if (loose.length)
          for (const r of rows.links) {
            if (r.length !== 12 || cfg(r[2]) !== 'modifier_stunned' || cfg(r[8]) !== brewRock || r[10] <= 0) continue;
            const shots = loose.filter(
              f =>
                f[4] === r[1] && f[7] === r[7] && f[8] === r[6] && f[16] === r[11] && f[0] <= r[0] && r[0] <= f[1] + 70
            );
            if (shots.length !== 1) continue;
            const f = shots[0],
              unit = brewLives.get(f[7])?.find(u => u.kind === 'earth' && u.z[0] <= f[0] && f[0] < u.z[1]);
            if (!unit) continue;
            const matches = logs
              .get(brewRock)
              ?.filter(
                s =>
                  s.target === r[1] &&
                  s.actor === cfg(unit.z[25]) &&
                  Math.abs(millis(s.from) - r[0]) <= 70 &&
                  Math.abs(millis(s.end) - r[9]) <= 70
              );
            if (matches?.length !== 1) continue;
            const s = matches[0],
              from = Math.max(f[0], millis(s.from));
            brewDetails.add(s);
            brewStops.set(f, from);
            index.before('statuses', 20, 'brewControl', r, from, millis(s.end), {
              unit,
              mask: s.mask
            });
          }
        for (const r of b.brewPulls || []) {
          const c = b.casts[r[2]];
          if (!brewCast.has(r[2])) continue;
          const [from, end] = timed(c, r[0], r[1]);
          index.before('statuses', 20, 'brewDrag', r, from, r[8] ? end : Math.min(r[1], end), c);
          if (r[8]) index.before('statuses', 20, 'brewLand', r, Math.max(end, r[1]), Math.max(end, r[1]) + 380, c);
        }
      }
      function brewAt(unit, t, side) {
        const {owner, kind, z, life} = unit;
        if (t < z[0] || t < z[14] || t >= z[1]) return null;
        const a = z[11],
          i = last(a, t, 4);
        if (!own(owner, side) && !visible(i < 0 ? z[8] : a[i + 3], side)) return null;
        const point = i < 0 ? z.slice(4, 6) : a.slice(i + 1, i + 3),
          j = life ? last(life[5], t) : -1;
        return {
          owner,
          kind,
          point,
          handle: z[3],
          hp: j < 0 ? null : life[5][j + 1]
        };
      }
      const seeBrew = (unit, c, t, side) =>
        own(unit.owner, side) || (visible(c[4], side) && brewAt(unit, c[0], side) && brewAt(unit, t, side));
      function brewScene(out, ev, t, side) {
        const {kind, row: r, from, extra} = ev;
        if (kind === 'splitUnits') {
          if (!p.layers.areas || !allowedKey(brewSplit)) return;
          const c = b.casts[extra.cast],
            units = r.map(u => brewAt(u, t, side)).filter(Boolean);
          const clock = own(c[2], side) || (visible(c[4], side) && known(c[2], c[0], side));
          if (units.length)
            out.brewSpirits.push({
              units,
              remaining: clock ? Math.max(0, extra.normal - (t - from)) : 0
            });
          return;
        }
        if (kind === 'splitReturn') {
          if (p.layers.areas && allowedKey(brewSplit) && own(r, side) && hero(r, t, side))
            out.brewControls.push({
              key: brewSplit,
              target: r,
              label: extra ? '提前合体' : '合体'
            });
          return;
        }
        if (kind === 'brewControl') {
          const k = cfg(r[8]),
            target = r[1],
            {unit, c, mask} = extra;
          if (
            !allowedKey(k) ||
            !p.layers.states ||
            !allowed(p, 'state', cfg(r[2])) ||
            !hero(target, t, side) ||
            (!own(target, side) && (!visible(mask, side) || !known(target, from, side)))
          )
            return;
          const reveal = c ? seeBrew(unit, c, t, side) : own(unit.owner, side);
          out.brewControls.push({
            key: reveal ? k : null,
            target,
            label: k === brewRock ? '眩晕' : '滞空',
            remaining: Math.max(0, r[10] - (t - from))
          });
          return;
        }
        const c = extra,
          target = c[3],
          unit = brewCast.get(r[2]);
        if (!allowedKey(brewPull) || !p.layers.flights || !seeBrew(unit, c, t, side)) return;
        const landed = kind === 'brewLand',
          a = r[11],
          i = last(a, t, 7),
          fire = [],
          trail = [];
        if (
          i < 0 ||
          (slot(target) && !alive(target, t)) ||
          (side !== 'all' && (!slot(target) || !known(target, from, side) || !known(target, t, side)))
        )
          return;
        for (let j = 0; j <= i; j += 7) {
          if (
            (!own(unit.owner, side) && !visible(a[j + 3], side)) ||
            (!own(target, side) && (!visible(a[j + 6], side) || !known(target, a[j], side)))
          )
            return;
          fire.push(a.slice(j + 1, j + 3));
          trail.push(a.slice(j + 4, j + 6));
        }
        if (landed) {
          if (!visible(r[10], side)) return;
          // A simultaneous displacement may put the target well beyond
          // one final server tick of the charge. Mark the observed release
          // point, but never connect that discontinuity to the carried path.
          const lastPoint = trail.at(-1);
          if (Math.hypot(r[8] - lastPoint[0], r[9] - lastPoint[1]) > 180) trail.length = 0;
          trail.push(r.slice(8, 10));
        }
        // Never expose the future release position. Only the owner and
        // observer receive the selected direction, without the click distance.
        const dx = r[6] - fire[0][0],
          dy = r[7] - fire[0][1],
          len = Math.hypot(dx, dy);
        const direction = !landed && r[6] && len && own(unit.owner, side) ? [dx / len, dy / len] : null;
        out.brewDrags.push({
          target,
          handle: c[5],
          ally: !!r[5],
          landed,
          fire,
          trail,
          direction
        });
      }
      const clapHits = new Set();
      for (const r of b?.brewStates || []) {
        const [from, end, phase, target, actor, , , , , , copy] = r;
        if (data.teams[target] === data.teams[actor] || (copy && Replay.key(data.heroNames[target]) !== 'meepo'))
          continue;
        if (phase === 2) clapHits.add(actor + ':' + target + ':' + from);
        index.before('statuses', 130, phase === 2 ? 'clapHit' : 'brewState', r, from, phase === 2 ? from + 330 : end);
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
          // Older exports identify a hero by name. They cannot distinguish
          // Geomancers. For unique heroes only, a post-splash tick is evidence
          // of burning at that instant, never a reason to backdate ignition.
          if (!s.brewNative && s.kind === wet && Replay.key(data.heroNames[s.target]) !== 'meepo') {
            const actor = data.heroNames.findIndex(k => Replay.key(k) === Replay.key(s.actor));
            if (slot(actor) && data.teams[actor] !== data.teams[s.target]) {
              const splash = rows.regions.find(
                r =>
                  r[0] >= from - 35 &&
                  r[0] < end &&
                  cfg(b.casts[r[2]][1]) === cinder &&
                  b.casts[r[2]][2] === actor &&
                  b.casts[r[2]][0] <= from + 35 &&
                  r[9] & 2048
              );
              const hit =
                splash &&
                rows.hits.find(
                  h =>
                    h[0] > splash[0] + 70 &&
                    h[0] < end &&
                    h[2] === actor &&
                    h[3] === s.target &&
                    cfg(h[1]) === cinder &&
                    h[9] > 0 &&
                    !(h[12] & (32 | 128))
                );
              const normal = finite(s.expectedEnd) ? millis(s.expectedEnd) - from : 0;
              index.add(
                'brewState',
                [from, end, 0, s.target, actor, 0, 0, normal, s.mask, 0, 0, []],
                from,
                hit ? hit[0] : end
              );
              if (hit) {
                const stop = finite(s.removed) ? Math.min(millis(s.removed), end + 3070) : end;
                index.add(
                  'brewState',
                  [hit[0], stop, 1, s.target, actor, 0, 0, 0, s.mask & hit[4], 0, 0, []],
                  hit[0],
                  stop
                );
              }
            }
          }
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
      function onChannels(r) {
        const end = r[1];
        index.add('channels', r, r[0], end);
        if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
          if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      function paintSplitUnits(ev, frame) {
        const {out, t, side} = frame;
        brewScene(out, ev, t, side);
      }
      function paintBrewState(ev, frame) {
        const {kind, row: r, end} = ev;
        const {out, t, side} = frame;
        const [start, stop, mode, target, actor, handle, , normal, mask, sourceMask, copy, samples] = r;
        const hit = kind === 'clapHit',
          key = hit ? clap : cinder;
        if (!allowedKey(key, actor) || !(hit ? p.layers.areas : p.layers.states && allowed(p, 'state', wet))) return;
        if (!own(target, side) && !visible(mask, side)) return;
        let point;
        if (copy) {
          const j = last(samples, t, 4);
          if (j < 0 || (!own(target, side) && (t >= stop || !visible(samples[j + 3], side)))) return;
          point = hit ? samples.slice(1, 3) : samples.slice(j + 1, j + 3);
        } else {
          if (!known(target, start, side) || !known(target, t, side)) return;
          point = hero(target, hit ? start : t, side);
        }
        if (!point) return;
        if (hit) {
          if (!own(actor, side) && (!visible(sourceMask, side) || !known(actor, start, side) || !known(actor, t, side)))
            return;
          out.hits.push({
            key,
            actor,
            target: copy ? -1 : target,
            handle,
            point,
            at: start,
            phase: (t - start) / (end - start)
          });
        } else {
          const id = handle || 'hero:' + target,
            prior = out.brewStates.get(id);
          if (!prior || prior.from <= start)
            out.brewStates.set(id, {
              key,
              target,
              handle,
              copy: !!copy,
              point,
              from: start,
              burning: mode === 1,
              remaining: Math.max(0, normal - (t - start))
            });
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
        if ((kind === 'state' || kind === 'purge' || kind === 'controlEnd') && brewDetails.has(r)) return;
        if ((r.kind === wet || r.kind === 'modifier_' + clap) && (kind !== 'purge' || !allowedKey(r.skill))) return;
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
        if (k === brewSplit && occluded(c[2], t)) return;
        if (brewCast.has(extra)) {
          const unit = brewCast.get(extra);
          if (!allowedKey(k) || !seeBrew(unit, c, t, side) || !worldPoint(c.slice(13, 15))) return;
          const target = c[3],
            aim = slot(target) && known(target, from, side) ? hero(target, t, side) : null;
          out.brewCasts.push({
            key: k,
            point: c.slice(13, 15),
            handle: c[5],
            target: aim ? target : -1,
            aim,
            cast: extra
          });
          return;
        }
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
        const shot = k === cinder && r[5] === 2 && r[4] === -1 ? b.casts[r[6]] : null;
        const ownThrown =
          shot &&
          castKey(shot) === k &&
          r[3] === shot[2] &&
          r[7] === shot[5] &&
          same(r[3], side) &&
          showCast(shot, side, t);
        const rock = k === brewRock && r[5] === 1 && brewCast.has(r[6]) ? b.casts[r[6]] : null;
        if (k === brewRock && t >= brewStops.get(r)) return;
        if (
          rock &&
          (t >= brewStops.get(r[6]) || t < rock[0] || rock[5] !== r[7] || rock[7] !== r[8] || rock[6] !== r[16])
        )
          return;
        const ownTracked =
          side !== 'all' &&
          r[5] === 1 &&
          (rock ? same(rock[24], side) && r[4] === rock[3] : reflected && same(r[3], side)) &&
          seenTrackingFlight(r, side, t);
        if (side !== 'all' && !ownTracked && !ownThrown) return;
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
          k === cinder ||
          (k === clap && (clapHits.has(r[2] + ':' + r[3] + ':' + from) || Replay.key(data.heroNames[r[3]]) === 'meepo'))
        )
          return;
        if (k === clap) {
          if (
            !slot(r[2]) ||
            !slot(r[3]) ||
            r[12] & (32 | 128) ||
            !(r[9] > 0) ||
            data.teams[r[2]] === data.teams[r[3]] ||
            !(k === clap ? p.layers.areas : p.layers.flights) ||
            out.hits.some(h => h.key === k && h.target === r[3] && h.at === from && h.actor === r[2])
          )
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
      function paintRegions(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (k === brewSplit && brewGroups.has(r[2])) return;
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
            if (k === clap) {
              if (!visible(r[8], side) || !known(actor, from, side) || !known(actor, t, side)) return;
            } else return;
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
          channels: onChannels
        },
        paint: {
          splitUnits: paintSplitUnits,
          splitReturn: paintSplitUnits,
          brewControl: paintSplitUnits,
          brewDrag: paintSplitUnits,
          brewLand: paintSplitUnits,
          brewState: paintBrewState,
          clapHit: paintBrewState,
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
        missed: {
          channels: acceptChannel
        },
        queries: {
          asSummon: c => brewCast.has(c)
        }
      };
    }
    return {
      validateEvidence,
      defaultSkill,
      stateCategory,
      defaultState,
      panel,
      open
    };
  }
);
