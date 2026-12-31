register(
  'legion_commander',
  {
    drawOrder: 30
  },
  ({validKey, finite}) => {
    // The caster, the two duel participants and the recipient of Duel damage
    // have independent evidence. No cast, death or kill alone establishes a win.
    const overlay = (() => {
      'use strict';

      const lc = 'legion_commander',
        odds = lc + '_overwhelming_odds',
        press = lc + '_press_the_attack',
        duel = lc + '_duel';
      const buff = 'modifier_' + press,
        fight = 'modifier_' + duel,
        boost = fight + '_damage_boost';
      const skills = [odds, press, duel];
      const handle = h => Number.isInteger(h) && h > 0 && h < 16777215;
      const specialState = s => skills.includes(s.skill) && !s.stolen && Replay.key(s.actor) === lc;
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
        worldPoint
      }) {
        const actor = data.heroNames.indexOf(lc);
        if (actor < 0) return null;
        const index = new Intervals(),
          states = [],
          native = new Set(),
          totals = new Map(),
          rewards = [];
        const slot = name => data.heroNames.indexOf(Replay.key(name));
        const nativeCast = c => c[2] === actor && !(c[10] & (1 | 32));
        const casts = new Map();
        for (const [i, c] of rows.castEntries) if (nativeCast(c) && skills.includes(castKey(c))) casts.set(i, c);

        // The parser preserves serials, including refreshes. Older exports still
        // have paired combat events in packState, but no raw area for ground casts.
        for (const r of rows.links) {
          const kind = cfg(r[2]),
            target = r[1];
          if (
            r[3] !== actor ||
            !data.heroNames[target] ||
            !(r[10] > 0) ||
            ![r[6], r[7], r[11]].every(handle) ||
            !((kind === fight && cfg(r[8]) === duel) || (kind === buff && cfg(r[8]) === press))
          )
            continue;
          native.add(kind);
          states.push({
            kind,
            target,
            from: r[0],
            end: r[9] < 0 ? r[0] + r[10] : r[9],
            until: r[0] + r[10],
            mask: r[12],
            link: r
          });
        }
        if (native.size < 2)
          for (const list of statuses)
            for (const s of list) {
              if (
                (s.kind !== fight && s.kind !== buff) ||
                native.has(s.kind) ||
                s.stolen ||
                Replay.key(s.actor) !== lc ||
                !Number.isFinite(s.expectedEnd)
              )
                continue;
              states.push({
                kind: s.kind,
                target: s.target,
                from: millis(s.from),
                end: millis(s.end),
                until: millis(s.expectedEnd),
                mask: s.mask
              });
            }
        // A dead unit never resumes an old duel/buff on respawn. The displayed
        // clock uses the advertised duration, without predicting a future death.
        for (const s of states) {
          const life = b.life[s.target];
          for (let i = Math.max(0, last(life, s.from)); i < life.length && life[i] < s.end; i += 2)
            if (life[i + 1] === 0) {
              s.end = life[i];
              break;
            }
          if (s.kind === buff) index.add('press', s, s.from, s.end);
        }

        // ADD often carries zero, followed by the actual cumulative STACK in
        // the same packet. Keep just one positive change for each recipient.
        for (const e of data.events || []) {
          if (
            e[5] !== boost ||
            !['modifier_add', 'modifier_stack_event', 'modifier_stack'].includes(e[2]) ||
            !Number.isSafeInteger(e[6]) ||
            e[6] <= 0
          )
            continue;
          const target = slot(e[4]),
            at = millis(e[1]);
          if (target < 0) continue;
          const previous = totals.get(target) ?? 0;
          if (e[6] <= previous) continue;
          totals.set(target, e[6]);
          const prior = rewards.at(-1);
          if (prior?.target === target && prior.at === at) prior.bonus += e[6] - previous;
          else
            rewards.push({
              at,
              target,
              bonus: e[6] - previous,
              mask: e[10]
            });
        }
        const fights = states.filter(s => s.kind === fight),
          wins = new Set();
        for (const a of fights) {
          if (a.target !== actor) continue;
          const partners = fights.filter(
            s =>
              s.target !== actor &&
              data.teams[s.target] !== data.teams[actor] &&
              Math.abs(s.from - a.from) <= 70 &&
              (!a.link || (s.link[7] === a.link[7] && s.link[11] === a.link[11] && s.link[6] !== a.link[6]))
          );
          if (partners.length !== 1) continue;
          const d = partners[0],
            from = Math.max(a.from, d.from),
            end = Math.min(a.end, d.end);
          if (end <= from) continue;
          const c = [...casts.values()].find(
            c =>
              castKey(c) === duel &&
              c[3] === d.target &&
              Math.abs(c[0] - from) <= 80 &&
              (!a.link || (c[5] === a.link[6] && c[6] === a.link[11] && c[7] === d.link[6]))
          );
          index.add(
            'duel',
            {
              a,
              d,
              c,
              until: Math.min(a.until, d.until)
            },
            from,
            end
          );
          const result = rewards.filter(
            r => (r.target === actor || r.target === d.target) && r.at >= from && Math.abs(r.at - end) <= 80
          );
          if (result.length !== 1 || wins.has(result[0])) continue;
          const win = result[0],
            at = Math.max(end, win.at);
          wins.add(win);
          index.add('winner', win, at, at + 1300);
        }
        const seen = new Set();
        for (const r of rows.regions) {
          const c = casts.get(r[2]),
            key = castKey(c);
          if (!c || (r[9] & 2056) !== 2056 || !worldPoint(r.slice(4, 6)) || !(r[6] > 0 && r[6] <= 4000)) continue;
          const auto = key === duel && r[9] & 256 && cfg(r[25]) === press;
          const id = auto ? r[2] + ':' + r[0] : r[2];
          if ((key !== odds && key !== press && !auto) || seen.has(id)) continue;
          if (
            key !== odds &&
            !states.some(s => s.kind === buff && s.target === actor && s.link?.[5] === r[15] && s.from === r[0])
          )
            continue;
          if (auto && ![...wins].some(w => w.target === actor && Math.abs(w.at - r[0]) <= 80)) continue;
          seen.add(id);
          index.add(
            key === odds ? 'odds' : 'pressArea',
            {
              c,
              radius: r[6],
              point: r.slice(4, 6),
              mask: r[8],
              auto: !!auto
            },
            r[0],
            r[0] + 500
          );
        }
        // The old cast row contains the actual caster position and upgrade flags.
        for (const [i, c] of casts)
          if (castKey(c) === odds && !seen.has(i) && worldPoint(c.slice(13, 15)))
            index.add(
              'odds',
              {
                c,
                radius: c[10] & 4 ? 700 : 600,
                point: c.slice(13, 15),
                mask: c[4]
              },
              c[0],
              c[0] + 500
            );
        function at(out, t, side) {
          const cues = (out.legion = []);
          // Keep the generic cast label for Duel (including blocked attempts).
          // Remove map duplicates only; the detail panel retains every status.
          out.areas = out.areas.filter(z => z.actor !== actor || !skills.includes(z.key));
          out.hits = out.hits.filter(h => h.actor !== actor || h.key !== odds);
          out.casts = out.casts.filter(c => c.actor !== actor || c.key !== odds);
          const observed = s =>
            hero(s.target, t, side) &&
            (own(s.target, side) || (visible(s.mask, side) && known(s.target, s.from, side)));
          for (const {kind, row: r, from, end} of index.at(t)) {
            if (kind === 'odds' || kind === 'pressArea') {
              const key = kind === 'odds' ? odds : press;
              if (
                !p.layers.areas ||
                !allowedKey(key) ||
                !showCast(r.c, side, t) ||
                (!own(actor, side) && (key === press || !visible(r.mask, side)))
              )
                continue;
              cues.push({
                kind,
                key,
                actor,
                point: r.point,
                radius: r.radius,
                auto: r.auto,
                phase: (t - from) / (end - from)
              });
              continue;
            }
            if (!p.layers.states) continue;
            if (kind === 'press') {
              if (
                !allowedKey(press) ||
                !allowed(p, 'state', buff) ||
                !observed(r) ||
                !known(actor, from, side) ||
                !known(actor, t, side)
              )
                continue;
              const prior = cues.find(c => c.kind === kind && c.target === r.target);
              if (prior && prior.from >= from) continue;
              const mark = {
                kind,
                key: press,
                actor,
                target: r.target,
                from,
                dispel: t - from < 650,
                remaining: Math.max(0, r.until - t)
              };
              if (prior) Object.assign(prior, mark);
              else cues.push(mark);
              if (mark.dispel) out.purges.delete(r.target);
            } else if (kind === 'duel') {
              if (
                !allowedKey(duel) ||
                !allowed(p, 'state', fight) ||
                !observed(r.a) ||
                !observed(r.d) ||
                (r.c && !showCast(r.c, side, t))
              )
                continue;
              for (const c of out.casts) if (c.actor === actor && c.key === duel) c.aim = null;
              // Lotus Orb can reflect the very same pair. Keep the item's own
              // badge, but the shared clock already covers both participants.
              for (const j of [actor, r.d.target]) {
                const badges = out.badges.get(j);
                if (badges)
                  out.badges.set(
                    j,
                    badges.filter(m => m.key !== fight || m.skill !== duel)
                  );
              }
              cues.push({
                kind,
                key: duel,
                actor,
                target: r.d.target,
                from,
                remaining: Math.max(0, r.until - t)
              });
            } else if (
              kind === 'winner' &&
              allowedKey(duel) &&
              allowed(p, 'state', fight) &&
              hero(r.target, t, side) &&
              (own(r.target, side) || (visible(r.mask, side) && known(r.target, r.at, side)))
            ) {
              // Two separate duels can settle a few ticks apart on the same
              // winner. Replace the earlier caption when the next reward arrives.
              const prior = cues.find(c => c.kind === kind && c.target === r.target);
              if (!prior)
                cues.push({
                  kind,
                  key: duel,
                  target: r.target,
                  bonus: r.bonus,
                  from
                });
              else if (from > prior.from)
                Object.assign(prior, {
                  bonus: r.bonus,
                  from
                });
            }
          }
          if (cues.some(c => c.kind === 'press'))
            out.casts = out.casts.filter(c => c.actor !== actor || c.key !== press);
        }
        return {
          at
        };
      }
      const swords =
        '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 14 14 2v2M14 2h-2M2 10l4 4M14 14 2 2v2M2 2h2M14 10l-4 4"/></svg>';
      function draw({scene, points, path, circle, px, unit, size, pinAnnotation, art, clamp, inView}) {
        if (!scene.legion?.length) return;
        const pin = j => points.find(p => p.i === j);
        const badge = (at, cls, icon, caption, value, ink, width, above = true) => {
          const content = label => '<span aria-label="' + caption + value + '">' + icon + '<b>' + label + '</b></span>';
          const style = '--mark-color:' + ink + ';',
            name = 'battleHeroMark battleStatusTimer ' + cls;
          const anchor = {
            ...at,
            anchorColor: ink + 'ad'
          };
          return (
            pinAnnotation(anchor, width, 20, name, content(caption + value), style, above, true) ||
            pinAnnotation(anchor, 50, 19, name, content(value), style, !above, true)
          );
        };
        for (const m of scene.legion)
          if (m.point) {
            const [u, v] = px(m.point),
              radius = m.radius * unit;
            if (!inView([u, v], radius)) continue;
            const ink = m.kind === 'odds' ? '#ffb655' : '#62f5af';
            const alpha = Math.round(245 * clamp((1 - m.phase) * 2, 0, 1))
              .toString(16)
              .padStart(2, '0');
            circle(u, v, radius, m.phase < 0.65 ? ink + '16' : null, ink + alpha, 2);
          }
        for (const m of scene.legion) {
          const target = pin(m.target);
          if (!target) continue;
          if (m.kind === 'winner') {
            badge(target, 'legionWin', '', '决斗胜利 ', '+' + m.bonus + ' 攻击力', '#ffe37d', 112);
          } else if (m.kind === 'duel') {
            const a = pin(m.actor),
              b = target;
            if (!a) continue;
            const u = (a.u + b.u) / 2,
              v = (a.v + b.v) / 2;
            // Bend the link out from under adjacent portraits. The ends always
            // follow the displayed pins, even when they were spread for readability.
            const dx = b.u - a.u,
              dy = b.v - a.v,
              d = Math.hypot(dx, dy) || 1;
            const bow = d < size * 2 ? size * 0.85 : 0,
              mid = [u + (dy / d) * bow, v - (dx / d) * bow];
            const line = [[a.u, a.v], mid, [b.u, b.v]];
            path(line, '#3a1212', 4);
            path(line, '#ffbf57', 2);
            badge(
              {
                u: mid[0],
                v: mid[1]
              },
              'legionDuel',
              swords,
              '',
              (Math.max(100, m.remaining) / 1000).toFixed(1) + '秒',
              '#ffd476',
              54
            );
          }
        }
        for (const m of scene.legion)
          if (m.kind === 'press') {
            const target = pin(m.target);
            if (target)
              badge(
                target,
                'legionPress',
                art(press),
                m.dispel ? '强驱散 ' : '',
                (Math.max(100, m.remaining) / 1000).toFixed(1) + '秒',
                '#83ffbd',
                m.dispel ? 85 : 52,
                false
              );
          }
      }
      return {
        skills,
        specialState,
        create,
        draw
      };
    })();
    const recommended = new Set([
      'legion_commander_duel',
      'legion_commander_overwhelming_odds',
      'legion_commander_press_the_attack'
    ]);
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return recommended.has(k) || BattleCatalog.recommended.has(k);
    }
    const defaultState = (k, flags) => stateCategory(k, flags) !== 'other';
    function stateCategory(k, flags) {
      if (k === 'modifier_legion_commander_press_the_attack') return 'buff';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (['modifier_legion_commander_duel', 'legion_commander_duel'].includes(k)) return 'stun';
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
      defaultState,
      stateCategory,
      drawWhen: ['legion'],
      open
    };
  }
);
