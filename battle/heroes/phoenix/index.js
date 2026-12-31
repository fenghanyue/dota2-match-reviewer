register(
  'phoenix',
  {
    drawOrder: 40,
    fields: ['phoenixCues']
  },
  ({validKey, finite}) => {
    // Specialized 7.42 Phoenix cues. Geometry follows recorded packets; no
    // forecast of the rest of a dive, egg break or Sun Ray target is painted.
    const overlay = (() => {
      'use strict';

      const dive = 'phoenix_icarus_dive',
        ray = 'phoenix_sun_ray',
        egg = 'phoenix_supernova',
        fire = 'phoenix_fire_spirits',
        launch = 'phoenix_launch_fire_spirit',
        stun = 'modifier_stunned';
      const keys = [dive, ray, egg, fire, egg, egg],
        castKeys = [dive, ray, egg, launch, egg, egg];
      const quiet = new Set([
        fire,
        launch,
        ray,
        egg,
        dive,
        dive + '_stop',
        ray + '_stop',
        ray + '_toggle_move',
        'phoenix_dying_light'
      ]);
      const skills = [dive, ray, egg, fire];
      const hiddenStates = new Set([
        'modifier_phoenix_sun',
        'modifier_phoenix_sun_debuff',
        'modifier_phoenix_supernova_hiding',
        'modifier_phoenix_dying_light_debuff',
        'modifier_phoenix_fire_spirit_count',
        'modifier_phoenix_fire_spirit_burn',
        'modifier_phoenix_icarus_dive_burn',
        'modifier_phoenix_sun_ray',
        'modifier_phoenix_sun_ray_vision',
        'modifier_phoenix_sun_ray_blind'
      ]);
      const pt = (x, y) => Number.isInteger(x) && Number.isInteger(y) && x > 0 && x < 32768 && y > 0 && y < 32768;
      const specialState = s => !s.stolen && Replay.key(s.actor) === 'phoenix' && hiddenStates.has(s.kind);
      function validate(raw, players, duration, fail, track) {
        const field = 'phoenixCues',
          rows = raw[field];
        if (rows === undefined) return;
        if (!Array.isArray(rows) || rows.length > 20000) fail(field);
        const stamp = t => Number.isInteger(t) && t >= 0 && t <= 86500000,
          slot = j => j >= 0 && j < players;
        const maxEnd = Math.round(duration * 1000) + 1;
        for (const [i, r] of rows.entries()) {
          if (!Array.isArray(r) || r.length !== 11 || !r.slice(0, 10).every(Number.isSafeInteger)) fail(field, i);
          const [from, end, kind, cast, actor, handle, normal, radius, other, result, samples] = r,
            c = raw.casts[cast];
          if (
            !stamp(from) ||
            !stamp(end) ||
            end <= from ||
            end > maxEnd ||
            kind < 0 ||
            kind > 5 ||
            !slot(actor) ||
            !(handle > 0 && handle < 16777215) ||
            normal < 0 ||
            normal > 15000 ||
            radius < 0 ||
            radius > 4000 ||
            (other !== -1 && (!slot(other) || other === actor || kind < 2 || kind === 3)) ||
            result < 0 ||
            result > 3 ||
            (kind !== 0 && result !== 0) ||
            (cast === -1 ? kind !== 1 : c?.[2] !== actor || raw.names[c[1]] !== castKeys[kind] || c[0] > from) ||
            (kind === 0 || kind === 2) !== normal > 0 ||
            ((kind === 2 || kind === 3 || kind === 4) && radius === 0) ||
            !track(samples, 6) ||
            !samples.length
          )
            fail(field, i);
          let prev = from - 1;
          for (let j = 0; j < samples.length; j += 6) {
            const [t, x, y, vis, a, b] = samples.slice(j, j + 6);
            if (
              t <= prev ||
              t >= end ||
              !pt(x, y) ||
              !Number.isInteger(vis) ||
              vis < 0 ||
              vis > 15 ||
              !(kind === 1
                ? pt(a, b)
                : kind === 2
                  ? Number.isInteger(a) && Number.isInteger(b) && a > 0 && b >= a && b <= 1000
                  : a === 0 && b === 0)
            )
              fail(field, i);
            prev = t;
          }
        }
      }
      function create({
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
        last,
        stateAllowed,
        sourceKnown
      }) {
        if (!Array.isArray(b.phoenixCues)) return null;
        const phoenix = data.heroNames.indexOf('phoenix');
        if (phoenix < 0) return null;
        const index = new Intervals(),
          stuns = new Intervals(),
          nativeStuns = new Map();
        for (const r of b.phoenixCues) {
          const [from, end, kind, cast, actor] = r;
          if (actor !== phoenix || (cast >= 0 && castKey(b.casts[cast]) !== castKeys[kind])) continue;
          const fade = kind === 0 ? 430 : kind >= 3 ? 480 : 0;
          index.add('phoenix', r, from, end + fade);
        }
        for (const r of rows.links) {
          const [from, target, modifier, actor, , , , , skill, stop, normal] = r;
          if (
            actor !== phoenix ||
            cfg(skill) !== egg ||
            cfg(modifier) !== stun ||
            normal <= 0 ||
            !Number.isInteger(r[12]) ||
            r[12] < 0 ||
            r[12] > 15
          )
            continue;
          const end = stop === -1 ? from + normal : stop;
          if (end <= from) continue;
          if (!nativeStuns.has(target)) nativeStuns.set(target, []);
          nativeStuns.get(target).push(from);
          stuns.add(
            'stun',
            {
              target,
              kind: stun,
              skill: egg,
              actor: 'phoenix',
              from: from / 1000,
              mask: r[12],
              normal
            },
            from,
            end
          );
        }
        for (const list of statuses)
          for (const s of list) {
            if (s.stolen || Replay.key(s.actor) !== 'phoenix' || s.skill !== egg || s.kind !== stun) continue;
            const from = millis(s.from),
              end = millis(s.end);
            if (end <= from || nativeStuns.get(s.target)?.some(t => Math.abs(t - from) <= 70)) continue;
            stuns.add(
              'stun',
              {
                ...s,
                normal: Number.isFinite(s.expectedEnd) ? millis(s.expectedEnd) - from : 0
              },
              from,
              end
            );
          }
        function at(out, t, side) {
          const native = k => quiet.has(k);
          // The chosen variant has no floating cast/damage labels, and no
          // fire-spirit travel/trail, repeat burn ticks or grouped ground egg.
          out.casts = out.casts.filter(z => z.actor !== phoenix || !native(z.key));
          out.areas = out.areas.filter(z => z.actor !== phoenix || !native(z.key));
          out.flights = out.flights.filter(z => z.actor !== phoenix || !native(z.key));
          out.moves = out.moves.filter(z => z.actor !== phoenix || !native(z.key));
          out.hits = out.hits.filter(z => z.actor !== phoenix || !native(z.key));
          out.channels = out.channels.filter(z => z.actor !== phoenix || !native(z.key));
          out.phoenixCues = [];
          out.phoenixEggForms = new Map();
          const ownActor = own(phoenix, side);
          const active = index.at(t);
          const visibleEgg = active.some(({row: r}) => {
            if (r[2] !== 2) return false;
            const i = last(r[10], t, 6);
            return i >= 0 && (ownActor || visible(r[10][i + 3], side));
          });
          for (const {row: r, from, end: until} of active) {
            const [, end, kind, cast, actor, handle, normal, radius, other, result, samples] = r,
              key = keys[kind],
              i = last(samples, t, 6);
            if (i < 0) continue;
            const see = ownActor || visible(samples[i + 3], side);
            const point = samples.slice(i + 1, i + 3);
            const wanted = allowedKey(key, actor, kind === 3 ? null : b.casts[cast]);
            const on =
              kind === 0 || kind === 1
                ? p.layers.flights
                : kind === 2
                  ? p.layers.states || p.layers.areas
                  : p.layers.areas;
            const reveal = other >= 0 && (ownActor || (visible(samples[i + 3], side) && known(other, from, side)));
            if (kind === 2) {
              // Hiding the original pin must not depend on a visual filter.
              out.phoenixEggForms.set(actor, {
                point: see && wanted && on ? point : null,
                enabled: see && wanted && on
              });
              if (other >= 0)
                out.phoenixEggForms.set(other, {
                  point: null,
                  enabled: false
                });
            }
            if (!see || !wanted || !on || (kind === 3 && !ownActor)) continue;
            if (kind === 0 && !showCast(b.casts[cast], side, t)) continue;
            if (kind === 1 && !ownActor && !known(actor, t, side) && !visibleEgg) continue;
            const cue = {
              key,
              actor,
              point,
              kind,
              handle,
              cast,
              from,
              phase: until === end ? 0 : Math.max(0, (t - end) / (until - end))
            };
            if (kind === 0) {
              cue.points = [];
              cue.result = t >= end ? result : -1;
              for (let j = 0; j <= i; j += 6) {
                if (!ownActor && !visible(samples[j + 3], side)) {
                  cue.points.length = 0;
                  continue;
                }
                const p = samples.slice(j + 1, j + 3),
                  prior = cue.points.at(-1);
                if (!prior || p[0] !== prior[0] || p[1] !== prior[1]) cue.points.push(p);
              }
            } else if (kind === 1) {
              cue.tip = samples.slice(i + 4, i + 6);
              cue.inEgg = !!visibleEgg;
            } else if (kind === 2) {
              cue.hp = samples[i + 4];
              cue.max = samples[i + 5];
              cue.remaining = Math.max(0, normal - (t - from));
              cue.normal = normal;
              cue.passenger = reveal ? other : -1;
              cue.passengerIcon = reveal ? Replay.minimapIcon(data.heroNames[other]) : null;
              cue.radius = p.layers.areas ? radius : 0;
            } else cue.radius = radius;
            out.phoenixCues.push(cue);
          }
          if (p.layers.states && allowedKey(egg, phoenix) && allowed(p, 'state', stun)) {
            const timers = new Map();
            for (const {row: s, from} of stuns.at(t)) {
              if (!stateAllowed(s, side, t) || !sourceKnown(s, side, t)) continue;
              const point = hero(s.target, t, side);
              if (!point || timers.get(s.target)?.from > from) continue;
              timers.set(s.target, {
                key: egg,
                kind: 6,
                point,
                target: s.target,
                from,
                remaining: Math.max(0, s.normal - (t - from))
              });
            }
            for (const cue of timers.values()) {
              const marks = out.badges.get(cue.target);
              if (marks)
                out.badges.set(
                  cue.target,
                  marks.filter(m => m.skill !== egg)
                );
              out.phoenixCues.push(cue);
            }
          }
        }
        return {
          at
        };
      }
      function draw({scene, points, ctx, path, circle, px, unit, size, pinAnnotation, art, clamp, inView}) {
        const amber = '#ffb75e',
          ceiling = '#ffd58a';
        for (const f of scene.phoenixCues ?? []) {
          const a = px(f.point),
            radius = f.radius * unit,
            kind = f.kind;
          if (kind === 0) {
            if (f.points.length > 1) {
              ctx.save();
              ctx.globalAlpha = 1 - 0.86 * f.phase;
              path(f.points.map(px), amber, 2.2);
              circle(...a, 3.1, ceiling);
              ctx.restore();
            }
          } else if (kind === 1) {
            const end = px(f.tip);
            path([a, end], '#ff853875', 9);
            path([a, end], '#ffb14d', 4.3);
            path([a, end], '#fff1c3', 1.55);
          } else if (kind === 2) {
            if (radius > 0) circle(...a, radius, '#ff990d12', '#ffb75ec9', 1.5, [5, 3]);
            if (!inView(a, 24)) continue;
            const pin = points.find(z => z.i === f.actor) ?? {
              u: a[0],
              v: a[1]
            };
            const text = (Math.max(0, f.remaining) / 1000).toFixed(1);
            const hp = f.hp / 4 + '/' + f.max / 4;
            const desc = '超新星 · ' + hp + ' 格 · 剩余 ' + text + '秒';
            const passenger = f.passengerIcon || '';
            const body =
              '<span aria-label="' +
              desc +
              '">' +
              '<b>' +
              hp +
              ' · ' +
              text +
              '</b>' +
              (passenger ? '<small class="phoenixPassenger" aria-label="神杖同行">' + passenger + '</small>' : '') +
              '</span>';
            const ink = '--mark-color:' + amber + ';';
            pinAnnotation(
              pin,
              passenger ? 86 : 66,
              20,
              'battleHeroMark battleStatusTimer phoenixEggTimer',
              body,
              ink,
              true,
              true
            ) ||
              pinAnnotation(
                pin,
                42,
                19,
                'battleHeroMark battleStatusTimer phoenixEggTimer',
                '<span aria-label="' + desc + '">' + art(egg) + '</span>',
                ink,
                true,
                true
              );
            if (f.normal > 0) {
              ctx.beginPath();
              ctx.arc(
                pin.u,
                pin.v,
                size / 2 + 2,
                -Math.PI / 2,
                Math.PI * 2 * clamp(f.remaining / f.normal, 0, 1) - Math.PI / 2
              );
              ctx.lineWidth = 2;
              ctx.strokeStyle = ceiling;
              ctx.stroke();
            }
          } else if (kind === 6) {
            const pin = points.find(x => x.i === f.target);
            if (!pin || !inView(a, 20)) continue;
            const text = f.remaining > 0 ? (f.remaining / 1000).toFixed(1) : '';
            pinAnnotation(
              pin,
              text ? 38 : 19,
              18,
              'battleHeroMark battleStatusTimer phoenixStun',
              '<span aria-label="超新星 · 眩晕' +
                (text ? ' ' + text + '秒' : '') +
                '">' +
                art(egg) +
                (text ? '<b>' + text + '</b>' : '') +
                '</span>',
              '--mark-color:' + ceiling + ';',
              false,
              true
            );
          } else {
            ctx.save();
            ctx.globalAlpha = 1 - clamp(f.phase, 0, 1) * 0.87;
            if (kind === 5) circle(...a, 10 + 13 * f.phase, null, '#ff8455', 2.7, [3, 4]);
            else if (radius > 0) {
              circle(...a, radius, '#ff8f3e28', kind === 4 ? ceiling : amber, 2.1);
              circle(...a, radius * (0.36 + 0.64 * f.phase), null, ceiling, 1.35);
            }
            ctx.restore();
          }
        }
      }
      return {
        skills,
        validate,
        create,
        draw,
        specialState
      };
    })();
    const recommended = new Set([
      'phoenix_fire_spirits',
      'phoenix_icarus_dive',
      'phoenix_sun_ray',
      'phoenix_supernova'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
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
      drawWhen: ['phoenixCues'],
      defaultState,
      stateCategory,
      open
    };
  }
);
