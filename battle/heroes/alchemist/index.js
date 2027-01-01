register(
  'alchemist',
  {
    staticEffects: [[50, 'modifier_alchemist_chemical_rage', ['化学狂暴', 'alchemist_chemical_rage', true]]]
  },
  ({validKey, finite}) => {
    const alchAcid = 'alchemist_acid_spray';
    const alchMix = 'alchemist_unstable_concoction';
    const alchThrow = alchMix + '_throw';
    const alchRage = 'alchemist_chemical_rage';
    const alchMixMod = 'modifier_' + alchMix;
    const recommended = new Set([
      'alchemist_acid_spray',
      'alchemist_chemical_rage',
      'alchemist_unstable_concoction',
      'alchemist_unstable_concoction_throw'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_alchemist_chemical_rage') return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'alchemist_chemical_rage') return 'buff';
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
        'alchemist_unstable_concoction_throw',
        {
          kind: 'modifier_stunned',
          detail: 'alchemist-stun',
          label: '不稳定化合物 · 眩晕',
          stun: true
        }
      ],
      [
        'alchemist_unstable_concoction',
        {
          kind: 'modifier_stunned',
          detail: 'alchemist-stun',
          label: '不稳定化合物 · 眩晕',
          stun: true
        }
      ]
    ]);
    function timedState(skill, kind) {
      const spec = timersBySkill.get(skill);
      return spec?.kind === kind ? spec : null;
    }
    function panel(keys) {
      keys.add(alchThrow);
    }
    const timers = new Map([['modifier_alchemist_chemical_rage', ['alchemist_chemical_rage', '化学狂暴', 'buff']]]);
    function open({
      slot,
      data,
      rows,
      b,
      cfg,
      castKey,
      millis,
      index,
      statuses,
      worldPoint,
      visible,
      known,
      frames,
      same,
      allowedKey,
      showCast,
      enhanced,
      p,
      hero,
      own,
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
      const alchemist = j => slot(j) && Replay.key(data.heroNames[j]) === 'alchemist';
      const ownSpell = (c, test) => c && test(c[2]) && !(c[10] & (1 | 32 | 256));
      const alchRadii = new Map();
      for (const r of rows.phases) {
        const c = b.casts[r[11]],
          k = cfg(r[3]);
        if (
          [alchMix, alchThrow].includes(k) &&
          castKey(c) === k &&
          r[0] === c[0] &&
          r[1] === r[0] + 1 &&
          r[2] === c[2] &&
          r[4] === c[5] &&
          r[12] >= 250 &&
          r[12] <= 1000
        )
          alchRadii.set(c, r[12]);
      }
      const mixing = rows.casts.filter(c => castKey(c) === alchMix && ownSpell(c, alchemist));
      const thrown = rows.casts.filter(c => castKey(c) === alchThrow && ownSpell(c, alchemist));
      const chemical = new WeakSet(),
        mixStates = new Set(),
        mixEvidence = [],
        liveBrews = new Set();
      const liveUntil = millis(data.duration) + 1;
      function addBrew(begin, start, stop, mask) {
        if (!begin || liveBrews.has(begin) || stop <= start) return;
        const j = begin[2],
          commit = thrown.find(
            c => c[2] === j && c[5] === begin[5] && c[0] >= start && c[0] <= Math.min(stop + 70, start + 5600)
          );
        const end = Math.min(stop, commit?.[0] ?? Infinity, start + 5550);
        if (end <= start) return;
        liveBrews.add(begin);
        mixEvidence.push([start, end, j, begin]);
        index.before(
          'statuses',
          80,
          'alchMix',
          {
            j,
            mask,
            begin,
            cast: b.casts.indexOf(begin)
          },
          start,
          end
        );
        mixStates.add(j);
      }
      for (const r of rows.links) {
        const j = r[1],
          k = cfg(r[2]),
          key = cfg(r[8]);
        if (
          k !== alchMixMod ||
          key !== alchMix ||
          j !== r[3] ||
          !alchemist(j) ||
          r[6] !== r[7] ||
          !(r[6] > 0 && r[11] > 0)
        )
          continue;
        const begin = mixing.findLast(
          c => c[2] === j && c[5] === r[6] && c[6] === r[11] && Math.abs(c[0] - r[0]) <= 100
        );
        addBrew(begin, r[0], r[9] >= 0 ? r[9] : liveUntil, r[12]);
      }
      for (const c of mixing) {
        const state = statuses[c[2]]?.find(
          s =>
            s.kind === alchMixMod &&
            s.skill === alchMix &&
            s.actor === 'alchemist' &&
            !s.stolen &&
            Math.abs(millis(s.from) - c[0]) <= 70
        );
        if (state) addBrew(c, Math.max(c[0], millis(state.from)), millis(state.end), state.mask);
      }
      const mixHits = rows.hits.filter(h => [alchMix, alchThrow].includes(cfg(h[1])) && alchemist(h[2]) && h[9] > 0);
      // A self damage record must belong to the live brew and to Alchemist.
      // A released bottle is never eligible for a self explosion.
      for (const [start, end, j, begin] of mixEvidence) {
        const hit = mixHits.find(
          h =>
            h[2] === j &&
            h[3] === j &&
            h[8] === begin[5] &&
            h[0] >= Math.max(start + 5300, end - 100) &&
            h[0] <= end + 70
        );
        if (!hit || thrown.some(c => c[2] === j && c[5] === begin[5] && c[0] >= start && c[0] <= hit[0])) continue;
        const at = hit[0],
          point = hit.slice(5, 7);
        if (!worldPoint(point)) continue;
        chemical.add(hit);
        index.before(
          'statuses',
          80,
          'alchBurst',
          {
            j,
            point,
            mask: hit[4],
            key: alchMix,
            self: true,
            c: begin,
            cast: b.casts.indexOf(begin),
            radius: alchRadii.get(begin) ?? 250
          },
          at,
          at + 330
        );
      }
      // A tracking projectile plus its confirmed impact on the actual
      // target locates the splash. An incidental secondary hit cannot locate
      // the center, and a disjointed projectile never produces a circle.
      for (const f of rows.flights) {
        const c = b.casts[f[6]];
        if (
          cfg(f[2]) !== alchThrow ||
          f[5] !== 1 ||
          f[15] === 2 ||
          f[15] === 3 ||
          !ownSpell(c, alchemist) ||
          castKey(c) !== alchThrow ||
          f[7] !== c[5] ||
          f[16] !== c[6] ||
          !(f[8] > 0)
        )
          continue;
        const hit = mixHits.find(
          h =>
            cfg(h[1]) === alchThrow &&
            h[2] === c[2] &&
            h[8] === f[8] &&
            Math.abs(h[0] - f[1]) <= 150 &&
            (h[13] === f[6] || h[13] == null || h[13] === -1)
        );
        if (!hit || chemical.has(hit) || !worldPoint(hit.slice(5, 7))) continue;
        chemical.add(hit);
        index.before(
          'statuses',
          80,
          'alchBurst',
          {
            j: c[2],
            point: hit.slice(5, 7),
            mask: hit[4],
            key: alchThrow,
            target: hit[3],
            c,
            cast: f[6],
            radius: alchRadii.get(c) ?? 250
          },
          hit[0],
          hit[0] + 330
        );
      }
      const exactTimers = new Set();
      for (const [offset, r] of rows.linkEntries) {
        const kind = cfg(r[2]),
          key = cfg(r[8]),
          target = r[1],
          actor = r[3];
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
      function paintAlchMix(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const {j, mask, begin, cast} = r;
        if (
          p.layers.states &&
          allowedKey(alchMix, j, begin) &&
          hero(j, t, side) &&
          showCast(begin, side, t) &&
          (own(j, side) || (visible(mask, side) && known(j, from, side)))
        )
          out.channels.push({
            key: alchMix,
            actor: j,
            cast,
            alch: true,
            elapsed: t - from,
            normal: 5000,
            remaining: Math.max(0, 5500 - (t - from)),
            danger: t - from >= 5000
          });
      }
      function paintAlchBurst(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const {j, point, mask, key, target, c, cast, self, radius} = r;
        if (
          p.layers.areas &&
          allowedKey(key, j, c) &&
          (own(j, side) ||
            (showCast(c, side, t) &&
              visible(mask, side) &&
              known(j, from, side) &&
              known(j, t, side) &&
              (self || (slot(target) && known(target, from, side) && known(target, t, side)))))
        )
          out.areas.push({
            key,
            actor: j,
            cast,
            point,
            radius,
            impact: true,
            self,
            from,
            phase: (t - from) / (end - from)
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
          r.skill === alchRage &&
          r.kind === 'modifier_' + alchRage &&
          alchemist(r.target) &&
          r.actor === 'alchemist'
        ) {
          const id = r.target + ':' + r.kind;
          if (
            !exactTimers.has(id) &&
            p.layers.states &&
            allowedKey(alchRage) &&
            allowed(p, 'state', r.kind, r.flags) &&
            stateAllowed(r, side, t) &&
            hero(r.target, t, side) &&
            (own(r.target, side) || sourceKnown(r, side, t))
          )
            out.skillTimers.set(id, {
              key: alchRage,
              label: '化学狂暴',
              target: r.target,
              from,
              remaining: finite(r.expectedEnd) ? Math.max(0, millis(r.expectedEnd) - t) : 0
            });
          return;
        }
        if (
          kind === 'state' &&
          ((r.kind === alchMixMod && mixStates.has(r.target)) ||
            r.skill === alchAcid ||
            r.skill === 'alchemist_berserk_potion')
        )
          return;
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
        const ownTracked =
          side !== 'all' &&
          r[5] === 1 &&
          (k === alchThrow || reflected) &&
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
        if (k === alchAcid || k === alchMix || k === 'alchemist_berserk_potion') return;
        if (
          k === alchThrow &&
          (!(r[9] > 0) ||
            !slot(r[3]) ||
            r[2] === r[3] ||
            r[12] & 128 ||
            out.hits.some(h => h.key === k && h.actor === r[2] && h.target === r[3] && h.at === from))
        )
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
        const {row: r, from, end} = ev;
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
          if (k === alchAcid) {
            if (r[6] > 0 && worldPoint(r.slice(4, 6)))
              out.areas.push({
                key: k,
                actor,
                cast: r[2],
                owner: r[3],
                point: r.slice(4, 6),
                radius: r[6],
                from,
                remaining: Math.max(0, (r[7] > 0 ? from + r[7] : end) - t)
              });
            return;
          }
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
          alchMix: paintAlchMix,
          alchBurst: paintAlchBurst,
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
      panel,
      open
    };
  }
);
