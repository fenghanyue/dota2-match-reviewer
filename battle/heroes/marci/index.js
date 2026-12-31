register(
  'marci',
  {
    drawOrder: 20
  },
  ({validKey, finite}) => {
    const overlay = (() => {
      'use strict';

      // Distinguish each companion leg by its motion serial.
      const dispose = 'marci_grapple',
        rebound = 'marci_companion_run',
        guard = 'marci_bodyguard',
        unleash = 'marci_unleash';
      const skills = [dispose, rebound, guard, unleash];
      const stun = 'modifier_stunned';
      const recommendedStates = new Set([]);
      const timers = new Map([
        ['modifier_marci_unleash', [unleash, '怒拳破']],
        ['modifier_marci_unleash_pulse_silence', [unleash, '沉默']]
      ]);
      const handle = h => Number.isInteger(h) && h > 0 && h < 16777215;
      const native = (skill, name) => skills.includes(skill) && skill.startsWith(name + '_');
      const timer = (skill, kind) => (kind === stun ? skill === rebound : timers.get(kind)?.[0] === skill);
      const specialState = s =>
        !s.stolen &&
        native(s.skill, Replay.key(s.actor)) &&
        (timer(s.skill, s.kind) || [dispose, rebound, guard, unleash].includes(s.skill));
      function create({
        projectFacts,
        rows,
        data,
        b,
        statuses,
        cfg,
        castKey,
        Intervals,
        hero,
        known,
        own,
        visible,
        showCast,
        allowedKey,
        allowed,
        p,
        millis,
        effects,
        last,
        worldPoint,
        stateAllowed,
        sourceKnown
      }) {
        const names = data.heroNames;
        if (!names.includes('marci')) return null;
        const index = new Intervals(),
          casts = new Map(),
          nativeLinks = new Map();
        const motionCasts = new Set();
        const owned = c => c && !(c[10] & 33) && native(castKey(c), names[c[2]]);
        for (const [i, c] of rows.castEntries) if (owned(c)) casts.set(i, c);
        for (const [kind, [key, label]] of timers)
          if (!effects.has(kind)) effects.set(kind, [label, key, kind === 'modifier_marci_unleash']);
        const immunity = projectFacts('debuffProtection');
        const addState = (s, start, stop, normal) => {
          if (stop <= start) return;
          const life = b.life[s.target];
          for (let i = Math.max(0, last(life, start)); i < life.length && life[i] < stop; i += 2)
            if (!life[i + 1]) {
              stop = life[i];
              break;
            }
          if (s.kind !== 'modifier_marci_unleash' && immunity[s.target]?.length)
            s = {
              ...s,
              nonPiercingImmunity: immunity[s.target]
            };
          index.add('timer', s, start, stop, normal);
        };
        // A new serial or a refresh of the same serial starts its own interval.
        for (const r of rows.links) {
          const kind = cfg(r[2]),
            skill = cfg(r[8]),
            actor = names[r[3]],
            target = r[1];
          if (
            !names[target] ||
            !native(skill, actor) ||
            !timer(skill, kind) ||
            !Number.isInteger(r[12]) ||
            !(r[10] > 0 && r[10] <= 60000) ||
            ![r[6], r[7], r[11]].every(handle) ||
            !(r[5] > 0)
          )
            continue;
          const start = r[0],
            stop = r[9] === -1 ? start + r[10] : r[9];
          if (stop <= start) continue;
          const id = [skill, kind, target].join(':');
          if (!nativeLinks.has(id)) nativeLinks.set(id, []);
          nativeLinks.get(id).push(start);
          addState(
            {
              kind,
              skill,
              actor,
              target,
              from: start / 1000,
              mask: r[12]
            },
            start,
            stop,
            r[10]
          );
        }
        for (const list of statuses)
          for (const s of list) {
            if (!specialState(s) || !timer(s.skill, s.kind)) continue;
            const start = millis(s.from),
              stop = millis(s.end);
            // A partial export can have a precise link for one stun and only
            // a combat log entry for the next one on the same hero.
            if (nativeLinks.get([s.skill, s.kind, s.target].join(':'))?.some(t => Math.abs(t - start) <= 70)) continue;
            addState(s, start, stop, Number.isFinite(s.expectedEnd) ? millis(s.expectedEnd) - start : 0);
          }
        const tracks = new Map();
        for (const r of rows.regions) {
          const key = castKey(casts.get(r[2]));
          if ((key === dispose || key === rebound) && r[13] === 3 && r[6] === 0 && (r[9] & 9) === 9)
            tracks.set(r[15], r);
        }
        for (const r of rows.moves) {
          const c = casts.get(r[2]),
            key = castKey(c),
            stage = r[10],
            target = r[3];
          if (
            !c ||
            ![dispose, rebound].includes(key) ||
            r[0] < c[0] ||
            r[1] <= r[0] ||
            r[1] - r[0] > 3000 ||
            !worldPoint(r.slice(4, 6)) ||
            !worldPoint(r.slice(6, 8)) ||
            !handle(r[9]) ||
            !(r[11] > 0)
          )
            continue;
          if (!(key === dispose ? stage === 1 : [2, 3, 4].includes(stage))) continue;
          const other = stage === 1 || stage === 4;
          if (
            other
              ? r[9] === c[5] || (handle(c[7]) && r[9] !== c[7]) || c[3] !== target
              : target !== c[2] || r[9] !== c[5]
          )
            continue;
          const track = tracks.get(r[11]);
          if (
            target < 0 &&
            (!track || track[3] !== r[9] || track[2] !== r[2] || track[0] !== r[0] || track[1] !== r[1])
          )
            continue;
          motionCasts.add(r[2]);
          index.add('leg', r, r[0], r[1] + (stage === 2 ? 580 : 430), track);
        }
        function at(out, t, side) {
          // Keep ordinary attacks in their existing optional layer. The jump's
          // two legs replace only the native Rebound tracking projectile.
          out.flights = out.flights.filter(f => f.key !== rebound || !motionCasts.has(f.cast));
          out.areas = out.areas.filter(z => !casts.has(z.cast) || (z.key !== dispose && z.key !== rebound) || z.impact);
          out.casts = out.casts.filter(q => {
            const c = casts.get(q.cast);
            if (!c) return true;
            if (q.key === guard && q.aim && names[c[3]] && hero(c[3], t, side)) q.guardTarget = c[3];
            if (motionCasts.has(q.cast)) q.aim = null;
            return true;
          });
          for (const z of out.areas) {
            const c = casts.get(z.cast);
            if (!c) continue;
            if (z.impact && [dispose, rebound, unleash].includes(z.key)) z.marciImpact = true;
          }
          for (const {kind, row: r, from, end, extra} of index.at(t)) {
            if (kind === 'timer') {
              const {skill: key, target} = r;
              if (
                !p.layers.states ||
                !allowedKey(key) ||
                !allowed(p, 'state', r.kind, r.flags) ||
                !hero(target, t, side) ||
                !stateAllowed(r, side, t)
              )
                continue;
              const reveal = sourceKnown(r, side, t);
              if (!reveal && (!own(target, side) || ![stun, 'modifier_marci_unleash_pulse_silence'].includes(r.kind)))
                continue;
              const label = r.kind === stun ? '眩晕' : timers.get(r.kind)[1],
                id = target + ':' + key + ':' + r.kind;
              if (!(out.skillTimers.get(id)?.from > from))
                out.skillTimers.set(id, {
                  key: reveal ? key : null,
                  target,
                  from,
                  label,
                  caption: true,
                  remaining: extra <= 0 ? 0 : Math.max(1, extra - (t - from))
                });
            } else if (kind === 'leg') {
              const c = casts.get(r[2]),
                key = castKey(c),
                target = r[3],
                ended = t >= r[1];
              if (!p.layers.flights || !allowedKey(key) || !showCast(c, side, t) || !known(c[2], from, side)) continue;
              let dest;
              if (target >= 0) {
                if (
                  !known(target, from, side) ||
                  !known(target, t, side) ||
                  (ended && (!known(target, r[1], side) || (!own(target, side) && !visible(r[8], side))))
                )
                  continue;
                dest = ended ? r.slice(6, 8) : hero(target, t, side);
              } else {
                if (!own(c[2], side)) continue;
                const j = last(extra[11], t, 4);
                dest = ended ? r.slice(6, 8) : j < 0 ? r.slice(4, 6) : extra[11].slice(j + 1, j + 3);
              }
              if (!dest || !worldPoint(dest)) continue;
              out.moves.push({
                key,
                cast: r[2],
                actor: target,
                handle: r[9],
                origin: r.slice(4, 6),
                dest,
                ended,
                arc: r[10],
                ally: data.teams[c[2]] === data.teams[target],
                fade: ended ? (t - r[1]) / (end - r[1]) : 0
              });
            }
          }
        }
        return {
          at
        };
      }
      function draw({scene, points, ctx, path, circle, px, unit, size, art, label, inView, arrow, zoom}) {
        for (const c of scene.casts)
          if (c.guardTarget != null) {
            const pin = points.find(p => p.i === c.guardTarget);
            if (pin) circle(pin.u, pin.v, size / 2 + 4, '#72ffd720', '#72ffd7', 2.4);
          }
        for (const z of scene.areas) {
          if (!z.marciImpact) continue;
          const [x, y] = px(z.point),
            radius = (z.pullRadius || z.radius) * unit;
          if (!inView([x, y], radius + 6)) continue;
          const ink = z.key === unleash ? '#ff9960' : z.key === dispose ? '#ffc66e' : '#76ecff';
          ctx.save();
          ctx.globalAlpha = 1 - z.phase * 0.78;
          circle(x, y, radius, ink + '20', ink, 2);
          circle(x, y, radius * (0.42 + 0.58 * z.phase), null, ink, 1.4);
          ctx.restore();
          if (zoom >= 2 && z.key === unleash)
            label(z.key, [x - radius * 0.75, y - radius * 0.66], 4, -2.4, art(z.key), '脉冲', ink);
        }
        for (const m of scene.moves)
          if (m.arc && [dispose, rebound].includes(m.key)) {
            const a = px(m.origin),
              b = px(m.dest),
              dist = Math.hypot(b[0] - a[0], b[1] - a[1]);
            const ink =
              m.arc === 4 || (m.arc === 1 && m.ally)
                ? '#9cffd5'
                : m.arc === 1
                  ? '#ffc66e'
                  : m.arc === 2
                    ? '#f8eeb6'
                    : '#76ecff';
            ctx.save();
            ctx.globalAlpha = 1 - 0.75 * m.fade;
            if (dist > 2) {
              const gap = m.actor < 0 ? 0 : Math.min(0.42, (size * 0.53 + 2) / dist);
              const tip = b.map((v, i) => v + (a[i] - v) * gap);
              path([a, b], '#191628cf', 4.3);
              arrow(a, tip, ink, 2.2, m.arc === 2 || m.arc === 4);
              circle(...a, 3, ink, '#191628', 1.2);
            }
            if (m.actor < 0) circle(...b, m.actor < 0 ? 4 : size / 2 + 3, ink + '24', ink, 1.7);
            if (m.arc === 1 && m.actor >= 0 && !m.ended) {
              // The renderer separates overlapping portraits. Mark the actual
              // portrait as well as the world-space path under the throw.
              const pin = points.find(p => p.i === m.actor);
              if (pin) {
                const r = size / 2 + 4;
                circle(pin.u, pin.v, r, null, ink, 2.3);
                path(
                  [
                    [pin.u - 5, pin.v - r - 2],
                    [pin.u, pin.v - r - 6],
                    [pin.u + 5, pin.v - r - 2]
                  ],
                  ink,
                  2.2
                );
              }
            }
            ctx.restore();
            if (zoom >= 2 && m.arc === 4) label(rebound, b, 2, 1.15, '', '同行', ink);
            if (zoom >= 2 && m.arc === 2 && m.ended && scene.moves.some(v => v.cast === m.cast && v.arc === 3))
              label(rebound, b, 3, -1.9, '', '借力', ink);
          }
      }
      return {
        skills,
        recommendedStates,
        specialState,
        create,
        draw
      };
    })();
    const recommended = new Set(['marci_bodyguard', 'marci_companion_run', 'marci_grapple', 'marci_unleash']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_marci_unleash') return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (k === 'modifier_marci_unleash_pulse_silence') return 'silence';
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
      policy,
      slot,
      visible,
      known,
      frames,
      same,
      millis,
      b,
      allowedKey,
      castKey,
      showCast,
      enhanced,
      data,
      index,
      worldPoint,
      stateAllowed,
      hero,
      p,
      allowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      own,
      decode,
      last,
      sample,
      bearer
    }) {
      policy.status((s, side, t) => !s.nonPiercingImmunity?.some(([from, end]) => from <= t && t < end));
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
          if (key?.startsWith('marci_') && r[9] & 2048) {
            // Native Dispose, Rebound and Unleash particles are instantaneous.
            if (
              (r[9] & 2062) === 2062 &&
              r[3] === c[5] &&
              r[15] > 0 &&
              r[6] > 0 &&
              r[6] < 4000 &&
              r[0] >= c[0] &&
              r[0] === r[1] &&
              worldPoint(r.slice(4, 6))
            )
              index.add('impact', r, r[0], r[0] + 450);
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
        // These rows carry a motion serial. Resolve the leg and its actor
        // together in the hero rule, never through the generic endpoint.
        if (r.length === 12 && ['marci_grapple', 'marci_companion_run'].includes(key)) return;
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
        if (overlay.specialState(r)) return;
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
        missed: {
          channels: acceptChannel
        }
      };
    }
    return {
      ...overlay,
      defaultSkill,
      defaultState,
      stateCategory,
      drawWhen: ['areas', 'casts', 'moves'],
      open
    };
  }
);
