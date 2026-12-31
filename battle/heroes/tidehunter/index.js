register(
  'tidehunter',
  {
    fields: ['tideAnchors'],
    omitEffects: [
      'modifier_tidehunter_anchor_smash',
      'modifier_tidehunter_gush',
      'modifier_tidehunter_dead_in_the_water'
    ],
    outputs: [
      [67, 'tideAnchors', 'list'],
      [68, 'krakenPurges', 'list']
    ]
  },
  ({validKey, finite}) => {
    const tide = 'tidehunter_';
    const tideGush = tide + 'gush';
    const tideKraken = tide + 'kraken_shell';
    const tideAnchor = tide + 'anchor_smash';
    const tideRavage = tide + 'ravage';
    const tideDead = tide + 'dead_in_the_water';
    const tideInnate = tide + 'leviathans_catch';
    const tideFish = 'item_tidehunter_fish';
    const tideKrakenBoost = 'modifier_' + tideKraken + '_boost';
    const tideKrakenPurge = tideKraken + '_purge';
    const tideAnchorAuto = tide + 'anchor_hero';
    const tideRavageMod = 'modifier_' + tideRavage;
    const tideDeadMod = 'modifier_' + tideDead;
    const tideHidden = s =>
      s.skill === tideInnate ||
      s.skill === tideFish ||
      s.kind === 'modifier_' + tideGush ||
      s.kind === 'modifier_' + tideAnchor ||
      s.kind === 'modifier_' + tideAnchor + '_caster' ||
      s.kind === 'modifier_tidehunter_smash_attack' ||
      s.kind === 'modifier_' + tideKraken ||
      s.kind === 'modifier_' + tideKraken + '_damage_reduction' ||
      s.kind === tideDeadMod ||
      s.kind === 'modifier_tidehunter_anchor_unit' ||
      /^modifier_tidehunter_leviathans_catch(?:_|$)/.test(s.kind);
    function validateEvidence({raw, duration, fail, records, reserve, ref, stamp}) {
      if (raw.tideAnchors !== undefined) {
        if (!records(raw.tideAnchors)) fail('tideAnchors');
        const point = (x, y) => x > 0 && x < 32768 && y > 0 && y < 32768,
          limit = Math.round(duration * 1000) + 1;
        for (const [i, r] of raw.tideAnchors.entries()) {
          if (
            !Array.isArray(r) ||
            r.length !== 12 ||
            !r.slice(0, 11).every(Number.isInteger) ||
            !stamp(r[0]) ||
            !stamp(r[1]) ||
            r[1] <= r[0] ||
            r[1] > limit ||
            (r[2] !== -1 && !ref(r[2], raw.casts)) ||
            !ref(r[3], raw.life) ||
            !ref(r[4], raw.life) ||
            r[3] === r[4] ||
            r[5] <= 0 ||
            r[5] >= 16777215 ||
            !point(r[6], r[7]) ||
            r[8] < 0 ||
            r[8] > 86500000 ||
            r[9] < 0 ||
            r[9] > 15 ||
            r[10] < 0 ||
            r[10] > 15 ||
            !Array.isArray(r[11]) ||
            !r[11].length ||
            r[11].length % 5
          )
            fail('tideAnchors', i);
          const a = r[11];
          if (!reserve(a.length / 5)) fail('tideAnchors', i);
          for (let j = 0, prev = r[0] - 1; j < a.length; j += 5) {
            const t = a[j],
              px = a[j + 1],
              py = a[j + 2],
              m = a[j + 3],
              hp = a[j + 4];
            if (
              !a.slice(j, j + 5).every(Number.isInteger) ||
              t <= prev ||
              t >= r[1] ||
              (j === 0 && t !== r[0]) ||
              !point(px, py) ||
              m < 0 ||
              m > 15 ||
              hp < 1 ||
              hp > 16
            )
              fail('tideAnchors', i);
            prev = t;
          }
        }
      }
    }
    const recommended = new Set([
      'tidehunter_anchor_smash',
      'tidehunter_dead_in_the_water',
      'tidehunter_gush',
      'tidehunter_kraken_shell',
      'tidehunter_ravage'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_tidehunter_kraken_shell_boost') return 'buff';
      if (k === 'modifier_tidehunter_ravage') return 'stun';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'tidehunter_ravage') return 'stun';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (/ravage$/.test(k)) return 'stun';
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
    const permit = k => !(k === tideInnate);
    function panel(keys) {
      for (const k of keys) if (k === tideInnate) keys.delete(k);
    }
    const hideButton = k => k === tideInnate;
    const hideOption = s => tideHidden(s);
    function open({
      policy,
      b,
      index,
      rows,
      cfg,
      slot,
      visible,
      known,
      frames,
      same,
      millis,
      allowedKey,
      castKey,
      showCast,
      enhanced,
      data,
      p,
      last,
      own,
      hero,
      alive,
      stateAllowed,
      allowed,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      decode,
      sample,
      bearer
    }) {
      policy.status((s, side, t) => !s.nonPiercingImmunity?.some(([from, end]) => from <= t && t < end));
      for (const r of b?.tideAnchors || []) index.before('regions', 120, 'tideAnchor', r, r[0], r[1]);
      for (const r of rows.links) {
        const mod = cfg(r[2]),
          sk = cfg(r[8]),
          actor = r[1],
          from = r[0];
        if (mod === tideKrakenPurge && sk === tideKraken && slot(actor) && r[3] === actor && r[6] > 0 && r[6] === r[7])
          index.before('regions', 120, 'tideKrakenPurge', r, from, from + 900);
        else if (
          mod === tideAnchorAuto &&
          sk === tideAnchor &&
          slot(actor) &&
          r[3] === actor &&
          r[6] > 0 &&
          r[6] === r[7] &&
          r[13] >= 300 &&
          r[13] <= 2000
        )
          index.before('regions', 120, 'tideAnchorAuto', r, from, from + 275);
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
      function paintTideAnchor(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const [, , castId, actor, target, handle, , , normal, anchorMask, targetMask, track] = r;
        if (!p.layers.areas || !allowedKey(tideDead, actor)) return;
        const i = last(track, t, 5);
        if (i < 0) return;
        const point = [track[i + 1], track[i + 2]],
          mask = track[i + 3],
          hp = track[i + 4];
        const ownCast = own(actor, side),
          ownTarget = own(target, side);
        if (!ownCast && !visible(mask, side)) return;
        const targetPoint = hero(target, t, side);
        const showTimer =
          (ownCast || ownTarget || (visible(anchorMask, side) && visible(targetMask, side))) && normal > 0;
        const remaining = showTimer ? Math.max(0, normal - (t - from)) : 0;
        out.tideAnchors.push({
          key: tideDead,
          cast: castId,
          actor,
          target: targetPoint ? target : -1,
          handle,
          point,
          targetPoint: targetPoint || null,
          hp,
          maxHp: 16,
          remaining,
          normal: showTimer ? normal : 0,
          from
        });
      }
      function paintTideKrakenPurge(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const actor = r[1],
          mask = r[12];
        if (!p.layers.states || !allowedKey(tideKraken, actor) || !alive(actor, t) || !known(actor, t, side)) return;
        if (!own(actor, side) && (!visible(mask, side) || !known(actor, from, side))) return;
        const entry = {
          key: tideKraken,
          actor,
          at: from,
          purged: !!r[13],
          phase: (t - from) / (end - from)
        };
        const prev = out.krakenPurges.findIndex(q => q.actor === actor);
        if (prev < 0) out.krakenPurges.push(entry);
        else if (from >= out.krakenPurges[prev].at) out.krakenPurges[prev] = entry;
      }
      function paintTideAnchorAuto(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const actor = r[1],
          radius = r[13],
          mask = r[12];
        if (!p.layers.areas || !allowedKey(tideAnchor, actor)) return;
        if (!own(actor, side) && (!visible(mask, side) || !known(actor, from, side) || !known(actor, t, side))) return;
        const point = hero(actor, from, side) ?? hero(actor, t, side);
        if (!point) return;
        if (!out.areas.some(a => a.key === tideAnchor && a.actor === actor && Math.abs(a.from - from) <= 70))
          out.areas.push({
            key: tideAnchor,
            actor,
            cast: -1,
            owner: r[6],
            point,
            radius,
            impact: true,
            auto: true,
            phase: (t - from) / (end - from),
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
        if (tideHidden(r)) return;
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
        if (r.kind === tideKrakenBoost && r.skill === tideKraken) {
          if (!reveal || !allowedKey(tideKraken)) return;
          mark.detail = 'tide-kraken';
          mark.label = '海妖外壳';
          if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
            mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
          const previous = holder.findIndex(m => m.detail === mark.detail);
          if (previous < 0) holder.push(mark);
          else holder[previous] = mark;
        } else if (r.kind === tideRavageMod && r.skill === tideRavage) {
          if (reveal && !allowedKey(tideRavage)) return;
          mark.family = r.kind;
          if (reveal) {
            mark.detail = 'tide-ravage';
            mark.label = '毁灭 · 眩晕';
            if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
              mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
          }
          const previous = holder.findIndex(m => m.family === r.kind);
          if (previous < 0) holder.push(mark);
          else if (mark.detail || !holder[previous].detail) holder[previous] = mark;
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
          side !== 'all' && r[5] === 1 && reflected && same(r[3], side) && seenTrackingFlight(r, side, t);
        const gushCast = k === tideGush && r[5] === 2 && r[4] === -1 && r[6] >= 0 ? b.casts[r[6]] : null;
        const ownGush =
          gushCast &&
          castKey(gushCast) === k &&
          r[3] === gushCast[2] &&
          r[7] === gushCast[5] &&
          same(r[3], side) &&
          showCast(gushCast, side, t);
        const tideTrackCast = (k === tideGush || k === tideDead) && r[5] === 1 && r[6] >= 0 ? b.casts[r[6]] : null;
        const ownTideTrack =
          tideTrackCast &&
          castKey(tideTrackCast) === k &&
          r[3] === tideTrackCast[2] &&
          same(r[3], side) &&
          slot(r[4]) &&
          visible(r[14], side) &&
          known(r[4], from, side) &&
          known(r[4], t, side) &&
          alive(r[4], t) &&
          showCast(tideTrackCast, side, t);
        if (side !== 'all' && !ownTracked && !ownGush && !ownTideTrack) return;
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
        if (
          (k === tideGush || k === tideAnchor || k === tideRavage) &&
          (!slot(r[2]) ||
            !slot(r[3]) ||
            r[9] <= 0 ||
            r[12] & 32 ||
            r[12] & 128 ||
            data.teams?.[r[2]] === data.teams?.[r[3]])
        )
          return;
        if (
          (k === tideGush || k === tideAnchor || k === tideRavage) &&
          out.hits.some(h => h.key === k && h.at === from && h.target === r[3] && h.actor === r[2])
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
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (k === tideDead && r[9] & 16 && Array.isArray(b?.tideAnchors)) return;
        const replica = r[9] & 32768 ? cfg(r[25]) : null;
        if (!showCast(c, side, t)) return;
        if (replica) {
          if (!p.layers.states || side !== 'all' || !allowed(p, 'state', replica)) return;
        } else if (!allowedKey(k, c[2], c)) return;
        const actor = c[2],
          target = c[3];
        {
          if (k === tideAnchor) return;
        }
        {
          if ((!replica && !p.layers.areas) || t < r[14]) return;
          const unitKey = r[9] & 16 ? cfg(r[25]) : null;
          const change = last(r[11], t, 4);
          const mask = change < 0 ? r[8] : r[11][change + 3];
          if (side !== 'all' && !same(actor, side) && (!visible(mask, side) || !visible(r[8], side))) return;
          if (side !== 'all' && r[9] & 32 && (!known(target, from, side) || !known(target, t, side))) return;
          const wave = last(r[12], t, 4);
          const freshWave = wave >= 0 && (change < 0 || r[12][wave] >= r[11][change]);
          const point =
            k === tideRavage
              ? r.slice(4, 6)
              : freshWave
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
            ...(k === tideRavage
              ? {
                  ravage: true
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
        const actor = c[2];
        {
          if (
            k === tideAnchor &&
            (!(r[9] & 8) ||
              !(own(actor, side) || (visible(r[8], side) && known(actor, from, side) && known(actor, t, side))))
          )
            return;
        }
        {
          if (!p.layers.areas) return;
          if (side !== 'all' && !same(actor, side)) {
            if (k === tideAnchor) {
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
          if (k === tideAnchor) mark.from = from;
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
          if (k === tideAnchor) {
            const dup = out.areas.findIndex(
              a => a.key === tideAnchor && a.actor === actor && Math.abs(a.from - from) <= 70
            );
            if (dup >= 0) {
              if (out.areas[dup].auto) out.areas[dup] = mark;
            } else out.areas.push(mark);
          } else out.areas.push(mark);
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
          tideAnchor: paintTideAnchor,
          tideKrakenPurge: paintTideKrakenPurge,
          tideAnchorAuto: paintTideAnchorAuto,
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
      permit,
      panel,
      hideButton,
      hideOption,
      open
    };
  }
);
