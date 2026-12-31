register(
  'axe',
  {
    outputs: [[82, 'axeBearTaunt', 'null']]
  },
  ({validKey, finite}) => {
    const axeCall = 'axe_berserkers_call';
    const axeTaunt = 'modifier_' + axeCall;
    const axeCull = 'axe_culling_blade';
    const axeExecute = 65536;
    function defaultSkill(k, mode, stolen) {
      if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
      if (stolen === true) return true;
      return BattleCatalog.recommended.has(k);
    }
    function stateCategory(k, flags) {
      if (k === 'modifier_axe_berserkers_call_armor') return flags & 2 ? 'root' : flags & 4 ? 'silence' : 'other';
      if (flags & 2) return 'root';
      if (flags & 4) return 'silence';
      if (['modifier_axe_berserkers_call', 'axe_berserkers_call'].includes(k)) return 'stun';
      if (/_counter$|_cast_illusion$|_precastroot$/.test(k)) return 'other';
      if (/berserkers_call/.test(k)) return 'stun';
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
      data,
      rows,
      b,
      castKey,
      cfg,
      index,
      showCast,
      own,
      visible,
      known,
      millis,
      enhanced,
      p,
      allowedKey,
      allowed,
      facts,
      alive,
      stateAllowed,
      hero,
      same,
      sourceKnown,
      priority,
      worldPoint,
      last,
      bearer
    }) {
      const axe = j => slot(j) && Replay.key(data.heroNames[j]) === 'axe';
      const axeTaunts = new Map(),
        nativeAxeTaunts = new Map();
      for (const r of rows.links) {
        const [from, target, kind, actor, , serial, parent, source, key, end, duration, ability, mask, id] = r;
        const c = b.casts[id];
        if (
          castKey(c) !== axeCall ||
          cfg(kind) !== axeTaunt ||
          cfg(key) !== axeCall ||
          !axe(actor) ||
          c[2] !== actor ||
          c[5] !== source ||
          c[6] !== ability ||
          !parent ||
          !serial ||
          duration <= 0 ||
          Math.abs(c[0] - from) > 80 ||
          (slot(target) ? target === actor || data.teams[target] === data.teams[actor] : target !== -1)
        )
          continue;
        const stop = Math.min(end < 0 ? Infinity : end, from + duration);
        if (stop <= from) continue;
        const taunt = {
          c,
          from,
          target,
          parent,
          mask,
          duration
        };
        index.before('statuses', 150, 'axeTaunt', taunt, from, stop);
        if (!axeTaunts.has(id)) axeTaunts.set(id, []);
        axeTaunts.get(id).push(taunt);
        if (target >= 0) {
          if (!nativeAxeTaunts.has(target)) nativeAxeTaunts.set(target, []);
          nativeAxeTaunts.get(target).push(taunt);
        }
      }
      const seenAxeTaunt = (m, t, side) =>
        m.from <= t &&
        showCast(m.c, side, t) &&
        (own(m.target, side) || (visible(m.mask, side) && known(m.target, m.from, side) && known(m.target, t, side)));
      const castDuration = () => 760;
      const switchEnds = new Map();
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
      function onRegions(r) {
        if (!Array.isArray(r[11]) || !Array.isArray(r[12])) return;
        index.add('regions', r, r[0], r[1]);
        // A terminal particle proves an effect at a point; it does not
        // prolong the warning or identify any particular victim.
        if (r[9] & 2048) {
          index.add('impact', r, r[0], r[0] + (castKey(b.casts[r[2]]) === axeCall ? 575 : 275));
        } else if (r[9] & 1024 && r[6] > 0 && r[18] >= r[0]) index.add('impact', r, r[18], r[18] + 275);
      }
      function onHits(r) {
        index.add('hits', r, r[0], r[0] + (cfg(r[1]) === axeCull && r[12] & axeExecute ? 760 : 360));
      }
      function paintAxeTaunt(ev, frame) {
        const {row: r, from} = ev;
        const {out, t, side} = frame;
        if (!p.layers.states || !allowedKey(axeCall) || !allowed(p, 'state', axeTaunt) || !showCast(r.c, side, t))
          return;
        const remaining = Math.max(1, from + r.duration - t);
        if (r.target === -1) {
          const unit = facts.bearAt?.(t, side, r.parent);
          if (
            unit &&
            unit.from <= from &&
            (own(unit.owner, side) || (visible(r.mask, side) && facts.bearAt?.(from, side, r.parent)))
          )
            out.axeBearTaunt = {
              handle: r.parent,
              remaining
            };
        } else if (alive(r.target, t) && seenAxeTaunt(r, t, side)) {
          const id = r.target + ':' + axeTaunt;
          if ((out.skillTimers.get(id)?.from ?? -1) < from)
            out.skillTimers.set(id, {
              key: axeCall,
              label: '嘲讽',
              target: r.target,
              from,
              remaining,
              caption: true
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
        const {kind, row: r, from} = ev;
        const {out, t, side} = frame;
        if (
          kind === 'state' &&
          r.kind === axeTaunt &&
          r.skill === axeCall &&
          !r.stolen &&
          nativeAxeTaunts.get(r.target)?.some(m => Math.abs(m.from - from) <= 80 && seenAxeTaunt(m, t, side))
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
      function paintHits(ev, frame) {
        const {row: r, from, end} = ev;
        const {out, t, side} = frame;
        const named = cfg(r[1]),
          k = named;
        if (k === axeCull && axe(r[2]) && r[13] >= 0) {
          const c = b.casts[r[13]],
            target = r[3],
            actor = r[2];
          if (
            !p.layers.areas ||
            !allowedKey(k, actor) ||
            castKey(c) !== k ||
            c[2] !== actor ||
            c[3] !== target ||
            c[7] !== r[8] ||
            c[0] !== from ||
            c[8] !== r[7] ||
            r[9] <= 0 ||
            r[12] & (1 | 32 | 128 | 256) ||
            !showCast(c, side, t) ||
            !worldPoint(r.slice(5, 7)) ||
            (side !== 'all' &&
              ((!own(target, side) && !visible(r[4], side)) ||
                !known(target, from, side) ||
                !known(target, t, side))) ||
            out.hits.some(h => h.key === k && h.cast === r[13])
          )
            return;
          out.hits.push({
            key: k,
            actor,
            target,
            cast: r[13],
            axeCut: true,
            executed: !!(r[12] & axeExecute),
            point: r.slice(5, 7),
            at: from,
            amount: r[9],
            phase: (t - from) / (end - from)
          });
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
        if (k === axeCall && axe(actor)) {
          if (
            !p.layers.areas ||
            !showCast(c, side, t) ||
            (r[9] & 2057) !== 2057 ||
            r[3] !== c[5] ||
            !worldPoint(r.slice(4, 6)) ||
            r[6] <= 0 ||
            r[6] > 1000 ||
            (!own(actor, side) && !visible(r[8], side))
          )
            return;
          const hits = new Set(
            (axeTaunts.get(r[2]) ?? []).filter(m => m.target >= 0 && seenAxeTaunt(m, t, side)).map(m => m.target)
          );
          out.areas.push({
            key: k,
            actor,
            cast: r[2],
            point: r.slice(4, 6),
            radius: r[6],
            impact: true,
            from,
            axeCount: hits.size,
            phase: (t - from) / (end - from)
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
      return {
        on: {
          statuses: onStatuses,
          casts: onCasts,
          regions: onRegions,
          hits: onHits
        },
        paint: {
          axeTaunt: paintAxeTaunt,
          toggle: paintToggle,
          state: paintState,
          purge: paintState,
          cast: paintCast,
          hits: paintHits,
          regions: paintRegions,
          impact: paintImpact
        }
      };
    }
    return {
      defaultSkill,
      stateCategory,
      open
    };
  }
);
