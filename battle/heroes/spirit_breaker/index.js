register(
  'spirit_breaker',
  {
    staticEffects: [
      [
        30,
        'modifier_spirit_breaker_charge_of_darkness',
        ['暗影冲刺', 'spirit_breaker_charge_of_darkness', true],
        'actor'
      ],
      [
        30,
        'modifier_spiritbreaker_greater_bash_knockback',
        ['巨力重击 · 眩晕', 'spirit_breaker_greater_bash', false],
        'actor'
      ],
      [30, 'modifier_spirit_breaker_planar_pocket', ['位面空洞', 'spirit_breaker_planar_pocket', true], 'actor']
    ],
    aliases: ['modifier_spiritbreaker_greater_bash_knockback']
  },
  ({finite, validKey}) => {
    const sbCharge = 'spirit_breaker_charge_of_darkness';
    const sbBash = 'spirit_breaker_greater_bash';
    const sbNet = 'spirit_breaker_nether_strike';
    const sbPocket = 'spirit_breaker_planar_pocket';
    const sbRun = 'modifier_' + sbCharge;
    const sbKnock = 'modifier_spiritbreaker_greater_bash_knockback';
    const sbGuard = 'modifier_' + sbPocket;
    const validConnection = (skill, r) => skill === 'spirit_breaker_charge_of_darkness' && r[5] > 0 && r[6] > 0;
    const recommended = new Set([
      'spirit_breaker_charge_of_darkness',
      'spirit_breaker_greater_bash',
      'spirit_breaker_nether_strike',
      'spirit_breaker_planar_pocket'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (['modifier_spirit_breaker_charge_of_darkness', 'modifier_spirit_breaker_planar_pocket'].includes(k))
        return 'buff';
      if (k === 'modifier_spiritbreaker_greater_bash_knockback') return 'stun';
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
      millis,
      data,
      slot,
      rows,
      cfg,
      index,
      worldPoint,
      b,
      castKey,
      paths,
      sample,
      last,
      statuses,
      same,
      visible,
      known,
      frames,
      allowedKey,
      showCast,
      enhanced,
      hero,
      p,
      own,
      knownDuring,
      allowed,
      stateAllowed,
      sourceKnown,
      priority,
      facts,
      creeps,
      decode,
      bearer
    }) {
      const liveUntil = millis(data.duration) + 1;
      const breaker = j => slot(j) && Replay.key(data.heroNames[j]) === 'spirit_breaker';
      const sbNative = new Set();
      for (const r of rows.phases) {
        if (cfg(r[3]) !== sbNet || !breaker(r[2]) || r[4] <= 0) continue;
        if (r[12] === 0 && r[11] === 1000 && r[1] - r[0] <= 1700) {
          index.before('statuses', 90, 'sbPrep', r, r[0], r[1]);
        } else if (r[12] === 1 && r[1] === r[0] + 1 && worldPoint(r.slice(6, 8)) && worldPoint(r.slice(8, 10))) {
          const c = b.casts[r[11]];
          if (c && castKey(c) === sbNet && c[2] === r[2] && c[0] === r[0] && c[5] === r[4] && c[3] === r[5]) {
            index.before('statuses', 90, 'sbJump', r, r[0], r[0] + 475, c);
          }
        }
      }
      const sbRows = [];
      function breakerState({from, end, target, actor, kind, skill, mask, expected, handle = 0, legacy = false}) {
        if (!breaker(actor) || !slot(target) || end <= from) return;
        if (
          (kind === sbRun && skill === sbCharge && target !== actor) ||
          (kind === sbKnock && skill !== sbBash) ||
          (kind === sbGuard && skill !== sbPocket)
        )
          return;
        const id = target + ':' + kind + ':' + from;
        if (sbNative.has(id)) return;
        sbNative.add(id);
        const row = {
          target,
          actor,
          kind,
          skill,
          mask,
          expected,
          handle,
          legacy
        };
        index.before('statuses', 90, 'sbState', row, from, end);
        if (kind === sbGuard)
          sbRows.push({
            from,
            end,
            ...row
          });
        if (kind !== sbKnock) return;
        const track = paths[target],
          start = sample(track, Math.max(0, from - 1));
        if (!start || !worldPoint(start)) return;
        // Stop at the first pause/turn. Prefer no arrow to borrowing a
        // later movement, a teleport, or another knockback.
        let stop = from,
          prev = start,
          origin = start;
        for (let i = last(track, from, 4) + 4; i < track.length && track[i] < Math.min(from + 650, end); i += 4) {
          const point = track.slice(i + 1, i + 3),
            dt = track[i] - stop,
            step = Math.hypot(point[0] - prev[0], point[1] - prev[1]);
          if (dt > 180 || step < Math.max(3, dt * 0.085) || step > Math.max(105, dt * 4.8)) break;
          const a = [prev[0] - origin[0], prev[1] - origin[1]],
            b = [point[0] - prev[0], point[1] - prev[1]];
          if (a[0] * b[0] + a[1] * b[1] < 0) break;
          stop = track[i];
          prev = [...point];
        }
        if (stop <= from || Math.hypot(prev[0] - origin[0], prev[1] - origin[1]) < 22) return;
        index.before(
          'statuses',
          90,
          'sbPush',
          {
            ...row,
            origin,
            dest: prev,
            stop
          },
          from,
          stop + 320
        );
      }
      for (const r of rows.links) {
        const kind = cfg(r[2]);
        if (![sbRun, sbKnock, sbGuard].includes(kind) || r[6] <= 0 || r[7] <= 0 || r[11] <= 0) continue;
        breakerState({
          from: r[0],
          end: r[9] >= 0 ? r[9] : liveUntil,
          target: r[1],
          actor: r[3],
          kind,
          skill: cfg(r[8]),
          mask: r[12],
          expected: r[10],
          handle: r[6]
        });
      }
      const sbActor = data.heroNames.findIndex(k => Replay.key(k) === 'spirit_breaker');
      if (sbActor >= 0)
        for (const states of statuses)
          for (const s of states) {
            if (![sbRun, sbKnock, sbGuard].includes(s.kind) || s.actor !== 'spirit_breaker' || s.stolen) continue;
            const from = millis(s.from);
            if (sbNative.has(s.target + ':' + s.kind + ':' + from)) continue;
            if (
              s.kind === sbKnock &&
              !rows.hits.some(
                h =>
                  cfg(h[1]) === sbBash &&
                  h[2] === sbActor &&
                  h[3] === s.target &&
                  !(h[12] & (32 | 128)) &&
                  Math.abs(h[0] - from) <= 35
              )
            )
              continue;
            breakerState({
              from,
              end: millis(s.end),
              target: s.target,
              actor: sbActor,
              kind: s.kind,
              skill: s.skill,
              mask: s.mask,
              expected: finite(s.expectedEnd) ? millis(s.expectedEnd) - from : 0,
              legacy: true
            });
          }
      for (const c of rows.casts) {
        const [from, , actor, target, , , button, , tick, , flags] = c;
        if (castKey(c) !== sbPocket || !breaker(actor) || target !== actor || !(flags & 256)) continue;
        const redirected = b.casts.filter(
          a =>
            a !== c &&
            a[8] === tick &&
            a[0] === from &&
            slot(a[2]) &&
            slot(a[3]) &&
            a[2] !== actor &&
            a[3] !== actor &&
            a[11] === 6 &&
            a[7] > 0 &&
            !(a[10] & (32 | 128 | 256)) &&
            a[16] & 2 &&
            data.teams[a[2]] !== data.teams[actor] &&
            sbRows.some(s => s.target === a[3] && s.actor === actor && s.from <= from && s.end > from)
        );
        if (redirected.length !== 1) continue;
        const original = redirected[0],
          key = castKey(original);
        const received =
          statuses[actor]?.some(
            s => millis(s.from) === from && s.actor === data.heroNames[original[2]] && s.skill === key
          ) ||
          (data.events || []).some(
            e =>
              e[0] === tick &&
              e[2] === 'modifier_add' &&
              Replay.key(e[3]) === data.heroNames[original[2]] &&
              Replay.key(e[4]) === data.heroNames[actor] &&
              e[9] === key
          ) ||
          b.hits.some(
            h =>
              h[7] === tick && h[2] === original[2] && h[3] === actor && h[8] === c[5] && cfg(h[1]) === key && h[9] > 0
          );
        if (!received) continue;
        index.before(
          'statuses',
          90,
          'sbRelay',
          {
            c,
            original
          },
          from,
          from + 520
        );
      }
      const castDuration = () => 760;
      const switchEnds = new Map();
      const firstConnection = new Map();
      const firstLaunch = new Map();
      function endedEarly([from, end, id, normal, handle, , , source]) {
        return source !== -3 && end - from < normal - 80;
      }
      function chargeTrails(j, start, now, side) {
        const path = paths?.[j];
        if (!path?.length || (side !== 'all' && !same(j, side))) return [];
        const at = sample(path, start),
          trails = at ? [[at]] : [];
        for (let i = last(path, start, 4) + 4; i < path.length && path[i] <= now; i += 4) {
          // A charge can exceed the walking threshold between two consecutive
          // observed positions. Do not connect a teleport or a longer gap.
          const fast =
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
      function onChannels(r) {
        const end = r[1];
        index.add('channels', r, r[0], end);
        if (r[3] > 0 && (end > r[0] || (r[7] === -1 && end === r[0]))) {
          if (endedEarly(r)) index.add('interrupted', r, end, end + 700);
        }
      }
      function paintSbPrep(ev, frame) {
        const {kind, row: r, from} = ev;
        const {out, t, side} = frame;
        const j = r[2],
          key = sbNet;
        if (!allowedKey(key, j) || !hero(j, t, side)) return;
        if (kind === 'sbPrep') {
          if (p.layers.states && own(j, side))
            out.channels.push({
              key,
              actor: j,
              sbPrep: true,
              from,
              elapsed: t - from,
              normal: r[11],
              remaining: Math.max(0, r[11] - (t - from))
            });
        } else if (p.layers.flights && own(j, side) && known(r[5], from, side) && known(r[5], t, side))
          out.moves.push({
            key,
            actor: j,
            cast: r[11],
            origin: r.slice(6, 8),
            dest: r.slice(8, 10),
            ended: true
          });
      }
      function paintSbState(ev, frame) {
        const {kind, row: r, from} = ev;
        const {out, t, side} = frame;
        const {target, actor, kind: key, skill, mask, expected} = r;
        if (
          !hero(target, t, side) ||
          !allowedKey(skill, actor) ||
          (!own(target, side) && (!visible(mask, side) || !known(target, from, side)))
        )
          return;
        if (kind === 'sbPush') {
          if (!p.layers.flights || !own(actor, side) || !knownDuring(target, Math.max(0, from - 1), t, side)) return;
          const dest = t >= r.stop ? r.dest : hero(target, t, side);
          if (
            dest &&
            Math.hypot(dest[0] - r.origin[0], dest[1] - r.origin[1]) >= 9 &&
            !out.moves.some(m => m.key === skill && m.actor === target)
          )
            out.moves.push({
              key: skill,
              actor: target,
              source: actor,
              from,
              origin: r.origin,
              dest,
              ended: t >= r.stop
            });
          return;
        }
        const reveal = own(actor, side) || (visible(mask, side) && known(actor, from, side) && known(actor, t, side));
        if (!p.layers.states || !allowed(p, 'state', key, key === sbKnock ? 1 : 0) || (!reveal && key !== sbKnock))
          return;
        const label = key === sbKnock ? '眩晕' : key === sbRun ? '冲刺' : '位面空洞',
          id = target + ':' + key;
        const remaining = expected > 0 ? Math.max(1, expected - (t - from)) : 0;
        if (!out.skillTimers.has(id) || out.skillTimers.get(id).from <= from)
          out.skillTimers.set(id, {
            key: reveal ? skill : null,
            target,
            from,
            caption: key === sbKnock || key === sbRun,
            label,
            remaining
          });
        if (key === sbRun && p.layers.flights && own(actor, side)) {
          const trail = chargeTrails(actor, Math.max(from, t - 450), t, side).at(-1) || [];
          if (trail.length > 1)
            out.trails.push({
              key: sbCharge,
              actor,
              trail
            });
        }
      }
      function paintSbRelay(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const {c, original} = r,
          actor = c[2],
          target = original[3];
        if (
          p.layers.flights &&
          own(actor, side) &&
          allowedKey(sbPocket, actor, c) &&
          known(target, from, side) &&
          known(actor, from, side)
        ) {
          const origin = hero(target, t, side),
            dest = hero(actor, t, side);
          if (origin && dest)
            out.connections.push({
              key: sbPocket,
              actor,
              target,
              origin,
              dest,
              from,
              cast: b.casts.indexOf(c),
              redirect: true
            });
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
          kind === 'state' &&
          [sbRun, sbKnock, sbGuard, 'modifier_spirit_breaker_planar_pocket_aura'].includes(r.kind) &&
          r.actor === 'spirit_breaker' &&
          !r.stolen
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
        if (k === sbPocket && c[10] & 256) return;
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
      function paintConnections(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        const c = b.casts[r[2]],
          k = castKey(c);
        if (!showCast(c, side, t)) return;
        if (!allowedKey(k, c[2], c)) return;
        const actor = c[2];
        {
          if (side !== 'all' && !same(actor, side)) return;
          const origin = hero(actor, t, side),
            recipient = r[4];
          if (!origin) return;
          let dest;
          if (slot(recipient)) {
            if (known(recipient, from, side)) dest = hero(recipient, t, side);
          } else {
            const u = creeps?.(t, p.layers, null, r)[0];
            if (u) dest = [u.x, u.y];
          }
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
              ...(k === sbCharge && p.layers.flights
                ? {
                    pursuit: true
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
        if (
          k === sbNet &&
          b.hits.some(h => cfg(h[1]) === sbBash && h[2] === r[2] && h[3] === r[3] && h[7] === r[7] && h[8] === r[8])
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
          connections: onConnections,
          regions: onRegions,
          flights: onFlights,
          hits: onHits,
          channels: onChannels
        },
        paint: {
          sbPrep: paintSbPrep,
          sbJump: paintSbPrep,
          sbState: paintSbState,
          sbPush: paintSbState,
          sbRelay: paintSbRelay,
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
          regions: paintRegions,
          impact: paintImpact
        },
        missed: {
          channels: acceptChannel
        }
      };
    }
    return {
      validConnection,
      defaultSkill,
      defaultState,
      stateCategory,
      open
    };
  }
);
