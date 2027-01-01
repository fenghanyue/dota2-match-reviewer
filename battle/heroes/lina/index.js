register(
  'lina',
  {
    staticEffects: [[51, 'modifier_lina_flame_cloak', ['腾焰斗篷', 'lina_flame_cloak', true]]]
  },
  ({validKey, finite}) => {
    const dragon = 'lina_dragon_slave';
    const strikeArray = 'lina_light_strike_array';
    const laguna = 'lina_laguna_blade';
    const flameCloak = 'lina_flame_cloak';
    const counter = 'antimage_counterspell';
    const recommended = new Set([
      'lina_dragon_slave',
      'lina_flame_cloak',
      'lina_laguna_blade',
      'lina_light_strike_array'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_lina_flame_cloak') return 'buff';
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
    const timersBySkill = new Map([
      [
        'lina_light_strike_array',
        {
          kind: 'modifier_stunned',
          detail: 'lina-stun',
          label: '光击阵 · 眩晕',
          stun: true
        }
      ]
    ]);
    function timedState(skill, kind) {
      const spec = timersBySkill.get(skill);
      return spec?.kind === kind ? spec : null;
    }
    const timers = new Map([['modifier_lina_flame_cloak', ['lina_flame_cloak', '腾焰斗篷', 'buff']]]);
    function open({
      policy,
      b,
      data,
      millis,
      rows,
      cfg,
      castKey,
      Intervals,
      slot,
      index,
      visible,
      known,
      frames,
      same,
      allowedKey,
      showCast,
      enhanced,
      worldPoint,
      p,
      own,
      hero,
      allowed,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      decode,
      last,
      sample,
      bearer
    }) {
      policy.status((s, side, t) => !s.nonPiercingImmunity?.some(([from, end]) => from <= t && t < end));
      const linaEffects = new Set(),
        legacyLaguna = new Set(),
        legacyWaves = new Map();
      const directLina = b?.diagnostics?.linaEvidence === 1;
      if (!directLina && b?.names.includes(laguna))
        for (const e of data.events || []) {
          if (e[2] === 'modifier_remove' && e[5] === 'modifier_' + laguna && e[9] === laguna)
            legacyLaguna.add([millis(e[1]), Replay.key(e[3]), Replay.key(e[4])].join('/'));
        }
      if (!directLina && b?.names.includes(dragon))
        for (const f of rows.flights) {
          if (cfg(f[2]) !== dragon || f[5] !== 2 || castKey(b.casts[f[6]]) !== dragon) continue;
          if (!legacyWaves.has(f[3])) legacyWaves.set(f[3], new Intervals());
          legacyWaves.get(f[3]).add('wave', f, f[0], f[1] + 1);
        }
      const exactTimers = new Set();
      for (const [offset, r] of rows.linkEntries) {
        const kind = cfg(r[2]),
          key = cfg(r[8]),
          target = r[1],
          actor = r[3];
        if (key === flameCloak && (actor !== target || r[6] !== r[7] || !(r[5] > 0))) continue;
        if (
          !timers.has(kind) ||
          timers.get(kind)[0] !== key ||
          !slot(actor) ||
          !slot(target) ||
          !Number.isInteger(r[12]) ||
          ![r[6], r[7], r[11]].every(h => Number.isInteger(h) && h > 0 && h < 16777215)
        )
          continue;
        const end = r[9] === -1 ? millis(data.duration) + 1 : r[9];
        if (!Number.isInteger(end) || end <= r[0]) continue;
        exactTimers.add(target + ':' + kind);
        index.before('statuses', 110, 'timer', r, r[0], end, kind, 'links', offset);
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
        {
          const c = b.casts[r[2]],
            key = castKey(c);
          if (key === strikeArray) {
            // The entity identifies the landing site. Only its release particle
            // authorizes a flash. Never use a later particle to size the warning.
            if (!slot(c[2]) || !(r[9] & 1) || !worldPoint(r.slice(4, 6))) return;
            const burst = !!(r[9] & 1024) && r[18] >= c[0] && r[6] > 0 && r[6] < 4000;
            const start = Math.max(c[0], r[0], r[14]),
              stop = burst ? r[18] : r[1];
            if (start < stop && r[21] > 0 && r[21] < 4000) {
              index.add('strikeWarning', r, start, stop, c);
              linaEffects.add(r[2]);
            }
            if (burst) {
              index.add('strikeBurst', r, r[18], r[18] + 400, c);
              linaEffects.add(r[2]);
            }
            return;
          }
          if (key === laguna) {
            const reflected = cfg(r[25]) === counter || cfg(r[25]) === 'item_lotus_orb';
            if (
              r[13] === 3 &&
              slot(c[2]) &&
              r[3] > 0 &&
              (reflected ? r[3] === c[5] && slot(c[3]) : !c[7] || r[3] === c[7]) &&
              worldPoint(r.slice(4, 6)) &&
              worldPoint(r.slice(16, 18))
            ) {
              const start = Math.max(c[0], r[0]);
              index.add('laguna', r, start, r[1] > start ? r[1] : start + 250, reflected);
              linaEffects.add(r[2]);
            }
            return;
          }
        }
        index.add('regions', r, r[0], r[1]);
        // A terminal particle proves an effect at a point; it does not
        // prolong the warning or identify any particular victim.
        if (r[9] & 2048) {
          index.add('impact', r, r[0], r[0] + 275);
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onFlights(r) {
        if (cfg(r[2]) === dragon) {
          const c = b.casts[r[6]];
          if (
            castKey(c) !== dragon ||
            r[5] !== 2 ||
            r[4] !== -1 ||
            r[3] !== c[2] ||
            r[7] !== c[5] ||
            !(r[16] > 0 && r[18] > 0 && r[19] > 0 && r[1] > c[0]) ||
            !worldPoint(r.slice(10, 12))
          )
            return;
          linaEffects.add(r[6]);
        }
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
      function paintStrikeWarning(ev, frame) {
        const {kind, row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const c = extra,
          actor = c[2],
          warning = kind === 'strikeWarning';
        if (
          !p.layers.areas ||
          !allowedKey(strikeArray) ||
          !showCast(c, side, t) ||
          (!own(actor, side) && (warning || !visible(r[8], side) || !known(actor, from, side)))
        )
          return;
        out.areas.push({
          key: strikeArray,
          actor,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          radius: warning ? r[21] : r[6],
          warning,
          from,
          phase: (t - from) / (end - from)
        });
      }
      function paintLaguna(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          reflected = extra,
          actor = reflected ? c[3] : c[2],
          target = reflected ? c[2] : c[3];
        if (
          !p.layers.flights ||
          !allowedKey(laguna) ||
          !showCast(c, side, t) ||
          !hero(actor, t, side) ||
          (slot(target) && !hero(target, t, side))
        )
          return;
        if (
          side !== 'all' &&
          (!c[7] ||
            !slot(c[3]) ||
            !visible(r[8], side) ||
            !known(c[3], c[0], side) ||
            !known(c[3], from, side) ||
            !known(c[3], t, side))
        )
          return;
        out.areas.push({
          key: laguna,
          actor,
          target,
          cast: r[2],
          owner: r[3],
          point: r.slice(4, 6),
          axis: r.slice(16, 18),
          radius: 0,
          reflected,
          from
        });
      }
      function paintTimer(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        const target = r[1],
          actor = r[3],
          [key, label] = timers.get(extra);
        if (
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', extra) ||
          !hero(target, t, side) ||
          (!own(target, side) && (!visible(r[12], side) || !known(target, from, side))) ||
          (!own(actor, side) && (!known(actor, from, side) || !known(actor, t, side)))
        )
          return;
        const id = target + ':' + extra,
          old = out.skillTimers.get(id);
        const remaining = Math.max(0, r[10] - (t - from));
        if (!old || old.from <= from)
          out.skillTimers.set(id, {
            key,
            label,
            target,
            from,
            remaining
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
        const {kind, row: r, from} = ev;
        const {out, t, side} = frame;
        if (
          kind === 'state' &&
          (r.kind === 'modifier_' + laguna || r.skill === 'lina_slow_burn' || r.skill === 'lina_fiery_soul')
        )
          return;
        if (kind === 'state' && r.skill === flameCloak && r.kind === 'modifier_' + r.skill) {
          const id = r.target + ':' + r.kind;
          if (
            !exactTimers.has(id) &&
            p.layers.states &&
            allowedKey(r.skill) &&
            allowed(p, 'state', r.kind) &&
            stateAllowed(r, side, t) &&
            sourceKnown(r, side, t)
          )
            out.skillTimers.set(id, {
              key: r.skill,
              label: timers.get(r.kind)[1],
              target: r.target,
              from,
              remaining: finite(r.expectedEnd) ? Math.max(0, millis(r.expectedEnd) - t) : 0
            });
          return;
        }
        if (kind === 'state' && exactTimers.has(r.target + ':' + r.kind)) return;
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
        const timed = timedState(r.skill, r.kind);
        if (timed) {
          if (!allowedKey(r.skill) || (!reveal && !timed.stun)) return;
          mark.label = !reveal ? '眩晕' : timed.label;
          mark.detail = timed.detail;
          if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
            mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
          const old = holder.findIndex(m => m.detail === mark.detail);
          if (old < 0) holder.push(mark);
          else if (Number(mark.remaining || 0) >= Number(holder[old].remaining || 0)) holder[old] = mark;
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
        if (linaEffects.has(extra) || k === flameCloak || k === 'lina_fiery_soul' || k === 'lina_slow_burn') return;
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
          if (k === laguna || k === dragon || k === strikeArray) aim = null;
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
        if (k === dragon && r[6] >= 0 && t < b.casts[r[6]][0]) return;
        const gushCast = k === dragon && r[5] === 2 && r[4] === -1 && r[6] >= 0 ? b.casts[r[6]] : null;
        const ownGush =
          gushCast &&
          castKey(gushCast) === k &&
          r[3] === gushCast[2] &&
          r[7] === gushCast[5] &&
          same(r[3], side) &&
          showCast(gushCast, side, t);
        if (side !== 'all' && !ownTracked && !ownGush) return;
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
        if (k === strikeArray || k === flameCloak || k === 'lina_slow_burn' || k === 'lina_fiery_soul') return;
        if (k === dragon || k === laguna) {
          const cast = b.casts[r[13]],
            target = r[3],
            actor = r[2];
          if (
            !directLina &&
            (k === dragon
              ? !legacyWaves.get(actor)?.at(from).length
              : !legacyLaguna.has([from, data.heroNames[actor], data.heroNames[target]].join('/')))
          )
            return;
          if (
            !p.layers.flights ||
            !allowedKey(k) ||
            !(r[9] > 0) ||
            !slot(r[2]) ||
            (directLina && castKey(cast) !== k) ||
            ((k === dragon || side !== 'all' || !directLina) && (!slot(r[3]) || r[12] & (32 | 128))) ||
            !visible(r[4], side) ||
            !known(r[2], from, side) ||
            !known(r[2], t, side) ||
            !known(r[3], from, side) ||
            !known(r[3], t, side) ||
            !worldPoint(r.slice(5, 7)) ||
            out.hits.some(h => h.key === k && h.actor === r[2] && h.handle === r[8] && h.at === from)
          )
            return;
          out.hits.push({
            key: k,
            actor: r[2],
            target: r[3],
            handle: r[8],
            point: r.slice(5, 7),
            at: from,
            amount: r[9],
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
          strikeWarning: paintStrikeWarning,
          strikeBurst: paintStrikeWarning,
          laguna: paintLaguna,
          timer: paintTimer,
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
      defaultSkill,
      defaultState,
      stateCategory,
      timedState,
      open
    };
  }
);
