register(
  'lone_druid',
  {
    fields: ['spiritBears'],
    nullable: [['spiritBear', 'areas', 'skill', 'lone_druid_spirit_bear', true, false]],
    outputs: [
      [57, 'druidStates', 'map'],
      [58, 'spiritBear', 'null']
    ],
    aliases: [
      'npc_dota_lone_druid_bear',
      'npc_dota_lone_druid_bear1',
      'npc_dota_lone_druid_bear2',
      'npc_dota_lone_druid_bear3',
      'npc_dota_lone_druid_bear4'
    ]
  },
  ({validKey, finite}) => {
    const bear = 'lone_druid_spirit_bear';
    const bearReturn = bear + '_return';
    const roar = 'lone_druid_savage_roar';
    const bearRoar = roar + '_bear';
    const entangle = 'lone_druid_entangle';
    const trueForm = 'lone_druid_true_form';
    const druidEffects = new Map([
      ['modifier_' + bear + '_entangle_effect', [entangle, '缠绕']],
      ['modifier_' + roar, [roar, '恐惧']],
      ['modifier_' + trueForm, [trueForm, '真熊形态']]
    ]);
    const druidAux = k =>
      k === 'modifier_lone_druid_entangle_counter' ||
      k === 'modifier_' + bear + '_entangle' ||
      k === 'modifier_lone_druid_spirit_link' ||
      k === 'modifier_lone_druid_rabid';
    function validateEvidence({raw, duration, fail, records, reserve, ref, stamp, track}) {
      if (raw.spiritBears !== undefined) {
        const field = 'spiritBears',
          rows = raw[field],
          ends = new Map();
        if (!records(rows)) fail(field);
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 6 || !r.slice(0, 4).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, owner, handle, path, hp] = r;
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > Math.round(duration * 1000) + 1 ||
            !ref(owner, raw.life) ||
            from < ends.get(owner) ||
            handle <= 0 ||
            handle >= 16777215 ||
            !track(path, 4) ||
            !Array.isArray(hp) ||
            !hp.length ||
            hp.length % 2 ||
            !reserve(hp.length / 2)
          )
            fail(field, i);
          ends.set(owner, end);
          for (let j = 0; j < path.length; j += 4)
            if (
              (j ? path[j] <= path[j - 4] : path[j] !== from) ||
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
          for (let j = 0; j < hp.length; j += 2)
            if (
              !stamp(hp[j]) ||
              (j ? hp[j] <= hp[j - 2] : hp[j] !== from) ||
              hp[j] >= end ||
              !Number.isInteger(hp[j + 1]) ||
              hp[j + 1] < 1 ||
              hp[j + 1] > 100
            )
              fail(field, i);
        }
      }
    }
    const recommended = new Set([
      'lone_druid_entangle',
      'lone_druid_savage_roar',
      'lone_druid_savage_roar_bear',
      'lone_druid_spirit_bear',
      'lone_druid_spirit_bear_return',
      'lone_druid_true_form'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_lone_druid_spirit_bear_entangle') return flags & 2 ? 'root' : flags & 4 ? 'silence' : 'other';
      if (k === 'modifier_lone_druid_savage_roar') return 'stun';
      if (k === 'modifier_lone_druid_true_form') return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (
        [
          'modifier_lone_druid_entangle',
          'modifier_lone_druid_spirit_bear_entangle_effect',
          'lone_druid_entangle',
          'lone_druid_spirit_bear_entangle'
        ].includes(k)
      )
        return 'root';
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
    function panel(keys) {
      keys.add(bearReturn);
      keys.add(bearRoar);
    }
    const hideOption = s => druidAux(s.kind);
    const companion = k => (/^npc_dota_lone_druid_bear[1-4]?$/.test(k) ? '熊灵' : '');
    function open({
      Intervals,
      data,
      rows,
      castKey,
      b,
      last,
      own,
      visible,
      bearer,
      policy,
      slot,
      known,
      frames,
      same,
      millis,
      allowedKey,
      showCast,
      enhanced,
      index,
      stateAllowed,
      hero,
      p,
      allowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      worldPoint,
      decode,
      sample
    }) {
      // Reuse the summon region's samples when there is a successful cast.
      // Opening bears have no cast and carry their own path. Never let a
      // repeated entity handle bridge two distinct lives.
      const bearLives = new Intervals(),
        summons = new Map(),
        roars = new Map();
      if (data.heroNames.includes('lone_druid')) {
        for (const z of rows.regions)
          if (z[9] & 16 && castKey(b.casts[z[2]]) === bear) summons.set(z[3] + ':' + z[0], z);
        const records = b?.spiritBears ?? [...summons.values()].map(z => [z[0], z[1], b.casts[z[2]][2], z[3], [], []]);
        for (const [from, end, owner, handle, path, hp] of records) {
          const z = summons.get(handle + ':' + from);
          if (
            data.heroNames[owner] !== 'lone_druid' ||
            (!path.length && (!z || z[1] !== end || b.casts[z[2]][2] !== owner))
          )
            continue;
          bearLives.add(
            'bear',
            {
              handle,
              owner,
              hp,
              track: path.length ? path : z[11],
              region: z
            },
            from,
            end
          );
        }
        for (const c of rows.casts) if (castKey(c) === roar || castKey(c) === bearRoar) roars.set(c[0], c);
      }
      function bearAt(t, side, handle) {
        for (const {row: r, from} of bearLives.at(t)) {
          if (handle && r.handle !== handle) continue;
          const a = r.track,
            i = last(a, t, 4),
            z = r.region;
          if (i < 0 && (!z || t < z[14])) continue;
          if (!own(r.owner, side) && !visible(i < 0 ? z[8] : a[i + 3], side)) continue;
          const point = i < 0 ? z.slice(4, 6) : a.slice(i + 1, i + 3),
            j = last(r.hp, t);
          return {
            handle: r.handle,
            owner: r.owner,
            point,
            from,
            hp: j < 0 ? null : r.hp[j + 1]
          };
        }
        return null;
      }
      const bearCast = c =>
        c[2] < 0 &&
        bearer(c) === '熊灵' &&
        data.heroNames[c[24]] === 'lone_druid' &&
        (castKey(c)?.startsWith('item_') || castKey(c) === bearRoar || castKey(c) === bearReturn);
      function observedBear(c, t, side) {
        const unit = bearAt(t, side, c[5]);
        return unit &&
          unit.from <= c[0] &&
          unit.owner === c[24] &&
          (own(unit.owner, side) || (visible(c[4], side) && bearAt(c[0], side, c[5])))
          ? unit
          : null;
      }
      policy.caster((c, side, t) => (bearCast(c) && b.spiritBears ? !!observedBear(c, t, side) : undefined));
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
        if (!Array.isArray(r[11]) || !Array.isArray(r[12]) || (castKey(b.casts[r[2]]) === bear && r[9] & 16)) return;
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
        let hold = 1450;
        const c = b.casts[r[2]],
          key = castKey(c);
        if (key === bearReturn) hold = 760;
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
        if (druidAux(r.kind)) return;
        if (druidEffects.has(r.kind) && !r.stolen) {
          const [skill, label] = druidEffects.get(r.kind);
          const start = millis(r.from),
            cast = skill === roar ? roars.get(start) : null;
          const key = cast ? castKey(cast) : skill;
          if (
            kind !== 'state' ||
            !p.layers.states ||
            !allowed(p, 'state', r.kind, r.flags) ||
            !allowedKey(key) ||
            (cast && !own(cast[2] < 0 ? cast[24] : cast[2], side) && !showCast(cast, side, t)) ||
            !stateAllowed(r, side, t)
          )
            return;
          const bearSource = /^npc_dota_lone_druid_bear[1-4]?$/.test(r.actor);
          if (bearSource) {
            const u = bearAt(t, side);
            if (
              side !== 'all' &&
              (!u ||
                u.from > start ||
                !bearAt(start, side, u.handle) ||
                (!own(u.owner, side) && !visible(r.mask, side)))
            )
              return;
          } else if (!sourceKnown(r, side, t)) return;
          const id = r.target + ':' + r.kind,
            prior = out.druidStates.get(id);
          if (!prior || prior.from < start)
            out.druidStates.set(id, {
              key,
              label,
              target: r.target,
              from: start,
              remaining: finite(r.expectedEnd) ? Math.max(0, millis(r.expectedEnd) - t) : 0
            });
          return;
        }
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
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          return;
        }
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
        const carrier =
          k === bearReturn ? (facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null) : null;
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          if (p.layers.states)
            out.channels.push({
              key: k,
              actor,
              cast: r[2],
              point: carrier.point,
              elapsed: t - from,
              normal: r[3] || 3000
            });
          return;
        }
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
        const carrier =
          k === bearReturn ? (facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null) : null;
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          return;
        }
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
        const carrier =
          k === bearReturn ? (facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null) : null;
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          if (p.layers.flights && own(carrier.owner, side) && worldPoint(r.slice(4, 6)) && worldPoint(r.slice(6, 8)))
            out.moves.push({
              key: k,
              actor: carrier.owner,
              cast: r[2],
              origin: r.slice(4, 6),
              dest: r.slice(6, 8),
              ended: true
            });
          return;
        }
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
        const carrier =
          k === bearReturn ? (facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null) : null;
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          return;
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
        const carrier =
          k === bearReturn ? (facts.isCompanionCast?.(c) ? facts.observedCompanion(c, t, side) : null) : null;
        if (k === bearReturn && bearCast(c)) {
          if (!carrier) return;
          return;
        }
        if (k === roar || k === bearRoar) {
          const owner = actor >= 0 ? actor : c[24],
            body = k === roar ? r[3] === c[5] : r[3] !== c[5];
          if (!p.layers.areas || !(r[9] & 8) || !worldPoint(r.slice(4, 6)) || r[6] <= 0 || r[6] > 4000) return;
          if (
            !own(owner, side) &&
            (!visible(r[8], side) ||
              !(body
                ? known(owner, from, side) && known(owner, t, side)
                : bearAt(from, side, r[3]) && bearAt(t, side, r[3])))
          )
            return;
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            owner: r[3],
            point: r.slice(4, 6),
            radius: r[6],
            impact: true,
            phase: (t - from) / (end - from),
            from
          });
          return;
        }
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
      function begin(frame) {
        const {out, t, side} = frame;
        if (p.layers.areas && allowedKey(bear)) out.spiritBear = bearAt(t, side);
        else delete out.spiritBear;
      }
      return {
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
        begin,
        missed: {
          channels: acceptChannel
        },
        queries: {
          bearAt,
          isCompanionCast: bearCast,
          observedCompanion: observedBear
        }
      };
    }
    return {
      validateEvidence,
      defaultSkill,
      defaultState,
      stateCategory,
      panel,
      hideOption,
      companion,
      open
    };
  }
);
