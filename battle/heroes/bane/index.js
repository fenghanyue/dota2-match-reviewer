register(
  'bane',
  {
    fields: ['baneStates'],
    targetedChannels: {
      bane_fiends_grip: {
        label: '魔爪',
        color: '#e5a5ff'
      }
    },
    outputs: [
      [23, 'baneStates', 'map'],
      [24, 'grips', 'list'],
      [25, 'baneTransfers', 'list'],
      [26, 'baneWakes', 'list']
    ]
  },
  ({validKey, finite}) => {
    const nightmare = 'bane_nightmare';
    const grip = 'bane_fiends_grip';
    const sleep = 'modifier_' + nightmare;
    const invulnerable = sleep + '_invulnerable';
    const gripped = 'modifier_' + grip;
    const gripCopy = gripped + '_cast_illusion';
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.baneStates !== undefined) {
        const rows = raw.baneStates,
          field = 'baneStates',
          handle = h => h > 0 && h < 16777215;
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 14 || !r.slice(0, 13).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, id, kind, target, unit, source, button, serial, normal, dx, dy, old, path] = r,
            c = raw.casts[id];
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            !ref(id, raw.casts) ||
            from < c[0] ||
            !ref(c[2], raw.life) ||
            kind < 0 ||
            kind > 3 ||
            raw.names[c[1]] !== (kind < 2 ? nightmare : grip) ||
            (target !== -1 && !ref(target, raw.life)) ||
            ![unit, source, button].every(handle) ||
            serial < 0 ||
            normal <= 0 ||
            normal > 86500000 ||
            (kind === 3 ? c[5] === source || c[6] === button || !(c[10] & 2) : c[5] !== source || c[6] !== button) ||
            Math.abs(dx) > 32768 ||
            Math.abs(dy) > 32768 ||
            old < 0 ||
            old >= 16777215 ||
            old === unit ||
            (kind !== 0 && (dx || dy || old)) ||
            !track(path, 7) ||
            path[0] !== from
          )
            fail(field, i);
          for (let n = 0; n < path.length; n += 7)
            if (
              path[n] >= end ||
              !path.slice(n + 1, n + 7).every(Number.isSafeInteger) ||
              [path[n + 1], path[n + 2], path[n + 4], path[n + 5]].some(v => v <= 0 || v >= 32768) ||
              path[n + 3] < 0 ||
              path[n + 3] > 15 ||
              path[n + 6] < 0 ||
              path[n + 6] > 15
            )
              fail(field, i);
        }
      }
    }
    const recommended = new Set(['bane_fiends_grip', 'bane_nightmare']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_bane_fiends_grip_cast_illusion', 'modifier_bane_nightmare_invulnerable'].includes(k))
        return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (['modifier_bane_fiends_grip', 'modifier_bane_nightmare', 'bane_nightmare', 'bane_fiends_grip'].includes(k))
        return 'stun';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (/fiends_grip/.test(k)) return 'stun';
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
    const targetChannel = k => k === 'bane_fiends_grip';
    function open({
      policy,
      showCast,
      b,
      index,
      slot,
      data,
      rows,
      castKey,
      millis,
      statuses,
      refine,
      last,
      own,
      visible,
      known,
      hero,
      p,
      allowedKey,
      allowed,
      frames,
      same,
      enhanced,
      stateAllowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      worldPoint,
      alive,
      creeps,
      decode,
      sample,
      bearer
    }) {
      policy.status((s, side, t) => !s.bane || !!baneTarget(s.bane, t, side));
      policy.source((s, actor, side, t) => (s.bane && !showCast(b.casts[s.bane[2]], side, t) ? false : undefined));
      const baneKinds = [sleep, invulnerable, gripped, gripCopy],
        baneRows = b?.baneStates || [],
        motion = [];
      // A transfer needs a verified attack in the DEM and an exact handoff on
      // this caster's own spell. A stolen cast has a different cast and handle.
      if (baneRows.length) {
        const ends = new Map(),
          awake = new Set(),
          damage = new Set(),
          purged = new Set(),
          death = new Set(),
          wakeTimes = new Set();
        const precise = new Set(),
          earlyMotionEnd = new Set();
        const token = (t, j, k, actor) => [t, j, k, Replay.key(actor)].join(':');
        for (const r of baneRows) {
          index.before('statuses', 140, 'bane', r, r[0], r[1]);
          if (r[3] === 0) {
            ends.set([r[1], r[2], r[5]].join(':'), r);
            wakeTimes.add(r[1]);
          }
          if (slot(r[4])) precise.add(token(r[0], r[4], baneKinds[r[3]], data.heroNames[b.casts[r[2]][2]]));
        }
        for (const c of rows.casts) if (castKey(c) === nightmare + '_end' && c[11] === 9) awake.add(c[0] + ':' + c[5]);
        for (const e of data.events) {
          const t = millis(e[1]);
          // Some motion controllers are removed before their add in the same
          // packet. Such a zero-length push must not block later sleepwalking.
          if (e[2] === 'modifier_remove' && e[12] & 16)
            earlyMotionEnd.add(token(t, data.heroNames.indexOf(Replay.key(e[4])), e[5], e[3]));
          if (!wakeTimes.has(t)) continue;
          const stamp = t + ':' + Replay.key(e[4]);
          if (e[2] === 'death') death.add(stamp);
          else if (e[2] === 'damage' && e[6] > 0) damage.add(stamp);
          else if (e[2] === 'modifier_remove' && e[5] === sleep && e[12] & 1) purged.add(stamp);
        }
        for (const e of data.extraDamage || [])
          if (e[5] > 0 && wakeTimes.has(millis(e[1])) && slot(e[3]))
            damage.add(millis(e[1]) + ':' + Replay.key(data.heroNames[e[3]]));
        // Share the native per-serial lifetimes with the selected hero panel.
        // Keep unmatched combat entries as generic fallback for partial exports.
        for (const [j, list] of statuses.entries()) {
          refine.select(j, s => !baneKinds.includes(s.kind) || !precise.has(token(millis(s.from), j, s.kind, s.actor)));
          motion[j] = list
            .filter(s => s.flags & 16 && !earlyMotionEnd.has(token(millis(s.from), j, s.kind, s.actor)))
            .map(s => [millis(s.from), millis(s.end)]);
        }
        for (const r of b.moves) if (slot(r[3])) motion[r[3]].push(r);
        for (const r of baneRows)
          if (slot(r[4])) {
            const [from, end, id, mode, target] = r,
              c = b.casts[id],
              kind = baneKinds[mode],
              skill = castKey(c);
            refine.append(target, {
              from: from / 1000,
              end: end / 1000,
              target,
              actor: data.heroNames[c[2]],
              kind,
              skill,
              expectedEnd: (from + r[9]) / 1000,
              tag: mode < 2 ? Replay.effect[kind][0] : '魔爪',
              benefit: mode === 1 || (mode === 0 && data.teams[c[2]] === data.teams[target]),
              flags: 0,
              mask: r[13][3],
              stacks: [],
              bane: r
            });
          }
        for (const r of baneRows)
          if (r[12]) {
            const old = ends.get([r[0], r[2], r[12]].join(':'));
            if (!old || old[6] !== r[6] || old[7] !== r[7] || old[6] === r[5]) continue;
            index.before('statuses', 140, 'transfer', r, r[0], Math.min(r[0] + 500, r[1]), old);
            ends.delete([r[0], r[2], r[12]].join(':'));
          }
        for (const r of ends.values()) {
          if (!slot(r[4])) continue;
          const stamp = r[1] + ':' + Replay.key(data.heroNames[r[4]]);
          const reason = death.has(stamp)
            ? '阵亡'
            : purged.has(stamp)
              ? '驱散'
              : awake.has(r[1] + ':' + r[6])
                ? '主动解除'
                : r[1] - r[0] >= r[9] - 35
                  ? '醒来'
                  : damage.has(stamp)
                    ? '受伤醒来'
                    : '解除';
          index.before('statuses', 140, 'wake', r, r[1], r[1] + 430, reason);
        }
      }
      function baneTarget(r, t, side) {
        const j = r[4],
          path = r[13],
          i = last(path, t, 7);
        if (
          i < 0 ||
          (!own(j, side) &&
            (!visible(path[3], side) ||
              !visible(path[i + 3], side) ||
              (slot(j) && (!known(j, r[0], side) || !known(j, t, side)))))
        )
          return null;
        return slot(j) ? hero(j, t, side) : path.slice(i + 1, i + 3);
      }
      function sleepwalk(r, t, side) {
        // Require the vector order, continuous observed movement at 7.42's
        // 110 units/s and no overlapping motion controller. Never extrapolate.
        const a = r[13],
          i = last(a, t, 7);
        if (!r[10] || !r[11] || i < 14 || t - a[i] > 70) return null;
        let j = i - 14;
        while (j >= 7 && a[i] - a[j] < 120) j -= 7;
        const dt = a[i] - a[j],
          x = a[i + 1] - a[j + 1],
          y = a[i + 2] - a[j + 2],
          len = Math.hypot(x, y);
        if (dt < 90 || dt > 230 || len < dt * 0.095 || len > dt * 0.125) return null;
        for (let k = j; k <= i; k += 7) {
          if (!own(r[4], side) && (!visible(a[k + 3], side) || (slot(r[4]) && !known(r[4], a[k], side)))) return null;
          if (k === j) continue;
          const stride = Math.hypot(a[k + 1] - a[k - 6], a[k + 2] - a[k - 5]);
          if (Math.abs(stride - (a[k] - a[k - 7]) * 0.11) > 1.5) return null;
        }
        if (motion[r[4]]?.some(s => s[0] <= t && s[1] > a[j])) return null;
        return [x / len, y / len];
      }
      function baneEffect(out, ev, t, side) {
        const {row: r, kind, extra} = ev,
          [from, , id, mode, target, unit, source, , , normal] = r;
        const c = b.casts[id],
          actor = c[2],
          key = castKey(c),
          a = r[13];
        if (!p.layers.states || !allowedKey(key, actor)) return;
        const point = baneTarget(r, t, side);
        if (kind === 'wake') {
          // The end reason uses private combat facts and appears only at removal.
          const at = extra === '阵亡' ? a.slice(-6, -4) : point;
          if (at && own(target, side) && allowed(p, 'state', sleep))
            out.baneWakes.push({
              key,
              target,
              point: at,
              reason: extra
            });
          return;
        }
        if (kind === 'transfer') {
          if (!point || !allowed(p, 'state', sleep) || !p.layers.flights || !slot(extra[4]) || !slot(target)) return;
          const origin = baneTarget(extra, t, side);
          if (origin && known(extra[4], from, side))
            out.baneTransfers.push({
              key,
              origin,
              point,
              old: extra[4],
              target
            });
          return;
        }
        const elapsed = t - from,
          remaining = Math.max(0, normal - elapsed),
          i = last(a, t, 7);
        const visibleActor = showCast(c, side, t),
          copy = mode === 3;
        if (
          copy &&
          allowed(p, 'state', gripCopy) &&
          i >= 0 &&
          (own(actor, side) ||
            (visible(a[6], side) && visible(a[i + 6], side) && visible(c[4], side) && known(actor, c[0], side)))
        ) {
          const origin = a.slice(i + 4, i + 6);
          out.grips.push({
            key,
            origin,
            source,
            copy,
            portrait: data.heroNames[actor],
            elapsed,
            normal,
            point: allowed(p, 'state', gripped) ? point : null
          });
        }
        if (!point || !allowed(p, 'state', mode < 2 ? baneKinds[mode] : gripped)) return;
        if (mode === 2 && visibleActor && out.channels.some(q => q.cast === id && !q.interrupted)) {
          const origin = hero(actor, t, side);
          if (origin && (own(actor, side) || (visible(a[6], side) && visible(a[i + 6], side))))
            out.grips.push({
              key,
              source,
              copy,
              origin,
              point
            });
        }
        // The victim has one control clock. No information about a hidden
        // emitter's identity, position or interruption is attached to the timer.
        const type = mode === 0 ? 'sleep' : mode === 1 ? 'shield' : 'grip',
          group = unit + ':' + type;
        const prior = out.baneStates.get(group);
        if (prior && prior.remaining >= remaining) return;
        const role = !visibleActor
          ? ''
          : unit === c[5]
            ? '自救'
            : data.teams[actor] === data.teams[target]
              ? '友军'
              : '敌人';
        out.baneStates.set(group, {
          key,
          type,
          target,
          unit,
          point,
          remaining,
          role: mode === 0 ? role : '',
          direction: mode === 0 ? sleepwalk(r, t, side) : null
        });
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
        if (s.bane) return;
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
      function onChannels(r) {
        const end = r[1];
        index.add('channels', r, r[0], end);
        if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
          if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      const active = Symbol('bane events');
      function paintBane(ev, frame) {
        (frame[active] ??= []).push(ev);
        index.request(frame, 'after');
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
        if (baneKinds.includes(r.kind) && !allowedKey(r.kind.startsWith(sleep) ? nightmare : grip)) return;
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
        if (k === nightmare + '_end') return;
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
        if (k === nightmare + '_end' || (k === grip && (!p.layers.states || !alive(c[2], t)))) return;
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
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
          if (targetChannel(k)) {
            cue.bar = true;
            if (k === grip) {
              out.channels.push(cue);
              return;
            }
            cue.target = target;
            cue.targetHandle = c[7];
            if (slot(target)) cue.targetPoint = hero(target, t, side);
            else if (c[7] > 0) {
              const u = !cue.targetPoint && creeps?.(t, p.layers, null, [r[0], r[1], r[2], c[7]])[0];
              if (u) cue.targetPoint = [u.x, u.y];
            }
          }
          out.channels.push(cue);
        }
      }
      function paintInterrupted(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (k === nightmare + '_end' || (k === grip && (!p.layers.states || !alive(c[2], t)))) return;
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        {
          const cue = {
            key: k,
            actor,
            cast: r[2],
            interrupted: true
          };
          if (targetChannel(k)) {
            cue.bar = true;
            cue.reason =
              slot(target) && (k !== grip || known(target, t, side)) && !alive(target, r[1])
                ? 'target_dead'
                : 'interrupted';
          }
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
        if (k === grip) return;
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
        if (k === nightmare + '_end') return;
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
        if (k === nightmare + '_end') return;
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
      function after(frame) {
        const {out, t, side} = frame;
        for (const ev of frame[active]) baneEffect(out, ev, t, side);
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
          bane: paintBane,
          wake: paintBane,
          transfer: paintBane,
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
        after,
        missed: {
          channels: acceptChannel
        }
      };
    }
    return {
      validateEvidence,
      defaultSkill,
      defaultState,
      stateCategory,
      open
    };
  }
);
