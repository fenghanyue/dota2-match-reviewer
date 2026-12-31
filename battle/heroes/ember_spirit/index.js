register(
  'ember_spirit',
  {
    fields: ['remnants'],
    outputs: [
      [36, 'remnants', 'list'],
      [37, 'bursts', 'list'],
      [38, 'chains', 'list']
    ]
  },
  ({validKey, finite}) => {
    const fist = 'ember_spirit_sleight_of_fist';
    const chains = 'ember_spirit_searing_chains';
    const guard = 'ember_spirit_flame_guard';
    const fire = 'ember_spirit_fire_remnant';
    const activate = 'ember_spirit_activate_fire_remnant';
    const guardMod = 'modifier_' + guard;
    const chainsMod = 'modifier_' + chains;
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.remnants !== undefined) {
        const rows = raw.remnants,
          field = 'remnants';
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (
            !Array.isArray(r) ||
            r.length !== 9 ||
            !r.slice(0, 8).every(Number.isSafeInteger) ||
            !stamp(r[0]) ||
            !stamp(r[1]) ||
            r[1] <= r[0] ||
            r[1] > Math.round(duration * 1000) + 1 ||
            !ref(r[2], raw.life) ||
            r[3] <= 0 ||
            r[3] >= 16777215 ||
            r[4] <= 0 ||
            r[5] <= 0 ||
            r[6] < 0 ||
            r[6] > 2 ||
            r[7] < 0 ||
            r[7] > 1 ||
            !track(r[8], 4) ||
            r[8][0] !== r[0]
          )
            fail(field, i);
          const a = r[8];
          for (let n = 0; n < a.length; n += 4)
            if (a[n] >= r[1] || (n && a[n] <= a[n - 4]) || !Number.isInteger(a[n + 3]) || a[n + 3] < 0 || a[n + 3] > 15)
              fail(field, i);
        }
      }
    }
    const recommended = new Set([
      'ember_spirit_activate_fire_remnant',
      'ember_spirit_fire_remnant',
      'ember_spirit_flame_guard',
      'ember_spirit_searing_chains',
      'ember_spirit_sleight_of_fist'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_ember_spirit_flame_guard') return 'buff';
      if (k === 'modifier_ember_spirit_searing_chains') return 'root';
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
      Intervals,
      policy,
      own,
      visible,
      b,
      index,
      paths,
      same,
      sample,
      last,
      slot,
      known,
      frames,
      millis,
      allowedKey,
      castKey,
      showCast,
      cfg,
      worldPoint,
      enhanced,
      data,
      p,
      alive,
      statuses,
      stateAllowed,
      hero,
      allowed,
      sourceKnown,
      priority,
      facts,
      decode,
      bearer
    }) {
      policy.status((s, side, t) => !s.nonPiercingImmunity?.some(([from, end]) => from <= t && t < end));
      const steps = new Intervals();
      policy.marker((j, t, side) => {
        const step = steps.at(t).find(({row}) => row[2] === j);
        if (step) {
          const r = step.row;
          if (step.kind === 'cast') return own(j, side) || visible(r[4], side) ? r.slice(13, 15) : null;
          if (!own(j, side) && !visible(r[10], side)) return null;
          return step.kind === 'landing' ? r.slice(8, 10) : r.slice(6, 8);
        }
      });
      for (const r of b?.remnants || []) index.before('phases', 30, 'remnant', r, r[0], r[1] + (r[7] ? 350 : 0));
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source]) {
        return source !== -3 && end - from < normal - 80;
      }
      function windTrails(j, start, now, side, dashing = false) {
        const path = paths?.[j];
        if (!path?.length || (side !== 'all' && !same(j, side))) return [];
        const at = sample(path, start),
          trails = at ? [[at]] : [];
        for (let i = last(path, start, 4) + 4; i < path.length && path[i] <= now; i += 4) {
          // Fast remnant travel exceeds the ordinary walk threshold. Join
          // consecutive observed dash samples only, never a gap or a teleport.
          const fast =
            dashing &&
            i >= 4 &&
            path[i] - path[i - 4] <= 70 &&
            Math.hypot(path[i + 1] - path[i - 3], path[i + 2] - path[i - 2]) <= 520;
          if ((path[i + 3] && !fast) || !trails.length) trails.push([]);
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
      function onPhases(r) {
        const key = cfg(r[3]);
        if (key === fist && r[12] === 1) steps.add('step', r, r[0], r[1]);
        // On a return packet the combat log can precede the ordinary path
        // sample by one server tick. Only bridge to the identical next point.
        if ((key === activate || (key === fist && r[12] === 0)) && worldPoint(r.slice(8, 10))) {
          const path = paths[r[2]],
            i = last(path, r[1], 4) + 4;
          if (path[i] <= r[1] + 35 && path[i + 1] === r[8] && path[i + 2] === r[9])
            steps.add('landing', r, r[1], path[i]);
        }
        const hold =
          key === activate
            ? 450
            : key === chains
              ? 319
              : key === fist
                ? r[12] === 0
                  ? 220
                  : r[12] === 1
                    ? 0
                    : 129
                : 0;
        index.add('phase', r, r[0], r[1] + hold, key);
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
        // A regular Chains cast can also land between ordinary path samples.
        // Give the packet position priority at that instant only. During
        // Sleight the held position above is authoritative.
        if (
          b.phases &&
          castKey(c) === chains &&
          data.heroNames[c[2]] === 'ember_spirit' &&
          c[5] > 0 &&
          worldPoint(c.slice(13, 15)) &&
          !steps.at(at).some(e => e.row[2] === c[2])
        )
          steps.add('cast', c, at, at + 1);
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
      function paintRemnant(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        const [start, stop, actor, handle, , normal, source, consumed, path] = r;
        if (!own(actor, side) || !p.layers.areas) return;
        const i = last(path, Math.min(t, stop - 1), 4);
        if (i < 0) return;
        const point = path.slice(i + 1, i + 3);
        if (t >= stop) {
          if (consumed && allowedKey(activate))
            out.bursts.push({
              point,
              at: stop,
              actor,
              handle,
              radius: 450
            });
        } else if (allowedKey(fire)) {
          const trail = [];
          if (p.layers.flights)
            for (let n = i; n >= 0 && path[n] >= t - 230; n -= 4) trail.unshift(path.slice(n + 1, n + 3));
          out.remnants.push({
            actor,
            handle,
            point,
            trail,
            death: source === 2,
            remaining: Math.max(0, start + normal - t)
          });
        }
      }
      function paintPhase(ev, frame) {
        const {row: r, extra} = ev;
        const {out, t, side} = frame;
        const [start, stop, actor, , handle, target, x, y, tx, ty, mask, normal, detail] = r,
          key = extra;
        if (key === chains) {
          if (
            !p.layers.flights ||
            !allowedKey(key) ||
            !known(actor, start, side) ||
            !known(actor, t, side) ||
            (!own(actor, side) && !visible(mask, side)) ||
            !worldPoint([x, y]) ||
            !worldPoint([tx, ty])
          )
            return;
          if (slot(target)) {
            if (
              !known(target, start, side) ||
              !known(target, t, side) ||
              !alive(target, t) ||
              (!own(target, side) && !visible(mask, side))
            )
              return;
            // The hero and a Tempest Double can share a combat-log name.
            // The first status may be superseded at the very same instant.
            const states = statuses[target].filter(s => s.kind === chainsMod && millis(s.from) === start);
            if (states.length && !states.some(s => millis(s.end) > t && stateAllowed(s, side, t))) return;
          } else if (!own(actor, side) || (side !== 'all' && !visible(mask, side))) return;
          out.chains.push({
            actor,
            target,
            handle,
            from: start,
            origin: [x, y],
            dest: [tx, ty]
          });
          return;
        }
        if (key === fist) {
          if (!allowedKey(key) || !hero(actor, t, side) || !own(actor, side)) return;
          if (detail === 0 && p.layers.areas) {
            if (t < stop)
              out.sleight = {
                actor,
                origin: [x, y],
                point: hero(actor, t, side)
              };
            else if (worldPoint([tx, ty]))
              out.blinks.push({
                actor,
                key,
                point: [tx, ty],
                arrival: true
              });
          } else if (detail === 1 && p.layers.flights && t - start < 155 && worldPoint([tx, ty])) {
            out.trails.push({
              key,
              actor,
              trail: [
                [tx, ty],
                [x, y]
              ]
            });
          } else if (
            detail >= 2 &&
            p.layers.flights &&
            (side === 'all' ||
              (visible(mask, side) && (target < 0 || (known(target, t, side) && known(target, start, side)))))
          ) {
            out.strike = {
              at: start,
              handle,
              target,
              kind: detail,
              point: [tx, ty]
            };
          }
          return;
        }
        if (key === activate) {
          if (!p.layers.flights || !allowedKey(key) || !own(actor, side)) return;
          const ended = t >= stop,
            at = Math.min(t, stop);
          const pieces = windTrails(actor, Math.max(start, at - 600), at, side, true);
          if (ended && pieces.length && worldPoint([tx, ty])) {
            const piece = pieces.at(-1),
              tail = piece.at(-1);
            if (tail && Math.hypot(tx - tail[0], ty - tail[1]) <= 520) piece.push([tx, ty]);
          }
          for (const trail of pieces)
            if (trail.length > 1)
              out.trails.push({
                key,
                actor,
                trail
              });
          if (ended && worldPoint([tx, ty]))
            out.blinks.push({
              key,
              actor,
              point: [tx, ty],
              arrival: true
            });
          return;
        }
        if (key === guard) {
          if (
            allowedKey(key) &&
            hero(actor, t, side) &&
            p.layers.states &&
            allowed(p, 'state', guardMod) &&
            (own(actor, side) || (visible(mask, side) && known(actor, start, side)))
          ) {
            if (!out.badges.has(actor)) out.badges.set(actor, []);
            out.badges.get(actor).push({
              skill: key,
              key: guardMod,
              detail: 'flame-guard',
              rank: 4,
              label: '烈火罩',
              remaining: normal > 0 ? Math.max(0.1, (normal - t + start) / 1000).toFixed(1) : null
            });
          }
          return;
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
          b?.phases &&
          (r.kind === guardMod ||
            r.kind === guardMod + '_debuff' ||
            r.kind.startsWith('modifier_ember_spirit_immolation') ||
            r.kind.startsWith('modifier_' + fist) ||
            r.kind.startsWith('modifier_' + fire))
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
        if (r.kind === chainsMod && r.skill === chains && reveal) {
          if (!allowedKey(r.skill)) return;
          mark.detail = 'searing-chains';
          mark.label = '炎阳索 · 缠绕';
          if (finite(r.expectedEnd)) mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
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
          if (k === activate && b.remnants) aim = null;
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
        const reflected = facts.reflectedHit?.(r, k, side, t, from, end, out.hits);
        if (reflected !== undefined) {
          if (reflected) out.hits.push(reflected);
          return;
        }
        if (k === guard || k === chains || k === fire || k === activate || k === 'ember_spirit_immolation') return;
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
        if (k === guard || k === chains || (k === fire && b.remnants) || (k === activate && b.phases)) return;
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
        if (k === guard || k === chains || (k === fire && b.remnants) || (k === activate && b.phases)) return;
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
          phases: onPhases,
          statuses: onStatuses,
          casts: onCasts,
          actions: onActions,
          regions: onRegions,
          flights: onFlights,
          hits: onHits,
          channels: onChannels
        },
        paint: {
          remnant: paintRemnant,
          phase: paintPhase,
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
          duringDash: (actor, from) =>
            data.heroNames[actor] === 'ember_spirit' && steps.at(from).some(e => e.kind === 'step')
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
