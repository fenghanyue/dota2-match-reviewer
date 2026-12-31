register(
  'earth_spirit',
  {
    fields: ['earthSpiritStates', 'earthSpiritFlows'],
    omitEffects: [
      'modifier_earth_spirit_boulder_smash_debuff',
      'modifier_earth_spirit_rolling_boulder_caster',
      'modifier_earth_spirit_boulder_smash',
      'modifier_earth_spirit_geomagnetic_grip'
    ],
    outputs: [
      [80, 'earthSpiritStates', 'map'],
      [81, 'earthSpiritFlows', 'list']
    ],
    aliases: ['modifier_earthspirit_petrify']
  },
  ({validKey, finite}) => {
    const esStone = 'earth_spirit_stone_caller';
    const esSmash = 'earth_spirit_boulder_smash';
    const esRoll = 'earth_spirit_rolling_boulder';
    const esGrip = 'earth_spirit_geomagnetic_grip';
    const esMag = 'earth_spirit_magnetize';
    const esPetrify = 'earth_spirit_petrify';
    const esSkills = [esMag, esGrip, esPetrify, esRoll];
    const esKinds = [
      'modifier_' + esMag,
      'modifier_' + esGrip + '_debuff',
      'modifier_earthspirit_petrify',
      'modifier_stunned'
    ];
    const esHiddenMods = new Set([
      'modifier_earth_spirit_stone_caller_innate',
      'modifier_earth_spirit_stone_caller_charge_counter',
      'modifier_earth_spirit_stone_thinker',
      'modifier_' + esSmash + '_debuff',
      'modifier_' + esSmash,
      'modifier_' + esRoll + '_caster',
      'modifier_' + esGrip
    ]);
    const esHidden = s => esHiddenMods.has(s.kind);
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.earthSpiritStates !== undefined) {
        const field = 'earthSpiritStates',
          rows = raw[field],
          maxEnd = Math.round(duration * 1000) + 1;
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 12 || !r.slice(0, 11).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, kind, target, actor, handle, serial, normal, tm, sm, flags, samples] = r;
          const stone = kind === 2 && !!(flags & 4);
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > maxEnd ||
            kind < 0 ||
            kind > 3 ||
            !ref(actor, raw.life) ||
            handle <= 0 ||
            handle >= 16777215 ||
            serial < 0 ||
            normal < -1 ||
            normal > 86500000 ||
            tm < 0 ||
            tm > 15 ||
            sm < 0 ||
            sm > 15 ||
            flags < 0 ||
            flags > 7 ||
            !track(samples, 4) ||
            Boolean(samples.length) !== stone
          )
            fail(field, i);
          if (stone) {
            if (target !== -1 || flags !== 4) fail(field, i);
          } else {
            if (!ref(target, raw.life)) fail(field, i);
            const ok =
              kind === 0
                ? (flags === 0 && target !== actor) || (flags === 2 && target === actor)
                : kind === 1 || kind === 3
                  ? target !== actor && (flags === 0 || flags === 1)
                  : kind === 2
                    ? (flags === 1 && target === actor) || ((flags === 0 || flags === 2) && target !== actor)
                    : false;
            if (!ok) fail(field, i);
          }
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
      if (raw.earthSpiritFlows !== undefined) {
        const field = 'earthSpiritFlows',
          rows = raw[field],
          maxEnd = Math.round(duration * 1000) + 1;
        const pt = (x, y) => x > 0 && x < 32768 && y > 0 && y < 32768;
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 15 || !r.slice(0, 14).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, cast, kind, actor, handle, prepEnd, stoneAt, outcome, mask, x0, y0, x1, y1, samples] = r;
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > maxEnd ||
            !ref(cast, raw.casts) ||
            kind < 0 ||
            kind > 2 ||
            !ref(actor, raw.life) ||
            handle <= 0 ||
            handle >= 16777215 ||
            mask < 0 ||
            mask > 15 ||
            !track(samples, 4) ||
            !samples.length
          )
            fail(field, i);
          if (kind === 0) {
            if (
              prepEnd < from ||
              prepEnd > end ||
              (stoneAt !== -1 && (stoneAt < from || stoneAt > end)) ||
              outcome < 0 ||
              outcome > 4 ||
              !((x0 === 0 && y0 === 0) || pt(x0, y0)) ||
              (stoneAt < 0 ? x1 !== 0 || y1 !== 0 : !pt(x1, y1))
            )
              fail(field, i);
          } else {
            if (prepEnd !== 0 || stoneAt !== 0 || ![0, 1, 4].includes(outcome) || !pt(x0, y0) || !pt(x1, y1))
              fail(field, i);
          }
          let prev = from - 1;
          for (let j = 0; j < samples.length; j += 4) {
            if (
              samples[j] <= prev ||
              samples[j] > end ||
              !samples.slice(j + 1, j + 4).every(Number.isInteger) ||
              !pt(samples[j + 1], samples[j + 2]) ||
              samples[j + 3] < 0 ||
              samples[j + 3] > 15
            )
              fail(field, i);
            prev = samples[j];
          }
        }
      }
    }
    const recommended = new Set([
      'earth_spirit_boulder_smash',
      'earth_spirit_geomagnetic_grip',
      'earth_spirit_magnetize',
      'earth_spirit_petrify',
      'earth_spirit_rolling_boulder',
      'earth_spirit_stone_caller'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_earth_spirit_geomagnetic_grip_debuff') return 'silence';
      if (k === 'modifier_earthspirit_petrify') return 'stun';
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
    const preferredState = k => k === 'modifier_earth_spirit_magnetize';
    function panel(keys) {
      for (const key of [esStone, esSmash, esRoll, esGrip, esMag, esPetrify]) keys.add(key);
    }
    const hideOption = s => esHidden(s);
    function open({
      b,
      slot,
      data,
      rows,
      castKey,
      index,
      visible,
      known,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      worldPoint,
      p,
      allowed,
      last,
      own,
      alive,
      hero,
      stateAllowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      decode,
      sample,
      bearer
    }) {
      const esNative = Array.isArray(b?.earthSpiritStates) && Array.isArray(b?.earthSpiritFlows);
      const earthSpirit = j => slot(j) && Replay.key(data.heroNames[j]) === 'earth_spirit';
      const esMagStoneTimes = new Map();
      for (const r of rows.regions) {
        if (Array.isArray(r) && castKey(b.casts[r[2]]) === esMag && r[9] & 256 && r[3] > 0) {
          const prev = esMagStoneTimes.get(r[3]);
          if (prev == null || r[0] < prev) esMagStoneTimes.set(r[3], r[0]);
        }
      }
      for (const r of b?.earthSpiritStates || []) {
        const [from, end, , target, actor] = r;
        if (!earthSpirit(actor) || end <= from) continue;
        if (target >= 0 && !slot(target)) continue;
        index.before('connections', 20, 'esState', r, from, end);
      }
      for (const r of b?.earthSpiritFlows || []) {
        const [from, end, , kind, actor] = r;
        if (!earthSpirit(actor) || end <= from) continue;
        index.before('connections', 20, 'esFlow', r, from, end + (kind === 0 ? 480 : 320));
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
          if (!esNative && Replay.key(s.actor) === 'earth_spirit' && !s.stolen) {
            const ei =
              s.kind === esKinds[0]
                ? 0
                : s.kind === esKinds[1]
                  ? 1
                  : s.kind === esKinds[2]
                    ? 2
                    : s.kind === esKinds[3] && s.skill === esRoll
                      ? 3
                      : -1;
            const actor = data.heroNames.findIndex(k => Replay.key(k) === 'earth_spirit');
            if (ei >= 0 && actor >= 0 && end > from) {
              const flags =
                ei === 0
                  ? s.target === actor
                    ? 2
                    : 0
                  : ei === 2
                    ? s.target === actor
                      ? 1
                      : data.teams[s.target] === data.teams[actor]
                        ? 2
                        : 0
                    : 0;
              const row = [
                from,
                end,
                ei,
                s.target,
                actor,
                0,
                0,
                finite(s.expectedEnd) ? millis(s.expectedEnd) - from : 0,
                s.mask,
                s.mask,
                flags,
                []
              ];
              index.add('esState', row, from, end);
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
          const rk = castKey(b.casts[r[2]]);
          index.add('impact', r, r[0], r[0] + (rk === esMag || rk === esPetrify ? 420 : 275));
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
        if (key === esSmash || key === esGrip) {
          hold = 650;
          if (
            !earthSpirit(c[2]) ||
            r[0] < c[0] ||
            r[1] <= r[0] ||
            !slot(r[3]) ||
            !worldPoint(r.slice(4, 6)) ||
            !worldPoint(r.slice(6, 8))
          )
            return;
        }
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
      function paintEsState(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const [start, , mode, target, actor, handle, , normal, tMask, , flags, samples] = r,
          key = esSkills[mode];
        if (!allowedKey(key, actor) || !p.layers.states || !allowed(p, 'state', esKinds[mode], mode === 1 ? 4 : 0))
          return;
        const stone = mode === 2 && !!(flags & 4);
        let point;
        if (stone) {
          const j = last(samples, t, 4);
          if (j < 0) return;
          if (
            !own(actor, side) &&
            (!visible(tMask, side) ||
              !visible(samples[j + 3], side) ||
              !known(actor, start, side) ||
              !known(actor, t, side))
          )
            return;
          point = samples.slice(j + 1, j + 3);
        } else {
          const ownTarget = own(target, side);
          if (!ownTarget && !visible(tMask, side)) return;
          if (!known(target, start, side) || !known(target, t, side) || !alive(target, t)) return;
          point = hero(target, t, side);
        }
        if (!point) return;
        const remaining = normal > 0 ? Math.max(0, normal - (t - start)) : 0;
        const id = (stone ? 'stone:' + handle : 'hero:' + target) + ':' + mode,
          prior = out.earthSpiritStates.get(id);
        if (!prior || prior.from < start || (prior.from === start && remaining > prior.remaining)) {
          const label =
            mode === 0
              ? flags & 2
                ? '磁化自身'
                : '磁化'
              : mode === 1
                ? flags & 1
                  ? '磁化沉默'
                  : '地磁沉默'
                : mode === 2
                  ? stone
                    ? '残岩魔咒'
                    : flags & 1
                      ? '石化自身'
                      : flags & 2
                        ? '石化队友'
                        : '石化'
                  : '翻滚眩晕';
          out.earthSpiritStates.set(id, {
            key,
            mode,
            target,
            actor,
            handle,
            stone,
            flags,
            point,
            from: start,
            normal,
            remaining,
            label
          });
        }
      }
      function paintEsFlow(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const [start, stop, castId, mode, actor, handle, prepEnd, stoneAt, outcome, mask, x0, y0, x1, y1, samples] = r;
        const key = mode === 0 ? esRoll : mode === 1 ? esSmash : esGrip,
          c = b.casts[castId];
        if (!p.layers.flights || !allowedKey(key, actor) || !showCast(c, side, t)) return;
        const ownActor = own(actor, side);
        if (!ownActor && !visible(mask, side)) return;
        const pts = [];
        for (let j = 0; j < samples.length && samples[j] <= t; j += 4) {
          if (!ownActor && !visible(samples[j + 3], side)) continue;
          const pt = [samples[j + 1], samples[j + 2]],
            prev = pts.at(-1);
          if (!prev || prev[0] !== pt[0] || prev[1] !== pt[1]) pts.push(pt);
        }
        if (mode === 0) {
          const livePt = t < stop ? hero(actor, t, side) : null;
          if (livePt) {
            const prev = pts.at(-1);
            if (!prev || Math.hypot(prev[0] - livePt[0], prev[1] - livePt[1]) >= 1) pts.push(livePt);
          }
          if (!pts.length) return;
          const phase = t < prepEnd ? 'prep' : t < stop ? 'roll' : 'done';
          const enhanced = stoneAt >= 0 && t >= stoneAt;
          const stonePoint = enhanced && x1 > 0 && y1 > 0 ? [x1, y1] : null;
          const aim = x0 > 0 && y0 > 0 ? [x0, y0] : null;
          const prepNominal = 600;
          const prepRemaining = phase === 'prep' ? Math.max(0, prepNominal - (t - start)) : 0;
          const prepProgress = phase === 'prep' ? Math.min(1, Math.max(0, (t - start) / prepNominal)) : 1;
          out.earthSpiritFlows.push({
            key,
            mode,
            cast: castId,
            actor,
            handle,
            from: start,
            end: stop,
            phase,
            enhanced,
            stoneAt: enhanced ? stoneAt : -1,
            stonePoint,
            aim,
            outcome: t >= stop ? outcome : -1,
            prepRemaining,
            prepProgress,
            points: pts,
            fade: t >= stop ? Math.min(1, (t - stop) / 480) : 0
          });
        } else {
          if (!pts.length) return;
          const done = t >= stop;
          out.earthSpiritFlows.push({
            key,
            mode,
            cast: castId,
            actor,
            handle,
            from: start,
            end: stop,
            done,
            outcome: done ? outcome : -1,
            origin: [x0, y0],
            head: pts.at(-1),
            points: pts,
            fade: done ? Math.min(1, (t - stop) / 320) : 0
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
        if (
          Replay.key(r.actor) === 'earth_spirit' &&
          !r.stolen &&
          (r.kind === esKinds[0] ||
            r.kind === esKinds[1] ||
            r.kind === esKinds[2] ||
            (r.kind === esKinds[3] && r.skill === esRoll))
        )
          return;
        if (esHidden(r)) return;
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
          if (k === esStone && earthSpirit(actor)) return;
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
          if (k !== esRoll && k !== esSmash && k !== esGrip && t >= aimAt && actor !== target) {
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
            switchWard: false,
            ...(k === esSmash
              ? {
                  castType: c[11]
                }
              : {})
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
        const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
        if (reflected !== undefined) {
          if (reflected) out.hits.push(reflected);
          return;
        }
        if (k === esMag && earthSpirit(r[2])) return;
        if ((k === esSmash || k === esRoll || k === esGrip || k === esPetrify) && earthSpirit(r[2])) {
          if (!slot(r[3]) || !(r[9] > 0) || r[12] & (32 | 128) || data.teams?.[r[2]] === data.teams?.[r[3]]) return;
          if (out.hits.some(h => h.key === k && h.at === from && h.actor === r[2] && h.target === r[3])) return;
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
          if ((k === esSmash || k === esGrip) && !p.layers.flights) return;
          if (side !== 'all') {
            if (k === esSmash || k === esGrip) {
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
              ally: slot(actor) && slot(r[3]) && data.teams?.[actor] === data.teams?.[r[3]],
              ...(k === esSmash || k === esGrip
                ? {
                    self: r[3] === actor,
                    castType: c[11]
                  }
                : {})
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
            ...(k === esStone && esMagStoneTimes.has(r[3]) && t >= esMagStoneTimes.get(r[3])
              ? {
                  magnetized: true
                }
              : {}),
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
        {
          if (!p.layers.areas) return;
          if (side !== 'all' && !same(actor, side)) {
            if (k === esMag) {
              if (!visible(r[8], side) || !known(actor, from, side) || !known(actor, t, side)) return;
            } else if (k === esPetrify) {
              if (
                !visible(r[8], side) ||
                !known(actor, from, side) ||
                !known(actor, t, side) ||
                (slot(target) && (!known(target, from, side) || !known(target, t, side)))
              )
                return;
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
          if (k === esMag || k === esPetrify) mark.from = from;
          if (k === esMag) mark.secondary = !!(r[9] & 256);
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
          esState: paintEsState,
          esFlow: paintEsFlow,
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
      validateEvidence,
      defaultSkill,
      stateCategory,
      defaultState,
      panel,
      hideOption,
      open
    };
  }
);
