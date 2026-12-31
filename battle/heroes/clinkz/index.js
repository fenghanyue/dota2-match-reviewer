register(
  'clinkz',
  {
    drawOrder: 10
  },
  ({validKey, finite}) => {
    // Skeleton Walk starts before native invisibility. Both kinds of archers
    // have their own visibility history, independent of the summoner's.
    const overlay = (() => {
      'use strict';

      const walk = 'clinkz_wind_walk',
        army = 'clinkz_burning_army',
        strafe = 'clinkz_strafe',
        barrage = 'clinkz_burning_barrage',
        archer = 'npc_dota_clinkz_skeleton_archer',
        state = 'modifier_' + walk;
      const skills = [walk, army, strafe, barrage];
      const handle = h => Number.isInteger(h) && h > 0 && h < 16777215;
      function create({
        rows,
        data,
        b,
        cfg,
        castKey,
        Intervals,
        own,
        visible,
        showCast,
        allowedKey,
        allowed,
        p,
        millis,
        alive,
        effects,
        last,
        worldPoint
      }) {
        const actor = data.heroNames.indexOf('clinkz');
        if (actor < 0) return null;
        const index = new Intervals(),
          channels = new Map(),
          shots = new Map();
        const validPoint = a => a.length === 2 && worldPoint(a);
        const mine = r => r.actor === actor && r.key?.startsWith('clinkz_');
        effects.set(state, ['骨隐步', walk, true]);
        const walks = new Map();
        for (const r of rows.links) {
          if (
            cfg(r[2]) !== state ||
            cfg(r[8]) !== walk ||
            r[1] !== actor ||
            r[3] !== actor ||
            r[6] !== r[7] ||
            !handle(r[6]) ||
            !handle(r[11]) ||
            !Number.isInteger(r[13]) ||
            !(r[5] > 0)
          )
            continue;
          const end = r[9] < 0 ? millis(data.duration) + 1 : r[9];
          if (end <= r[0] || r[13] < -2 || (r[13] >= 0 && (r[13] < r[0] || r[13] > end))) continue;
          const id = r[6] + ':' + r[5];
          if (!walks.has(id)) walks.set(id, new Map());
          walks.get(id).set(r[0], r);
          index.add('walk', r, r[0], end);
        }
        // Do not mark the end of a suppression segment as a new break.
        for (const parts of walks.values())
          for (const r of parts.values()) {
            const end = r[9];
            if (end >= 0 && !parts.has(end) && (r[13] === -2 || (r[13] >= 0 && r[13] < end)))
              index.add('reveal', r, end, end + 430);
          }
        // The short army thinker and old Strafe associations do not establish births.
        for (const r of rows.regions) {
          const c = b.casts[r[2]],
            key = castKey(c);
          if (
            c[2] !== actor ||
            (key !== walk && key !== army) ||
            cfg(r[25]) !== archer ||
            (r[9] & 25) !== 25 ||
            !handle(r[3]) ||
            !(r[15] > 0) ||
            !validPoint(r.slice(4, 6))
          )
            continue;
          // A summon can enter the world one packet before the ability log.
          // Respect its own clock and gate the spell identity separately.
          index.add('archer', r, Math.max(r[0], r[14]), r[1], key);
        }
        for (const r of rows.channels) {
          const c = b.casts[r[2]];
          if (c[2] === actor && castKey(c) === barrage) channels.set(r[2], r);
        }
        for (const r of rows.flights) {
          if (r[3] !== actor || r[5] !== 2 || cfg(r[2]) !== barrage) continue;
          const c = b.casts[r[6]];
          if (
            c?.[2] !== actor ||
            c[5] !== r[7] ||
            c[1] !== r[2] ||
            !validPoint(r.slice(10, 12)) ||
            !(r[16] > 0 && r[16] <= 32768) ||
            !(Math.hypot(r[12], r[13]) > 0)
          )
            continue;
          if (!shots.has(r[6])) shots.set(r[6], []);
          shots.get(r[6]).push(r);
        }
        for (const group of shots.values()) group.sort((a, b) => a[0] - b[0]);
        const creeps = new Map();
        for (const r of rows.hits) {
          if (
            r[2] !== actor ||
            cfg(r[1]) !== barrage ||
            r[3] !== -1 ||
            !handle(r[8]) ||
            !(r[12] & 512) ||
            !validPoint(r.slice(5, 7))
          )
            continue;
          creeps.set(r[8], null);
          index.add('unitHit', r, r[0], r[0] + 310);
        }
        if (creeps.size)
          for (const r of data.creeps?.tracks || [])
            if (creeps.has(r[0])) {
              if (!creeps.get(r[0])) creeps.set(r[0], []);
              creeps.get(r[0]).push(r);
            }
        // Use the ground order only until the first native shot is observed.
        // Never forecast the next release, including after a very short cancel.
        function aim(id, t) {
          const shot = shots.get(id)?.findLast(r => r[0] <= t);
          if (shot) {
            const a = shot.slice(10, 12),
              f = shot[16] / Math.hypot(shot[12], shot[13]);
            return {
              origin: a,
              end: [a[0] + shot[12] * f, a[1] + shot[13] * f],
              width: p.layers.areas ? shot[18] : 0
            };
          }
          const a = b.casts[id].slice(13, 15),
            q = channels.get(id)?.slice(8, 10);
          if (q && validPoint(a) && validPoint(q)) {
            const d = Math.hypot(q[0] - a[0], q[1] - a[1]);
            if (d > 1)
              return {
                origin: a,
                end: a.map((x, i) => x + ((q[i] - x) * 380) / d),
                width: 0
              };
          }
        }
        function at(out, t, side) {
          const friendly = own(actor, side);
          out.clinkzArchers = [];
          out.clinkzUnitHits = [];
          const seen = new Set();
          for (const {kind, row: r, from, extra: key} of index.at(t)) {
            if (kind === 'archer') {
              if (!p.layers.areas || seen.has(r[3])) continue;
              const i = last(r[11], t, 4),
                mask = i < 0 ? r[8] : r[11][i + 3];
              if (!friendly && !visible(mask, side)) continue;
              const point = i < 0 ? r.slice(4, 6) : r[11].slice(i + 1, i + 3);
              const reveal = friendly || (visible(r[8], side) && showCast(b.casts[r[2]], side, t));
              // A seen archer does not expose its owner's hidden cast or location.
              if (!validPoint(point) || !(reveal ? allowedKey(key) : allowedKey(walk) || allowedKey(army))) continue;
              seen.add(r[3]);
              out.clinkzArchers.push({
                handle: r[3],
                point,
                ...(reveal
                  ? {
                      key,
                      cast: r[2],
                      from
                    }
                  : {})
              });
            } else if (kind === 'unitHit') {
              if (!p.layers.flights || !friendly || !allowedKey(barrage) || !visible(r[4], side)) continue;
              const u = creeps.get(r[8])?.find(u => u[5] <= from && from <= u[4]);
              if (!u || !(u[2] < 4 ? p.layers.lanes : p.layers.neutrals)) continue;
              out.clinkzUnitHits.push({
                handle: r[8],
                point: r.slice(5, 7),
                phase: (t - from) / 310
              });
            } else if (
              friendly &&
              alive(actor, t) &&
              p.layers.states &&
              allowedKey(walk) &&
              allowed(p, 'state', state)
            ) {
              const label =
                kind === 'reveal' ? '破隐' : r[13] === -2 ? '显形' : r[13] < 0 || t < r[13] ? '渐隐' : '隐身';
              const timer = out.skillTimers.get(state);
              if (!timer || timer.from <= from)
                out.skillTimers.set(state, {
                  key: walk,
                  target: actor,
                  from,
                  label,
                  caption: true,
                  remaining: label === '隐身' ? Math.max(0, r[0] + r[10] - t) : 0
                });
            }
          }
          // The generic observer stream still drives all flights, hits and
          // channels. A real arrow keeps its own lifetime after its channel ends.
          out.channels = out.channels.filter(c => {
            if (c.actor !== actor || c.key !== barrage) return true;
            // At cancellation the remaining shots are the only map cue. The
            // generic interruption caption would cover a short, single shot.
            if (c.interrupted || !p.layers.states || !alive(actor, t)) return false;
            c.bar = true;
            if (friendly && p.layers.flights) c.aim = aim(c.cast, t);
            return true;
          });
          out.flights = out.flights.filter(f => {
            if (f.actor !== actor || f.key !== barrage || f.attack) return true;
            const r = shots.get(f.cast)?.find(s => s[9] === f.handle && s[0] === f.from);
            if (!r) return side === 'all';
            f.barrage = true;
            return friendly;
          });
          out.areas = out.areas.filter(r => !mine(r));
          out.hits = out.hits.filter(h => !mine(h) || (h.key === barrage && p.layers.flights && h.target >= 0));
          out.casts = out.casts.filter(
            c =>
              !mine(c) ||
              c.key === strafe ||
              (c.key === walk && !out.skillTimers.has(state)) ||
              (c.key === barrage && !channels.has(c.cast))
          );
          out.actions = out.actions.filter(a => !mine(a));
        }
        return {
          at
        };
      }
      function draw({scene, points, size, ctx, path, circle, px, unit, clamp, inView, arrow, band, reserve}) {
        if (!scene.clinkzArchers) return;
        for (const c of scene.channels)
          if (c.key === barrage && c.aim) {
            const {origin, end, width} = c.aim,
              a = px(origin),
              b = px(end);
            if (width > 0 && width < 4000) band(a, b, width * unit, width * unit, '#ffad50', false, true);
            arrow(a, b, '#ffce8f', 1.35, true);
          }
        for (const f of scene.flights)
          if (f.barrage) {
            const a = px(f.tail),
              b = px(f.head);
            if (f.cone && !scene.channels.some(c => c.cast === f.cast)) {
              const [x, y, near, far] = f.cone;
              band(px([x, y]), b, near * unit, far * unit, '#ffad50', false, true);
            }
            reserve(
              Math.min(a[0], b[0]) - 3,
              Math.min(a[1], b[1]) - 3,
              Math.abs(b[0] - a[0]) + 6,
              Math.abs(b[1] - a[1]) + 6
            );
            path([a, b], '#802b16', 4.5);
            if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1) arrow(a, b, '#ffb130', 2.4);
            path([a, b], '#fff7c7', 1.15);
            circle(...b, 2.2, '#fff4a6', '#ff732d', 1.1);
            // An interrupted, point-blank launch can spend its whole visible life
            // behind the portrait. Mark the bearing on its rim without moving the tip.
            const pin = points.find(p => p.i === f.actor),
              dx = b[0] - a[0],
              dy = b[1] - a[1],
              len = Math.hypot(dx, dy);
            if (pin && len > 0 && Math.hypot(pin.u - b[0], pin.v - b[1]) < size / 2 + 6) {
              const edge = (d, offset) => [pin.u + (dx * d - dy * offset) / len, pin.v + (dy * d + dx * offset) / len];
              const rim = size / 2 + (dy > Math.abs(dx) ? 8 : 3); // clear the health bar below
              const chevron = [edge(rim, -4), edge(rim + 6, 0), edge(rim, 4)];
              path(chevron, '#8a3912', 4);
              path(chevron, '#ffde85', 2);
              const [x, y] = chevron[1];
              reserve(x - 6, y - 6, 12, 12);
            }
          }
        for (const h of scene.clinkzUnitHits) {
          const [x, y] = px(h.point);
          ctx.save();
          ctx.globalAlpha = 1 - h.phase;
          circle(x, y, 4 + 10 * h.phase, '#ff923537', '#ffe9a3', 1.65);
          ctx.restore();
        }
        for (const a of scene.clinkzArchers) {
          const [x, y] = px(a.point),
            r = clamp(unit * 44, 4.1, 8.5);
          if (!inView([x, y], r + 2)) continue;
          // A skull in a copper rim stays distinct from round lane markers.
          circle(x, y, r + 1, '#341a1a', '#161321', 1.1);
          circle(x, y, r, '#6b2519', '#ffaf59', 1.35);
          circle(x, y - r * 0.12, r * 0.68, '#ffe2a4');
          ctx.fillStyle = '#ffe2a4';
          ctx.fillRect(x - r * 0.39, y, r * 0.78, r * 0.71);
          for (const i of [-1, 1]) circle(x + i * r * 0.28, y - r * 0.1, r * 0.177, '#41141a');
          path(
            [
              [x, y + r * 0.36],
              [x, y + r * 0.8]
            ],
            '#67231e',
            1
          );
          reserve(x - r - 2, y - r - 2, 2 * r + 4, 2 * r + 4);
        }
      }
      const specialState = s => s.kind.startsWith('modifier_clinkz_') && !s.stolen && Replay.key(s.actor) === 'clinkz';
      return {
        skills,
        create,
        draw,
        specialState
      };
    })();
    const recommended = new Set(['clinkz_burning_army', 'clinkz_burning_barrage', 'clinkz_strafe', 'clinkz_wind_walk']);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_clinkz_wind_walk') return 'buff';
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
      stateAllowed,
      hero,
      p,
      allowed,
      sourceKnown,
      priority,
      cfg,
      facts,
      worldPoint,
      own,
      decode,
      last,
      sample,
      bearer
    }) {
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
        const clockShot =
          k === 'clinkz_burning_barrage' &&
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
      ...overlay,
      defaultSkill,
      defaultState,
      stateCategory,
      drawWhen: ['clinkzArchers', 'clinkzUnitHits', 'channels', 'flights'],
      open
    };
  }
);
