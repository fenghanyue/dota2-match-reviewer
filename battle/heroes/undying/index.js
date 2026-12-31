register(
  'undying',
  {
    fields: ['deathTombs'],
    outputs: [
      [63, 'tombstones', 'list'],
      [64, 'revivals', 'list']
    ]
  },
  ({validKey, finite}) => {
    const decay = 'undying_decay';
    const soulRip = 'undying_soul_rip';
    const tombstone = 'undying_tombstone';
    const fleshGolem = 'undying_flesh_golem';
    const bite = 'undying_bite';
    const dirge = 'undying_ceaseless_dirge';
    const golemState = 'modifier_' + fleshGolem;
    const biteState = 'modifier_' + bite + '_zombie';
    const dirgeState = 'modifier_' + dirge + '_buff';
    const bunkerState = 'modifier_' + tombstone + '_bunker';
    const ripHeal = 32768;
    const hiddenUndyingState = k => /^modifier_undying_(?:tombstone_zombie|decay_|flesh_golem_)/.test(k);
    function validateEvidence({raw, duration, fail, records, ref, stamp, track}) {
      if (raw.deathTombs !== undefined) {
        if (!records(raw.deathTombs)) fail('deathTombs');
        const point = (x, y) => x > 0 && x < 32768 && y > 0 && y < 32768;
        for (const [i, r] of raw.deathTombs.entries()) {
          if (
            !Array.isArray(r) ||
            r.length !== 11 ||
            !r.slice(0, 10).every(Number.isInteger) ||
            !stamp(r[0]) ||
            !stamp(r[1]) ||
            r[1] <= r[0] ||
            r[1] > Math.round(duration * 1000) + 1 ||
            r[2] <= 0 ||
            !ref(r[3], raw.life) ||
            r[4] <= 0 ||
            r[4] >= 16777215 ||
            !point(r[5], r[6]) ||
            r[7] <= 0 ||
            r[7] > 86500000 ||
            r[8] < 0 ||
            r[8] > 15 ||
            r[9] <= 0 ||
            !track(r[10], 4)
          )
            fail('deathTombs', i);
          const a = r[10];
          for (let j = 0; j < a.length; j += 4)
            if (
              a[j] < r[0] ||
              a[j] >= r[1] ||
              !a.slice(j + 1, j + 4).every(Number.isInteger) ||
              !point(a[j + 1], a[j + 2]) ||
              a[j + 3] < 0 ||
              a[j + 3] > 15
            )
              fail('deathTombs', i);
        }
      }
    }
    const recommended = new Set([
      'undying_bite',
      'undying_ceaseless_dirge',
      'undying_decay',
      'undying_flesh_golem',
      'undying_soul_rip',
      'undying_tombstone'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_undying_bite_zombie') return 'silence';
      if (
        [
          'modifier_undying_ceaseless_dirge_buff',
          'modifier_undying_flesh_golem',
          'modifier_undying_tombstone_bunker'
        ].includes(k)
      )
        return 'buff';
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
    const hideOption = s => hiddenUndyingState(s.kind);
    function open({
      data,
      b,
      where,
      millis,
      index,
      slot,
      worldPoint,
      rows,
      castKey,
      cfg,
      last,
      policy,
      own,
      visible,
      known,
      frames,
      same,
      allowedKey,
      showCast,
      enhanced,
      alive,
      p,
      allowed,
      stateAllowed,
      hero,
      sourceKnown,
      priority,
      facts,
      decode,
      sample,
      bearer
    }) {
      // An ordinary death, a buyback or an Aegis never supplies this cue.
      // Match the known innate trigger to the same death tick, at the death point.
      const undead = data.heroNames.indexOf('undying');
      if (undead >= 0 && b)
        for (const e of data.events || []) {
          if (
            e[2] !== 'modifier_add' ||
            e[5] !== dirgeState ||
            e[9] !== dirge ||
            Replay.key(e[3]) !== 'undying' ||
            Replay.key(e[4]) !== 'undying'
          )
            continue;
          const death = where.get(e[0] + ':death:' + undead);
          if (!death || !death[3] || !death[4]) continue;
          const from = Math.max(death[0], millis(e[1]));
          index.before(
            'casts',
            10,
            'dirge',
            e,
            from,
            from + Math.min(2000, e[7] > 0 ? millis(e[7]) : 2000),
            death.slice(3, 5)
          );
        }
      const decayPackets = new Set(),
        ripTargets = new Map(),
        undyingPacket = (actor, tick, value) => actor + ':' + tick + ':' + value;
      // Index summoned tombs by full handle. The talent contributes a native
      // entity interval without inventing a cast. Never reuse a spawn timer.
      const tombs = new Map(),
        placedTombs = new Map();
      function addTomb(from, end, actor, handle, point, normal, mask, track) {
        if (
          !slot(actor) ||
          !(end > from) ||
          !Number.isInteger(handle) ||
          handle <= 0 ||
          handle >= 16777215 ||
          !worldPoint(point)
        )
          return;
        const tomb = {
          from,
          end,
          actor,
          handle,
          point,
          normal,
          mask,
          track,
          occupants: []
        };
        if (!tombs.has(handle)) tombs.set(handle, []);
        tombs.get(handle).push(tomb);
        index.before('regions', 100, 'tomb', tomb, from, end);
        return tomb;
      }
      for (const z of rows.regions) {
        const c = b.casts[z[2]];
        if (
          castKey(c) !== tombstone ||
          (z[9] & 17) !== 17 ||
          (z.length > 25 && !/^npc_dota_unit_tombstone[1-5]$/.test(cfg(z[25])))
        )
          continue;
        placedTombs.set(z[2], addTomb(Math.max(z[0], z[14], c[0]), z[1], c[2], z[3], z.slice(4, 6), z[7], z[8], z[11]));
      }
      for (const r of b?.deathTombs || []) {
        const death = where.get(r[2] + ':death:' + r[3]);
        if (undead === r[3] && death && r[0] >= death[0] && r[0] - death[0] <= 100)
          addTomb(r[0], r[1], r[3], r[4], r.slice(5, 7), r[7], r[8], r[10]);
      }
      for (const r of rows.links) {
        const mod = cfg(r[2]),
          target = r[1];
        if (
          (mod !== bunkerState && mod !== bunkerState + '_friendly') ||
          cfg(r[8]) !== tombstone ||
          !slot(target) ||
          !slot(r[3]) ||
          data.teams[target] !== data.teams[r[3]] ||
          !(r[5] > 0 && r[6] > 0 && r[7] > 0 && r[13] > 0)
        )
          continue;
        const z = tombs.get(r[13])?.find(o => o.actor === r[3] && o.from <= r[0] + 70 && r[0] < o.end);
        if (!z) continue;
        const from = Math.max(r[0], z.from),
          life = b.life[target],
          at = last(life, from);
        if (at >= 0 && life[at + 1] !== 1) continue;
        const end = Math.min(z.end, r[9] === -1 ? z.end : r[9], at >= 0 ? (life[at + 2] ?? Infinity) : Infinity);
        if (!Number.isInteger(from) || !Number.isInteger(end) || end <= from) continue;
        z.occupants.push([from, end, target]);
        policy.exclude(target, from, end);
      }
      function tombPoint(z, t, side) {
        if (!z || t < z.from || t >= z.end) return null;
        const i = last(z.track, t, 4),
          mask = i < 0 ? z.mask : z.track[i + 3];
        if (!own(z.actor, side) && !visible(mask, side)) return null;
        return i < 0 ? z.point : z.track.slice(i + 1, i + 3);
      }
      function ripTomb(c, t, side) {
        const z = tombs.get(c[7])?.find(o => o.from <= c[0] && c[0] < o.end);
        return tombPoint(z, c[0], side) && tombPoint(z, t, side);
      }
      // A released Powershot is a real linear launch even if the player
      // channelled only a few packets. Never classify that release as a cancel.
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
        if (castKey(c) === decay && slot(c[2]) && !(c[10] & 32)) decayPackets.add(undyingPacket(c[2], c[8], at));
        if (castKey(c) === soulRip && slot(c[2]) && c[7] > 0 && c[7] < 16777215 && !(c[10] & (32 | 128))) {
          const id = undyingPacket(c[2], c[8], c[7]);
          ripTargets.set(id, ripTargets.has(id) ? null : c);
        }
        index.add('cast', c, at, at + castDuration(castKey(c)), i);
      }
      function onActions(a) {
        index.add('action', a, a[0], a[0] + 760);
      }
      function onRegions(r) {
        if (!Array.isArray(r[11]) || !Array.isArray(r[12]) || castKey(b.casts[r[2]]) === tombstone) return;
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
      function paintDirge(ev, frame) {
        const {row: r, from, extra} = ev;
        const {out, t, side} = frame;
        if (
          !alive(undead, t) &&
          p.layers.states &&
          allowedKey(dirge) &&
          allowed(p, 'state', dirgeState) &&
          (own(undead, side) || (visible(r[10], side) && known(undead, from, side) && known(undead, t, side)))
        )
          out.revivals.push({
            key: dirge,
            actor: undead,
            point: extra,
            at: from
          });
      }
      function paintTomb(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        if (!p.layers.areas || !allowedKey(tombstone)) return;
        const point = tombPoint(r, t, side);
        if (!point) return;
        const ownTomb = own(r.actor, side);
        const occupant =
          ownTomb && p.layers.states && allowed(p, 'state', bunkerState)
            ? r.occupants.find(([a, b, j]) => a <= t && t < b && alive(j, t))?.[2]
            : null;
        // Hide the start time of a tomb first seen through fog. A future
        // destruction packet may remove it early, never shorten its clock.
        const remaining = (ownTomb || visible(r.mask, side)) && r.normal > 0 ? Math.max(0, r.normal - (t - from)) : 0;
        out.tombstones.push({
          key: tombstone,
          handle: r.handle,
          point,
          remaining,
          occupant: occupant ?? null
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
        if (
          hiddenUndyingState(r.kind) ||
          r.kind === dirgeState ||
          r.kind === bunkerState ||
          r.kind === bunkerState + '_friendly'
        )
          return;
        if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
        if (kind === 'purge') {
          if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
          return;
        }
        const undeadStatus =
          (r.kind === golemState && r.skill === fleshGolem) || (r.kind === biteState && r.skill === bite);
        const reveal = (undeadStatus && own(r.target, side)) || sourceKnown(r, side, t);
        if (undeadStatus && (!reveal || !allowedKey(r.skill))) return;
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
        if (undeadStatus) {
          mark.detail = r.kind === golemState ? 'undying-golem' : 'undying-bite';
          mark.label = r.kind === golemState ? '血肉傀儡' : '僵尸撕咬';
          if (finite(r.expectedEnd) && millis(r.expectedEnd) > t)
            mark.remaining = Math.max(0.1, (millis(r.expectedEnd) - t) / 1000).toFixed(1);
          const previous = holder.findIndex(m => m.detail === mark.detail);
          if (previous < 0) holder.push(mark);
          else holder[previous] = mark;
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
          if (k === dirge) return;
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
            else if (k === soulRip && target < 0 && c[16] === 3 && side !== 'all') aim = ripTomb(c, t, side);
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
          if (k === tombstone && p.layers.areas && tombPoint(placedTombs.get(extra), t, side))
            out.casts.at(-1).deployed = true;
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
        if (k === soulRip) {
          const c = ripTargets.get(undyingPacket(r[2], r[7], r[8])),
            heal = !!(r[12] & ripHeal);
          if (
            !c ||
            c[3] !== r[3] ||
            r[0] !== c[0] ||
            !(r[9] > 0) ||
            r[12] & (32 | 128) ||
            !worldPoint(r.slice(5, 7)) ||
            !p.layers.areas ||
            !allowedKey(k) ||
            !showCast(c, side, t) ||
            !visible(r[4], side)
          )
            return;
          if (slot(r[3])) {
            if (!known(r[3], from, side) || !known(r[3], t, side) || heal !== (data.teams[r[2]] === data.teams[r[3]]))
              return;
          } else if (side !== 'all' && !ripTomb(c, t, side)) return;
          if (!out.hits.some(h => h.key === k && h.actor === r[2] && h.handle === r[8] && h.at === from))
            out.hits.push({
              key: k,
              actor: r[2],
              at: from,
              target: r[3],
              handle: r[8],
              point: r.slice(5, 7),
              phase: (t - from) / (end - from),
              heal
            });
          return;
        }
        if (
          k === decay &&
          (!p.layers.areas ||
            !slot(r[3]) ||
            r[9] <= 0 ||
            r[12] & (32 | 128) ||
            !decayPackets.has(undyingPacket(r[2], r[7], r[0])))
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
          dirge: paintDirge,
          tomb: paintTomb,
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
