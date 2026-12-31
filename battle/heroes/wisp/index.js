register(
  'wisp',
  {
    fields: ['ioTethers', 'ioSpirits', 'relocates'],
    outputs: [[21, 'relocates', 'list']]
  },
  ({validKey, finite}) => {
    const ioTether = 'wisp_tether';
    const ioOvercharge = 'wisp_overcharge';
    const relocate = 'wisp_relocate';
    const ioSpirits = 'wisp_spirits';
    const ioRadiusButtons = new Set(['wisp_spirits_in', 'wisp_spirits_out']);
    function validateEvidence({raw, fail, records, stamp, track}) {
      if (raw.ioTethers !== undefined) {
        if (!records(raw.ioTethers)) fail('ioTethers');
        const confirmed = new Map(
            (raw.connections || [])
              .filter(r => raw.names[raw.casts[r[2]]?.[1]] === ioTether)
              .map(r => [r.slice(0, 4).join(':'), r])
          ),
          seen = new Set();
        for (const [i, r] of raw.ioTethers.entries()) {
          if (!Array.isArray(r) || r.length !== 7 || !r.slice(0, 5).every(Number.isInteger)) fail('ioTethers', i);
          const id = r.slice(0, 4).join(':'),
            row = confirmed.get(id);
          if (
            !row ||
            seen.has(id) ||
            r[4] < 0 ||
            r[4] > 2 ||
            !Array.isArray(r[5]) ||
            r[5].length % 2 ||
            !track(r[6], 4) ||
            (row[4] !== -1 && r[6].length) ||
            (!r[5].length && !r[6].length)
          )
            fail('ioTethers', i);
          seen.add(id);
          for (let j = 0, end = r[0]; j < r[5].length; j += 2) {
            const a = r[5][j],
              b = r[5][j + 1];
            if (!stamp(a) || !stamp(b) || a < end || b <= a || b > r[1]) fail('ioTethers', i);
            end = b;
          }
          for (let j = 0; j < r[6].length; j += 4)
            if (
              r[6][j] < r[0] ||
              r[6][j] >= r[1] ||
              !r[6].slice(j + 1, j + 4).every(Number.isInteger) ||
              r[6][j + 1] <= 0 ||
              r[6][j + 1] >= 32768 ||
              r[6][j + 2] <= 0 ||
              r[6][j + 2] >= 32768 ||
              r[6][j + 3] < 0 ||
              r[6][j + 3] > 15
            )
              fail('ioTethers', i);
        }
      }
    }
    const validConnection = (skill, r) => skill === 'wisp_tether' && r[5] > 0 && r[6] > 0;
    const recommended = new Set(['wisp_overcharge', 'wisp_relocate', 'wisp_spirits', 'wisp_tether']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    function panel(keys) {
      for (const k of keys) if (ioRadiusButtons.has(k)) keys.delete(k);
    }
    const hideButton = k => ioRadiusButtons.has(k);
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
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
      b,
      data,
      slot,
      index,
      castKey,
      worldPoint,
      visible,
      known,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      own,
      alive,
      p,
      last,
      hero,
      stateAllowed,
      allowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      creeps,
      decode,
      sample,
      bearer
    }) {
      const ioFacts = new Map((b?.ioTethers || []).map(r => [r.slice(0, 4).join(':'), r]));
      if (b?.ioSpirits !== undefined) {
        const bad = () => {
          throw Error('战斗数据 ioSpirits 损坏，请重新解析');
        };
        if (!Array.isArray(b.ioSpirits) || b.ioSpirits.length > 10000) bad();
        let samples = 0;
        for (const r of b.ioSpirits) {
          if (!Array.isArray(r) || r.length !== 6) bad();
          const [from, end, actor, owner, form, track] = r;
          if (
            !r.slice(0, 5).every(Number.isSafeInteger) ||
            from < 0 ||
            end <= from ||
            end > Math.round(data.duration * 1000) + 1 ||
            !slot(actor) ||
            owner <= 0 ||
            owner >= 16777215 ||
            form < 0 ||
            form > 1 ||
            Replay.key(data.heroNames[actor]) !== 'wisp' ||
            !Array.isArray(track) ||
            track.length < 3 ||
            track.length % 3 ||
            track[0] !== from
          )
            bad();
          let prev = from - 1;
          for (let i = 0; i < track.length; i += 3) {
            const t = track[i],
              r = track[i + 1],
              enemy = track[i + 2];
            if (
              ++samples > 400000 ||
              ![t, r, enemy].every(Number.isSafeInteger) ||
              t <= prev ||
              t >= end ||
              r < 150 ||
              r > 750 ||
              (enemy !== 0 && (enemy < 150 || enemy > 750))
            )
              bad();
            prev = t;
          }
          index.before('regions', 50, 'ioSpirits', r, from, end);
        }
      }
      // A Relocate command point is not a successful displacement. Reserve a
      // single viewer cue for each independently witnessed phase and its own
      // passenger. Old imports without this optional stream keep their cues.
      const exactRelocates = new Set();
      for (const r of Array.isArray(b?.relocates) ? b.relocates : []) {
        if (!Array.isArray(r) || r.length < 18) continue;
        const [start, end, cast, phase, actor, passenger, ox, oy, dx, dy, , , normal] = r,
          c = b.casts[cast];
        if (
          !Number.isInteger(start) ||
          !Number.isInteger(end) ||
          start < 0 ||
          end <= start ||
          ![0, 1, 2, 3].includes(phase) ||
          castKey(c) !== relocate ||
          c[2] !== actor ||
          Replay.key(data.heroNames[actor]) !== 'wisp' ||
          (phase !== 0 && (!worldPoint([ox, oy]) || !worldPoint([dx, dy])))
        )
          continue;
        const pulse = phase === 1 || phase === 3;
        exactRelocates.add(cast);
        index.before('regions', 80, 'ioRelocate', r, start, pulse ? start + 1040 : end);
      }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstConnection = new Map();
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
      function onConnections(r) {
        let end = r[1];
        index.add('connections', r, r[0], end);
        if (!firstConnection.has(r[2])) firstConnection.set(r[2], r[0]);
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
        const hold = 1450;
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
      function paintIoRelocate(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const [start, , cast, phase, actor, passenger, ox, oy, dx, dy, , , normal, , px0, py0, px1, py1] = r;
        if (!own(actor, side) || !allowedKey(relocate, actor) || !alive(actor, t)) return;
        const origin = worldPoint([ox, oy]) ? [ox, oy] : null,
          dest = worldPoint([dx, dy]) ? [dx, dy] : null;
        const confirmed =
          passenger !== actor &&
          slot(passenger) &&
          data.teams[actor] === data.teams[passenger] &&
          worldPoint([px0, py0]) &&
          worldPoint([px1, py1])
            ? passenger
            : null;
        if (phase === 0) {
          // Use a live hero position for the bar. The destination is omitted
          // if the player double-clicked or an order could not be observed.
          out.channels.push({
            key: relocate,
            actor,
            cast,
            dest: p.layers.areas ? dest : null,
            elapsed: t - start,
            normal,
            remaining: normal > 0 ? Math.max(0, normal - t + start) : null
          });
        } else if (phase !== 2 || p.layers.areas) {
          out.relocates.push({
            actor,
            cast,
            phase,
            origin,
            dest,
            passenger: confirmed,
            at: start,
            remaining: phase === 2 && normal > 0 ? Math.max(0, normal - t + start) : null
          });
        }
      }
      function paintIoSpirits(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const actor = r[2],
          track = r[5],
          i = last(track, t, 3);
        if (i < 0 || !p.layers.areas || !allowedKey(ioSpirits, actor)) return;
        const ownOrbit = own(actor, side);
        let radius = ownOrbit ? track[i + 1] : track[i + 2];
        if (!radius) return;
        // Interpolate only adjacent native samples for the caster/all view.
        // A gap, a reset or the opposing side never borrows a future radius.
        if (ownOrbit && i + 3 < track.length) {
          const dt = track[i + 3] - track[i],
            change = track[i + 4] - radius;
          if (dt > 0 && dt <= 70 && Math.abs(change) <= 25) radius += (change * (t - track[i])) / dt;
        }
        const point = hero(actor, t, side);
        if (!point) return;
        out.areas.push({
          key: ioSpirits,
          actor,
          owner: r[3],
          point,
          radius,
          shape: 1,
          orbit: true,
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
        if (k === relocate && exactRelocates.has(extra)) return;
        {
          if (ioRadiusButtons.has(k)) return;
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
          const liveAim = t >= (firstConnection.get(extra) ?? Infinity) && (side === 'all' || same(actor, side));
          if (t >= aimAt && actor !== target && !liveAim) {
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
        if (k === relocate && exactRelocates.has(r[2])) return;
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
        if (k === relocate && exactRelocates.has(r[2])) return;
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
      function paintConnections(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        if (k === relocate && exactRelocates.has(r[2])) return;
        {
          if (side !== 'all' && !same(actor, side)) return;
          const origin = hero(actor, t, side),
            recipient = r[4];
          if (!origin) return;
          let dest;
          const extraIo = k === ioTether ? ioFacts.get(r.slice(0, 4).join(':')) : null;
          if (slot(recipient)) {
            if (known(recipient, from, side)) dest = hero(recipient, t, side);
          } else {
            const u = creeps?.(t, p.layers, null, r)[0];
            if (u) dest = [u.x, u.y];
            else if (extraIo && (extraIo[4] !== 1 || p.layers.lanes) && (extraIo[4] !== 2 || p.layers.neutrals)) {
              const track = extraIo[6],
                i = last(track, t, 4);
              if (i >= 0 && visible(track[i + 3], side)) dest = track.slice(i + 1, i + 3);
            }
          }
          const boost = extraIo && allowedKey(ioOvercharge, actor) ? last(extraIo[5], t, 2) : -1;
          if (dest)
            out.connections.push({
              key: k,
              cast: r[2],
              actor,
              target: recipient,
              handle: r[3],
              origin,
              dest,
              from,
              ally: slot(recipient) && data.teams?.[actor] === data.teams?.[recipient],
              ...(boost >= 0 && t < extraIo[5][boost + 1]
                ? {
                    overcharged: true
                  }
                : {})
            });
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
        if (k === ioSpirits) return;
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
        if (k === relocate && exactRelocates.has(r[2])) return;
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
        const replica = r[9] & 32768 ? cfg(r[25]) : null;
        if (!showCast(c, side, t)) return;
        if (replica) {
          if (!p.layers.states || side !== 'all' || !allowed(p, 'state', replica)) return;
        } else if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        if (k === relocate && exactRelocates.has(r[2])) return;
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
        if (k === relocate && exactRelocates.has(r[2])) return;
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
          connections: onConnections,
          regions: onRegions,
          flights: onFlights,
          hits: onHits,
          moves: onMoves,
          channels: onChannels
        },
        paint: {
          ioRelocate: paintIoRelocate,
          ioSpirits: paintIoSpirits,
          toggle: paintToggle,
          state: paintState,
          purge: paintState,
          action: paintAction,
          cast: paintCast,
          channels: paintChannels,
          interrupted: paintInterrupted,
          connections: paintConnections,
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
      validConnection,
      defaultSkill,
      panel,
      defaultState,
      stateCategory,
      open
    };
  }
);
