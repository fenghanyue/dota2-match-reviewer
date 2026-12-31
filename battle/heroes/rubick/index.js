register(
  'rubick',
  {
    fields: ['fadeBolts', 'spellSteals'],
    staticEffects: [[6, 'modifier_rubick_telekinesis', ['升空', 'rubick_telekinesis', false], 'actor']],
    outputs: [
      [44, 'spellSteals', 'list'],
      [45, 'fadeBolts', 'list'],
      [46, 'lifts', 'list']
    ]
  },
  ({validKey, finite}) => {
    const lift = 'rubick_telekinesis';
    const land = lift + '_land';
    const fadeBolt = 'rubick_fade_bolt';
    const steal = 'rubick_spell_steal';
    const liftMod = 'modifier_' + lift;
    const landButton = k => k === land || k === land + '_self';
    const rubickAux = k =>
      /^modifier_rubick_(?:curiosity|fade_bolt|spell_steal|arcane_supremacy|telekinesis_stun)/.test(k);
    function validateEvidence({raw, fail, records, ref, stamp}) {
      for (const [field, width, ability] of [
        ['fadeBolts', 12, fadeBolt],
        ['spellSteals', 6, steal]
      ]) {
        const rows = raw[field];
        if (rows === undefined) continue;
        if (!records(rows)) fail(field);
        const handle = h => h > 0 && h < 16777215;
        for (let i = 0; i < rows.length; i++) {
          const r = rows[i];
          if (
            !Array.isArray(r) ||
            r.length !== width ||
            !r.every(x => x === (x | 0)) ||
            !stamp(r[0]) ||
            !ref(r[1], raw.casts)
          )
            fail(field, i);
          const c = raw.casts[r[1]];
          if (raw.names[c[1]] !== ability || r[0] < c[0] || !handle(r[3])) fail(field, i);
          if (ability === steal) {
            if (!ref(r[2], raw.names) || r[4] <= 0 || r[5] <= 0) fail(field, i);
          } else if (
            !handle(r[2]) ||
            r[2] === r[3] ||
            r.slice(4, 6).some(j => j !== -1 && !ref(j, raw.life)) ||
            r.slice(6, 10).some(x => x <= 0 || x >= 32768) ||
            r.slice(10).some(m => m < 0 || m > 15)
          )
            fail(field, i);
        }
      }
    }
    const recommended = new Set(['rubick_fade_bolt', 'rubick_spell_steal', 'rubick_telekinesis']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_rubick_telekinesis') return 'control';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'modifier_rubick_telekinesis_stun') return 'stun';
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
    const hideButton = k => landButton(k);
    const hideOption = s => rubickAux(s.kind);
    // Per-cast handles survive a lost spell or a changed slot.
    const isStolen = c => !!c && (c[10] & 33) === 1 && c[5] > 0 && c[5] < 16777215 && c[6] > 0 && c[6] < 16777215;
    function open({
      b,
      data,
      last,
      index,
      creeps,
      rows,
      castKey,
      slot,
      own,
      visible,
      knownDuring,
      p,
      known,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      hero,
      cfg,
      worldPoint,
      allowed,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      decode,
      sample,
      bearer
    }) {
      const castDuration = () => 760;
      // Acquisition is an event, not a held-ability interval. The result
      // is keyed by the cast, independent of any later changes in either slot.
      const acquisitions = new Map(),
        liftRegions = new Map();
      for (const r of b?.spellSteals || []) {
        const c = b.casts[r[1]];
        if (acquisitions.has(r[1]) || data.heroNames[c[2]] !== 'rubick' || r[0] - c[0] > 5000) continue;
        const life = b.life[c[2]],
          i = last(life, r[0]);
        const death = i >= 0 ? (life[i + 2] ?? Infinity) : Infinity;
        acquisitions.set(r[1], r[0]);
        index.before('regions', 250, 'acquire', r, r[0], Math.min(death, r[0] + castDuration(steal)), c);
      }
      const creepAt = (handle, t) =>
        creeps?.(
          t,
          {
            lanes: true,
            neutrals: true
          },
          null,
          [t, 0, 0, handle]
        )?.[0];
      const priorHop = new Map();
      for (const r of b?.fadeBolts || []) {
        // The target can die on this tick. Keep its category for the next
        // particle's fixed launch point without reacquiring a later lifetime.
        const prev = priorHop.get(r[1]);
        const source = prev?.target === r[2] ? prev.kind : null;
        const kind = r[5] >= 0 ? null : (creepAt(r[3], r[0]) ?? creepAt(r[3], r[0] - 1))?.kind;
        priorHop.set(r[1], {
          target: r[3],
          kind
        });
        index.before('regions', 250, 'fadeBolt', r, r[0], r[0] + 470, {
          source,
          kind
        });
      }
      for (const r of rows.regions)
        if (castKey(b.casts[r[2]]) === lift && r[9] & 8 && !(r[9] & 2048)) liftRegions.set(r[2], r);
      function rubickTarget(j, handle, mask, from, t, side, hop = false, kind = null) {
        if (slot(j)) return own(j, side) || (visible(mask, side) && knownDuring(j, from, t, side));
        if (hop)
          return kind == null
            ? side === 'all'
            : (kind < 4 ? p.layers.lanes : p.layers.neutrals) && (side === 'all' || visible(mask, side));
        const unit = creepAt(handle, from);
        if (!unit) return side === 'all'; // no team inference for unseen summons or illusions
        if (!(unit.kind < 4 ? p.layers.lanes : p.layers.neutrals)) return false;
        return side === 'all' || (visible(mask, side) && !!creeps(t, p.layers, null, [from, 0, 0, handle]).length);
      }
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
        if (castKey(b.casts[r[2]]) === lift) {
          if (r[9] & 8) {
            if (r[9] & 2048) index.add('landing', r, r[0], r[0] + 420, liftRegions.get(r[2]));
            else index.add('lift', r, r[0], r[1]);
          }
          return;
        }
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
      function paintAcquire(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const actor = extra[2];
        if (allowedKey(steal) && own(actor, side) && hero(actor, t, side) && hero(actor, from, side))
          out.spellSteals.push({
            actor,
            cast: r[1],
            key: cfg(r[2]),
            at: from
          });
      }
      function paintFadeBolt(ev, frame) {
        const {row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[1]],
          actor = c[2];
        if (
          !p.layers.flights ||
          !allowedKey(fadeBolt) ||
          !showCast(c, side, t) ||
          !known(actor, from, side) ||
          !rubickTarget(r[4], r[2], r[10], from, t, side, true, extra.source) ||
          !rubickTarget(r[5], r[3], r[11], from, t, side, true, extra.kind)
        )
          return;
        out.fadeBolts.push({
          actor,
          cast: r[1],
          source: r[2],
          target: r[3],
          origin: r.slice(6, 8),
          dest: r.slice(8, 10),
          sourceSlot: r[4],
          targetSlot: r[5],
          sourceWild: extra.source >= 4,
          targetWild: extra.kind >= 4,
          at: from,
          phase: (t - from) / (end - from)
        });
      }
      function paintLift(ev, frame) {
        const {kind, row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          actor = c[2],
          target = c[7] === r[3] ? c[3] : -1,
          landed = kind === 'landing';
        if (
          !allowedKey(lift) ||
          !showCast(c, side, t) ||
          !known(actor, from, side) ||
          !rubickTarget(target, r[3], r[8], from, t, side) ||
          !worldPoint(r.slice(4, 6))
        )
          return;
        const z = landed ? extra : r,
          i = z ? last(z[11], t, 4) : -1;
        if (!own(target, side) && i >= 0 && !visible(z[11][i + 3], side)) return;
        const point = landed || i < 0 ? r.slice(4, 6) : z[11].slice(i + 1, i + 3);
        const cue = {
          actor,
          target,
          cast: r[2],
          handle: r[3],
          point,
          landed
        };
        const canTrace =
          z &&
          z[3] === r[3] &&
          z[15] === r[15] &&
          p.layers.flights &&
          own(actor, side) &&
          rubickTarget(target, z[3], z[8], z[0], t, side);
        if (landed) {
          if (p.layers.areas && r[6] > 0 && r[6] <= 2000) {
            cue.radius = r[6];
            cue.phase = (t - from) / (end - from);
          }
          if (canTrace && Math.hypot(point[0] - z[4], point[1] - z[5]) >= 8) cue.origin = z.slice(4, 6);
        } else {
          if (slot(target) && !hero(target, t, side)) return;
          const m = last(r[12], t, 4);
          let stop = from + r[7];
          if (m >= 0) {
            // Ally throws advertise a fresh delay when the landing point is set.
            const team = slot(target) ? data.teams[target] : creepAt(r[3], from)?.team;
            if (team === data.teams[actor]) stop = r[12][m] + r[12][m + 3];
            if (canTrace && worldPoint(r[12].slice(m + 1, m + 3))) cue.aim = r[12].slice(m + 1, m + 3);
          }
          if (p.layers.states && allowed(p, 'state', liftMod)) {
            const remaining = Math.max(1, stop - t);
            if (slot(target))
              out.skillTimers.set(target + ':' + liftMod, {
                key: lift,
                label: '升空',
                caption: true,
                target,
                from,
                remaining
              });
            else cue.remaining = remaining;
          }
        }
        if (cue.aim || cue.origin || cue.radius || cue.remaining) out.lifts.push(cue);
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
        const {kind, row: r, from} = ev;
        const {out, t, side} = frame;
        if (kind === 'state' && r.skill === lift) {
          const state = r.kind === liftMod + '_stun' ? liftMod : r.kind;
          if (
            (state === liftMod || state === 'modifier_stunned') &&
            p.layers.states &&
            allowedKey(lift) &&
            allowed(p, 'state', state, r.flags) &&
            stateAllowed(r, side, t) &&
            (own(r.target, side) || sourceKnown(r, side, t))
          ) {
            const id = r.target + ':' + state;
            const prior = out.skillTimers.get(id);
            if (!prior || (r.kind === liftMod && prior.label === '眩晕'))
              out.skillTimers.set(id, {
                key: lift,
                label: r.kind === liftMod ? '升空' : '眩晕',
                caption: true,
                target: r.target,
                from,
                remaining: finite(r.expectedEnd) ? Math.max(1, millis(r.expectedEnd) - t) : 0
              });
          }
          return;
        }
        if ((kind === 'state' || kind === 'purge' || kind === 'controlEnd') && rubickAux(r.kind)) return;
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
        if (landButton(k) || (k === steal && own(c[2], side) && t >= acquisitions.get(extra))) return;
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
          if (
            (k !== lift || !liftRegions.has(extra)) &&
            (k !== fadeBolt || !b.fadeBolts) &&
            t >= aimAt &&
            actor !== target
          ) {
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
        if (k === steal && r[6] >= 0 && (t < b.casts[r[6]][0] || t >= acquisitions.get(r[6]))) return;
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
        if (k === lift) return;
        if (
          k === fadeBolt &&
          out.fadeBolts.some(f => f.actor === r[2] && f.target === r[8] && Math.abs(f.at - from) <= 70)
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
          acquire: paintAcquire,
          fadeBolt: paintFadeBolt,
          lift: paintLift,
          landing: paintLift,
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
      defaultState,
      stateCategory,
      hideOption,
      isStolen,
      open
    };
  }
);
