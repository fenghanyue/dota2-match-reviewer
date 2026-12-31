register(
  'venomancer',
  {
    fields: ['plagueWards', 'venomancerStates'],
    outputs: [
      [51, 'plagueWards', 'list'],
      [52, 'plagues', 'map'],
      [53, 'plagueLines', 'list']
    ]
  },
  ({validKey, finite}) => {
    const venomGale = 'venomancer_venomous_gale';
    const plague = 'venomancer_noxious_plague';
    const plagueWard = 'venomancer_plague_ward';
    const plagueMods = ['primary', 'contagious', 'secondary'].map(k => 'modifier_' + plague + '_' + k);
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.plagueWards !== undefined) {
        const field = 'plagueWards',
          rows = raw[field];
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 11 || !r.slice(0, 10).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, id, actor, handle, x, y, normal, mask, trigger, path] = r,
            c = raw.casts[id];
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            !ref(actor, raw.life) ||
            handle <= 0 ||
            handle >= 16777215 ||
            x <= 0 ||
            x >= 32768 ||
            y <= 0 ||
            y >= 32768 ||
            normal < -1 ||
            normal > 86500000 ||
            mask < 0 ||
            mask > 15 ||
            trigger < 0 ||
            trigger >= 16777215 ||
            !track(path, 4) ||
            (id === -1
              ? trigger !== 0
              : !ref(id, raw.casts) || c[2] !== actor || raw.names[c[1]] !== venomGale || !(c[10] & 4) || c[0] > from)
          )
            fail(field, i);
          for (let j = 0; j < path.length; j += 4)
            if (
              path[j] < from ||
              path[j] >= end ||
              !path.slice(j + 1, j + 4).every(Number.isInteger) ||
              path[j + 1] <= 0 ||
              path[j + 1] >= 32768 ||
              path[j + 2] <= 0 ||
              path[j + 2] >= 32768 ||
              path[j + 3] < 0 ||
              path[j + 3] > 15
            )
              fail(field, i);
        }
      }
      if (raw.venomancerStates !== undefined) {
        const field = 'venomancerStates',
          rows = raw[field];
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 13 || !r.slice(0, 11).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, kind, target, actor, handle, serial, normal, tm, sm, copy, samples, ability] = r;
          if (!Number.isInteger(ability) || ability <= 0 || ability >= 16777215) fail(field, i);
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            kind < 0 ||
            kind > 3 ||
            (!ref(target, raw.life) && !(copy === 1 && kind < 3 && target === -1)) ||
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
    const recommended = new Set(['venomancer_noxious_plague', 'venomancer_plague_ward', 'venomancer_venomous_gale']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const preferredState = k =>
      [
        'modifier_venomancer_noxious_plague_contagious',
        'modifier_venomancer_noxious_plague_primary',
        'modifier_venomancer_noxious_plague_secondary'
      ].includes(k);
    const defaultState = (k, flags) => preferredState(k) || stateCategory(k, flags) !== 'other';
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
      registerEffect,
      slot,
      data,
      index,
      rows,
      cfg,
      castKey,
      own,
      visible,
      known,
      hero,
      last,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      p,
      allowed,
      decode,
      sample,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      worldPoint,
      statuses,
      bearer
    }) {
      const venomNative = Array.isArray(b?.venomancerStates);
      if (venomNative)
        for (const [i, k] of plagueMods.entries())
          registerEffect(60, k, [['恶性瘟疫', '瘟疫传染', '瘟疫扩散'][i], plague, false]);
      // The same handle may receive primary and contagious together. Keep
      // the two lifetimes, but count a single recipient per application packet.
      const infections = new Map(),
        incoming = new Map(),
        primaryEnd = new Map();
      for (const r of b?.venomancerStates || []) {
        const [from, end, mode, target, actor, h, , , , , copy] = r;
        if (slot(target) && (data.teams[actor] === data.teams[target] || (copy && data.heroNames[target] !== 'meepo')))
          continue;
        if (mode === 3) {
          index.before('regions', 230, 'venomHit', r, from, Math.min(from + 340, end), venomGale);
          continue;
        }
        index.before('regions', 230, 'infection', r, from, end);
        if (!infections.has(h)) infections.set(h, []);
        infections.get(h).push(r);
      }
      for (const r of b?.plagueWards || []) {
        const [from, end, , actor, handle, x, y, , mask, , track] = r;
        index.before(
          'regions',
          230,
          'plagueWard',
          {
            from,
            end,
            actor,
            handle,
            point: [x, y],
            mask,
            track
          },
          from,
          end
        );
      }
      if (venomNative)
        for (const f of rows.flights) {
          if (f[5] !== 1 || cfg(f[2]) !== plague || f[7] === f[8]) continue;
          const c = b.casts[f[6]],
            first = castKey(c) === plague && c[5] === f[7] && c[6] === f[16] && c[2] === f[3];
          if (first) primaryEnd.set(f, f[1]);
          if (f[15] !== 1 && f[15] !== 4) continue;
          // Tracking end is geometric and can lag the actual impact. Require
          // the exact ability and destination handles, then a unique onset.
          const candidates = (infections.get(f[8]) || []).filter(
            r => r[12] === f[16] && r[0] >= f[0] && r[0] >= f[1] - 135 && r[0] <= f[1] + 70
          );
          if (!candidates.length || candidates.some(r => r[0] !== candidates[0][0])) continue;
          const r = candidates.find(r => r[2] === 0) || candidates[0];
          if (first && c[2] === r[4]) {
            primaryEnd.set(f, Math.min(f[1], r[0]));
            index.before('regions', 230, 'venomHit', r, r[0], Math.min(r[0] + 340, r[1]), plague);
            continue;
          }
          const source = (infections.get(f[7]) || []).find(
            s => s[12] === r[12] && s[4] === r[4] && s[1] <= f[0] + 35 && s[1] >= f[0] - 400
          );
          // Do not choose between two casters by proximity. Duplicate native
          // projectiles from the same carrier still get only one link.
          const id = r[5] + ':' + r[0],
            prior = incoming.get(id);
          if (!prior || prior.f[7] !== f[7])
            incoming.set(
              id,
              prior === undefined
                ? {
                    f,
                    r,
                    source
                  }
                : null
            );
        }
      for (const link of incoming.values())
        if (link?.source) {
          const {r, f} = link;
          index.before('regions', 230, 'plagueLine', link, f[0], Math.min(r[1], r[0] + 240));
        }
      function infectionPoint(r, t, side) {
        const target = r[3],
          ally = own(target, side);
        if (!ally && !visible(r[8], side)) return null;
        if (!r[10]) return known(target, r[0], side) ? hero(target, t, side) : null;
        const i = last(r[11], t, 4);
        return i < 0 || (!ally && !visible(r[11][i + 3], side)) ? null : r[11].slice(i + 1, i + 3);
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
      function wardPoint(z, t, side) {
        if (!z || t < z.from || t >= z.end) return null;
        const i = last(z.track, t, 4),
          mask = i < 0 ? z.mask : z.track[i + 3];
        if (!own(z.actor, side) && !visible(mask, side)) return null;
        return i < 0 ? z.point : z.track.slice(i + 1, i + 3);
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
        if (castKey(b.casts[r[2]]) === plagueWard) {
          // Older exports attributed Shard summons to a recent manual Ward.
          // Their entity, position and death are reliable, the cast id is not.
          const [from, end, id, handle, x, y, , , mask, , , track] = r;
          if ((r[9] & 17) === 17 && handle > 0 && Array.isArray(track) && cfg(r[25]) === 'npc_dota_' + plagueWard)
            index.add(
              'plagueWard',
              {
                from,
                end,
                actor: b.casts[id][2],
                handle,
                point: [x, y],
                mask,
                track
              },
              from,
              end
            );
          return;
        }
        if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
        index.add('regions', r, r[0], r[1]);
        // A terminal particle proves an effect at a point; it does not
        // prolong the warning or identify any particular victim.
        if (r[9] & 2048) {
          index.add('impact', r, r[0], r[0] + 275);
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onFlights(r) {
        if (cfg(r[2]) === plague && venomNative) {
          if (primaryEnd.has(r)) index.add('flights', r, r[0], primaryEnd.get(r));
          return;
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
      function paintPlagueWard(ev, frame) {
        const {row: r} = ev;
        const {out, t, side} = frame;
        if (!p.layers.areas || !allowedKey(plagueWard)) return;
        const point = wardPoint(r, t, side);
        if (point && !out.plagueWards.some(w => w.handle === r.handle))
          out.plagueWards.push({
            key: plagueWard,
            point,
            handle: r.handle
          });
      }
      function paintInfection(ev, frame) {
        const {kind, row: r, from, end, extra} = ev;
        const {out, t, side} = frame;
        const [start, , mode, target, actor, handle, , normal, , sourceMask, copy] = r,
          key = extra || plague;
        if (!allowedKey(key)) return;
        const point = infectionPoint(r, t, side);
        if (!point) return;
        if (kind === 'venomHit') {
          if (
            !p.layers.flights ||
            !known(actor, from, side) ||
            !known(actor, t, side) ||
            (!own(actor, side) && !visible(sourceMask, side))
          )
            return;
          if (!out.hits.some(h => h.key === key && h.handle === handle && h.at === start))
            out.hits.push({
              key,
              point,
              actor,
              target: copy ? -1 : target,
              handle,
              at: start,
              phase: (t - from) / (end - from)
            });
          return;
        }
        if (!p.layers.states || !allowed(p, 'state', plagueMods[mode])) return;
        const prior = out.plagues.get(handle);
        if (!prior || prior.from < start || (prior.from === start && mode < prior.mode))
          out.plagues.set(handle, {
            key,
            mode,
            target,
            handle,
            point,
            copy: !!copy,
            from: start,
            label: '恶性瘟疫',
            remaining: normal > 0 ? Math.max(0, normal - (t - start)) : 0
          });
      }
      function paintPlagueLine(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        if (!p.layers.flights || !allowedKey(plague)) return;
        const {source, f, r: dest} = r,
          arrived = t >= dest[0];
        // Unselected carriers have no independent vision samples in
        // transit. Only their own team knows both endpoints throughout.
        if (
          side !== 'all' &&
          (!visible(f[14], side) ||
            (!(own(source[3], side) && own(dest[3], side)) &&
              (source[10] ||
                dest[10] ||
                !known(source[3], from, side) ||
                !known(source[3], t, side) ||
                !seenTrackingFlight(f, side, Math.min(t, f[1] - 1)))))
        )
          return;
        if (arrived && !infectionPoint(dest, t, side)) return;
        if (!trackCache.has(f)) trackCache.set(f, decode(f[13]));
        const path = trackCache.get(f),
          i = path && !own(dest[3], side) ? last(path, t, 4) : -1;
        const head = arrived
          ? infectionPoint(dest, dest[0], side)
          : i >= 0 && i + 4 < path.length && !known(dest[3], path[i + 4], side)
            ? path.slice(i + 1, i + 3)
            : sample(path, t);
        if (head)
          out.plagueLines.push({
            key: plague,
            source: f[7],
            handle: f[8],
            from,
            origin: f.slice(10, 12),
            head,
            arrived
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
        if (kind === 'state' && venomNative && plagueMods.includes(r.kind)) return;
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
          if (k !== plague && k !== venomGale && t >= aimAt && actor !== target) {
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
          (reflected || (k === plague && primaryEnd.has(r))) &&
          same(r[3], side) &&
          seenTrackingFlight(r, side, t);
        const clockShot =
          k === venomGale &&
          r[5] === 2 &&
          castKey(b.casts[r[6]]) === k &&
          r[7] === b.casts[r[6]][5] &&
          r[3] === b.casts[r[6]][2] &&
          own(r[3], side) &&
          showCast(b.casts[r[6]], side, t);
        if (side !== 'all' && !clockShot && !ownTracked) return;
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
          if (k === venomGale && p.layers.areas) entry.width = r[18];
          if (clockShot) {
            entry.origin = r.slice(10, 12);
            entry.target = -1;
          }
          out.flights.push(entry);
        }
      }
      function paintHits(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const named = cfg(r[1]),
          k = named;
        if (k === plagueWard) return;
        if (k === venomGale || k === plague) {
          if (
            venomNative ||
            !p.layers.flights ||
            !slot(r[3]) ||
            data.heroNames[r[3]] === 'meepo' ||
            !statuses[r[3]]?.some(
              s => (k === plague ? plagueMods.includes(s.kind) : s.kind === 'modifier_' + k) && millis(s.from) === from
            ) ||
            out.hits.some(h => h.key === k && h.at === from && h.target === r[3])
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
          plagueWard: paintPlagueWard,
          infection: paintInfection,
          venomHit: paintInfection,
          plagueLine: paintPlagueLine,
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
      open
    };
  }
);
