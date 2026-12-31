register(
  'windrunner',
  {
    fields: ['windTargets'],
    outputs: [[47, 'focusTargets', 'list']]
  },
  ({validKey, finite}) => {
    const wrShackle = 'windrunner_shackleshot';
    const powershot = 'windrunner_powershot';
    const windrun = 'windrunner_windrun';
    const gale = 'windrunner_gale_force';
    const focus = 'windrunner_focusfire';
    const wrShackleMod = 'modifier_windrunner_shackle_shot';
    const windrunMod = 'modifier_' + windrun;
    const focusMod = 'modifier_' + focus;
    const wrHidden = s =>
      s.skill === 'windrunner_tailwind' ||
      s.skill === powershot ||
      s.skill === gale ||
      s.kind === 'modifier_windrunner_tailwind_counter' ||
      s.kind === 'modifier_windrunner_powershot_slow';
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.windTargets !== undefined) {
        const rows = raw.windTargets,
          field = 'windTargets',
          handle = h => h > 0 && h < 16777215;
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 11 || !r.slice(0, 10).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, id, type, a, j, first, b, k, second, path] = r,
            c = raw.casts[id];
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            !ref(id, raw.casts) ||
            from < c[0] ||
            !ref(c[2], raw.life) ||
            type < 0 ||
            type > 2 ||
            raw.names[c[1]] !== (type === 2 ? focus : wrShackle) ||
            !handle(a) ||
            first <= 0 ||
            (j !== -1 && !ref(j, raw.life)) ||
            (k !== -1 && !ref(k, raw.life)) ||
            (type === 0 ? b !== 0 || k !== -1 : !handle(b) || a === b) ||
            (type === 1 ? second <= 0 : second !== 0) ||
            (type === 2 ? c[2] !== j || c[5] !== a || c[7] !== b || c[3] !== k : c[7] !== a || c[3] !== j) ||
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
    const recommended = new Set([
      'windrunner_focusfire',
      'windrunner_gale_force',
      'windrunner_powershot',
      'windrunner_shackleshot',
      'windrunner_windrun'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_windrunner_focusfire', 'modifier_windrunner_windrun'].includes(k)) return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (['modifier_windrunner_shackle_shot', 'modifier_windrunner_shackleshot', 'windrunner_shackleshot'].includes(k))
        return 'stun';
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
    const hideOption = s => wrHidden(s);
    function open({
      b,
      statuses,
      data,
      millis,
      slot,
      index,
      rows,
      cfg,
      castKey,
      visible,
      known,
      frames,
      same,
      allowedKey,
      showCast,
      enhanced,
      p,
      allowed,
      stateAllowed,
      last,
      own,
      hero,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      decode,
      sample,
      bearer
    }) {
      // Never keep the rope after either hero was freed. A player slot
      // needs its own native serial; nonheroes use the sampled full handle.
      if (b?.windTargets?.length) {
        const observed = new Map();
        for (const list of statuses)
          for (const s of list)
            if (s.windSerial) {
              const key = s.handle + ':' + s.windSerial;
              if (!observed.has(key)) observed.set(key, []);
              observed.get(key).push(s);
            }
        for (const r of b.windTargets) {
          const [from, end, id, type, a, j, first, h, k, second] = r,
            c = b.casts[id];
          if (Replay.key(data.heroNames[c[2]]) !== 'windrunner') continue;
          // A refresh may preserve the serial while moving the reticle.
          const state = (handle, serial, target) =>
            observed
              .get(handle + ':' + serial)
              ?.find(
                s =>
                  s.target === target &&
                  s.windCaster === c[5] &&
                  s.windButton === c[6] &&
                  millis(s.from) < end &&
                  millis(s.end) > from
              );
          const states = [];
          if (slot(j)) states.push(state(a, first, j));
          if (type === 1 && slot(k)) states.push(state(h, second, k));
          if (states.some(s => !s || s.kind !== (type === 2 ? focusMod : wrShackleMod))) continue;
          index.before(
            'regions',
            10,
            'windTarget',
            r,
            Math.max(from, ...states.map(s => millis(s.from))),
            Math.min(end, ...states.map(s => millis(s.end))),
            states
          );
        }
      }
      const arrows = new Map(),
        shackleImpact = new Map();
      for (const r of rows.flights) {
        const c = b.casts[r[6]];
        if (r[5] === 1 && cfg(r[2]) === wrShackle && castKey(c) === wrShackle && c[5] === r[7] && c[7] === r[8]) {
          // The pursuit estimate can trail the actual control by a packet.
          // Ending a projectile early is safe only for the same primary handle.
          const hit = statuses[r[4]]?.find(
            s => s.skill === wrShackle && s.handle === r[8] && millis(s.from) >= r[0] && millis(s.from) <= r[1] + 70
          );
          shackleImpact.set(r[6], hit ? Math.min(millis(hit.from), r[1]) : r[1]);
        }
        if (r[5] === 2 && cfg(r[2]) === powershot && castKey(c) === powershot && c[5] === r[7] && r[3] === c[2])
          arrows.set(r[6], r[0]);
      }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source, tick, serial]) {
        const c = b.casts[id],
          k = castKey(c),
          tolerance = k === powershot ? 30 : 80;
        if (source === -3 || end - from >= normal - tolerance) return false;
        return true;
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
          if (castKey(b.casts[r[2]]) === powershot) {
            if (endedEarly(r) && !arrows.has(r[2])) index.add('interrupted', r, end, end + 550);
          } else if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      function paintWindTarget(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const [, , cast, type, , source, , handle, target, , path] = r,
          c = b.casts[cast],
          key = castKey(c),
          actor = c[2];
        if (
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', type === 2 ? focusMod : wrShackleMod) ||
          !showCast(c, side, t) ||
          extra.some(s => !stateAllowed(s, side, t))
        )
          return;
        const i = last(path, t, 7);
        if (i < 0) return;
        const endpoint = (j, offset) => {
          if (
            !own(j, side) &&
            (!visible(path[i + offset + 2], side) ||
              !visible(path[offset + 2], side) ||
              (slot(j) && !known(j, from, side)))
          )
            return null;
          return slot(j) ? hero(j, t, side) : path.slice(i + offset, i + offset + 2);
        };
        if (!own(actor, side) && (type === 0 || !known(actor, from, side))) return;
        const origin = endpoint(source, 1);
        // The tree has no point-vision mask. Only draw it on the
        // caster's team or in observer view, with the actual victim.
        const dest = type === 0 ? path.slice(4, 6) : endpoint(target, 4);
        if (!origin || !dest) return;
        if (type === 2)
          out.focusTargets.push({
            key,
            actor,
            cast,
            target,
            handle,
            point: dest
          });
        else
          out.connections.push({
            key,
            actor,
            cast,
            source,
            target,
            handle,
            origin,
            dest,
            from,
            tree: type === 0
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
        if (wrHidden(r)) return;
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
        if (
          ((r.kind === wrShackleMod || r.kind === 'modifier_stunned') && r.skill === wrShackle) ||
          (r.kind === windrunMod && r.skill === windrun) ||
          (r.kind === focusMod && r.skill === focus)
        ) {
          if (!allowedKey(r.skill)) return;
          const stun = r.skill === wrShackle && (r.kind === 'modifier_stunned' || !reveal);
          if (!reveal && !stun) return;
          mark.detail = stun
            ? 'wr-stun'
            : r.skill === wrShackle
              ? 'wr-shackle'
              : r.skill === windrun
                ? 'wr-run'
                : 'wr-focus';
          mark.label = stun ? '眩晕' : r.skill === wrShackle ? '束缚击' : r.skill === windrun ? '风行' : '集中火力';
          if (finite(r.expectedEnd) && (r.windSerial || millis(r.expectedEnd) > t))
            mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
          const old = holder.findIndex(m => m.detail === mark.detail);
          if (old < 0) holder.push(mark);
          else holder[old] = mark;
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
        const spiritCast = facts.projectedCast?.(c, from, t, side);
        if (spiritCast === false) return;
        if (!spiritCast && !showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        const carrier = facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null;
        {
          if (k === wrShackle && t >= shackleImpact.get(extra)) return;
          if (
            k === 'windrunner_tailwind' ||
            ((k === windrun || k === focus) && b.windTargets && Replay.key(data.heroNames[actor]) === 'windrunner')
          )
            return;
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
          if (k !== focus && k !== gale && k !== powershot && t >= aimAt && actor !== target) {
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
          if (k === powershot) cue.charge = true;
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
          if (k === powershot) cue.charge = true;
          out.channels.push(cue);
        }
      }
      function paintFlights(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const k = cfg(r[2]),
          attack = r[5] === 0;
        if (k === wrShackle && t >= shackleImpact.get(r[6])) return;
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
        if (k === focus || k === gale || (k === powershot && (!slot(r[3]) || !(r[9] > 0) || r[12] & (32 | 128))))
          return;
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
            axis: r[16] > 0 && r[17] > 0 && (k !== gale || r[9] & 512) ? r.slice(16, 18) : null,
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
          channels: onChannels
        },
        paint: {
          windTarget: paintWindTarget,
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
        }
      };
    }
    return {
      validateEvidence,
      defaultSkill,
      defaultState,
      stateCategory,
      hideOption,
      open
    };
  }
);
