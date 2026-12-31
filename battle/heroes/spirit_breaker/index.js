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
      enhanced,
      allowedKey,
      hero,
      p,
      own,
      known,
      visible,
      knownDuring,
      allowed,
      stateAllowed,
      showCast,
      sourceKnown,
      priority,
      facts,
      creeps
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
      function onConnections(r) {
        let end = r[1];
        index.add('connections', r, r[0], end);
        if (!firstConnection.has(r[2])) firstConnection.set(r[2], r[0]);
      }
      function onHits(r) {
        index.add('hits', r, r[0], r[0] + 360);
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
              aim = c.slice(17, 19);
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
      return {
        on: {
          statuses: onStatuses,
          casts: onCasts,
          connections: onConnections,
          hits: onHits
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
          cast: paintCast,
          connections: paintConnections,
          hits: paintHits
        }
      };
    }
    return {
      validConnection,
      defaultSkill,
      stateCategory,
      open
    };
  }
);
