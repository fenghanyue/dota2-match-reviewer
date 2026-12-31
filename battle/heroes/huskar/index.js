register('huskar', {}, ({validKey, finite}) => {
  const inner = 'huskar_inner_fire';
  const leap = 'huskar_life_break';
  const spear = 'huskar_burning_spear';
  const spearState = 'modifier_' + spear + '_debuff';
  const validConnection = (skill, r) => skill === 'huskar_life_break' && r[5] > 0 && r[6] === 0 && r[8] !== 0;
  const recommended = new Set(['huskar_burning_spear', 'huskar_inner_fire', 'huskar_life_break']);
  function defaultSkill(k, mode, stolen) {
    if (mode === 'ultimate') return BattleCatalog.ultimates.has(k);
    if (stolen === true) return true;
    return recommended.has(k) || BattleCatalog.recommended.has(k);
  }
  function stateCategory(k, flags) {
    if (k === 'modifier_huskar_inner_fire_disarm') return 'silence';
    if (['modifier_huskar_life_break_slow', 'modifier_huskar_life_break_taunt'].includes(k)) return 'control';
    if (flags & 2) return 'root';
    if (flags & 4) return 'silence';
    if (k === 'modifier_huskar_inner_fire_knockback') return 'stun';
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
  const defaultState = k => k === 'modifier_huskar_burning_spear_debuff';
  const statusClocks = new Map([
    ['modifier_huskar_inner_fire_disarm', ['huskar_inner_fire', '沉默', 'silence']],
    ['modifier_huskar_life_break_taunt', ['huskar_life_break', '嘲讽', 'control']],
    ['modifier_huskar_life_break_slow', ['huskar_life_break', '减速', 'control']]
  ]);
  function open({
    paths,
    same,
    sample,
    last,
    millis,
    enhanced,
    data,
    index,
    castKey,
    b,
    statuses,
    allowedKey,
    stateAllowed,
    showCast,
    hero,
    p,
    allowed,
    own,
    sourceKnown,
    priority,
    visible,
    cfg,
    facts,
    worldPoint,
    slot,
    known,
    creeps
  }) {
    const castDuration = () => 760;
    const switchEnds = new Map();
    const firstConnection = new Map();
    function windTrails(j, start, now, side) {
      const path = paths?.[j];
      if (!path?.length || (side !== 'all' && !same(j, side))) return [];
      const at = sample(path, start),
        trails = at ? [[at]] : [];
      for (let i = last(path, start, 4) + 4; i < path.length && path[i] <= now; i += 4) {
        if (path[i + 3] || !trails.length) trails.push([]);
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
    function onActions(a) {
      index.add('action', a, a[0], a[0] + 760);
    }
    function onConnections(r) {
      let end = r[1];
      const c = b.casts[r[2]];
      if (castKey(c) === leap) {
        const charge = statuses[c[2]]?.find(
          s =>
            s.kind === 'modifier_' + leap + '_charge' &&
            s.skill === leap &&
            Math.abs(millis(s.from) - r[0]) <= 70 &&
            finite(s.removed) &&
            Math.abs(millis(s.removed) - end) <= 70
        );
        if (charge) end = millis(charge.removed);
      }
      index.add('connections', r, r[0], end);
      if (!firstConnection.has(r[2])) firstConnection.set(r[2], r[0]);
    }
    function onHits(r) {
      index.add('hits', r, r[0], r[0] + 360);
    }
    function onMoves(r) {
      let hold = 1450;
      const c = b.casts[r[2]],
        key = castKey(c);
      if (key === inner) hold = 360;
      const end = Math.max(r[0], r[1]) + hold;
      if (castKey(b.casts[r[2]]) === inner) {
        // Motion packets may lead the combat clock by one simulation step.
        const state = statuses[r[3]]?.find(
          s =>
            s.kind === 'modifier_' + inner + '_knockback' &&
            s.skill === inner &&
            millis(s.from) === r[0] &&
            finite(s.removed) &&
            Math.abs(millis(s.removed) - r[1]) <= 70
        );
        if (state) {
          const stop = millis(state.removed);
          index.add('moves', [r[0], stop, ...r.slice(2)], r[0], stop + hold);
          return;
        }
      }
      index.add('moves', r, r[0], end);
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
      if (kind === 'state' && statusClocks.has(r.kind)) {
        const [key, label] = statusClocks.get(r.kind);
        if (
          key !== r.skill ||
          (key === inner && !(r.flags & 4)) ||
          !p.layers.states ||
          !allowedKey(key) ||
          !allowed(p, 'state', r.kind, r.flags) ||
          !stateAllowed(r, side, t) ||
          (!own(r.target, side) && !sourceKnown(r, side, t))
        )
          return;
        const remaining = finite(r.expectedEnd) ? Math.max(1, millis(r.expectedEnd) - t) : 0;
        out.skillTimers.set(r.target + ':' + r.kind, {
          key,
          label,
          target: r.target,
          from,
          remaining,
          caption: true
        });
        return;
      }
      if (
        kind === 'state' &&
        (r.kind === 'modifier_' + inner + '_knockback' ||
          r.kind === 'modifier_' + leap + '_charge' ||
          (r.skill === spear && r.kind !== spearState))
      )
        return;
      if (!p.layers.states || !stateAllowed(r, side, t) || !allowed(p, 'state', r.kind, r.flags)) return;
      if (kind === 'purge') {
        if (side === 'all' || same(r.target, side)) out.purges.add(r.target);
        return;
      }
      const speared = r.kind === spearState && r.skill === spear;
      const reveal = (speared && own(r.target, side)) || sourceKnown(r, side, t);
      if (speared && (!reveal || !allowedKey(r.skill))) return;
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
      if (speared) {
        const stack = [...r.stacks].reverse().find(([when]) => millis(when) <= t);
        if (!stack || stack[1] <= 0 || (!own(r.target, side) && !visible(stack[2], side))) return;
        mark.detail = 'spear';
        mark.count = stack[1];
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
      if (k === spear || (k === leap && firstConnection.has(extra))) return;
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
            ...(k === leap && p.layers.flights
              ? {
                  trails: windTrails(actor, from, t, side)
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
      if (
        k === spear ||
        (k === leap && (r[2] === r[3] || !p.layers.flights)) ||
        (k === inner && (r[2] === r[3] || !p.layers.areas))
      )
        return;
      if (
        (k === inner || k === leap) &&
        (!slot(r[3]) ||
          !(r[9] > 0) ||
          r[12] & (32 | 128) ||
          out.hits.some(h => h.key === k && h.actor === r[2] && h.target === r[3] && h.at === from))
      )
        return;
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
        if (k === inner && !p.layers.flights) return;
        if (side !== 'all') {
          if (k === inner) {
            if (
              !visible(r[8], side) ||
              !showCast(c, side, from) ||
              !showCast(c, side, t) ||
              (t >= r[1] && !known(r[3], r[1], side))
            )
              return;
          } else if (!same(r[3], side) || !same(actor, side)) return;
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
    return {
      on: {
        statuses: onStatuses,
        casts: onCasts,
        actions: onActions,
        connections: onConnections,
        hits: onHits,
        moves: onMoves
      },
      paint: {
        toggle: paintToggle,
        state: paintState,
        purge: paintState,
        action: paintAction,
        cast: paintCast,
        connections: paintConnections,
        hits: paintHits,
        moves: paintMoves
      }
    };
  }
  return {
    validConnection,
    defaultSkill,
    stateCategory,
    defaultState,
    open
  };
});
